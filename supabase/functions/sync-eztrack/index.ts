import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ezTrack legacy API integration for Uffizio-based system
// Supports RSA login + JSESSIONID-based session reuse

const EZ_BASE = "https://eztrack.ezdevsoft.net";

// RSA Public Key from login page
const EZ_PUBLIC_KEY =
  `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCgQTb0CjymoOrYWr6HY+Bdkb6I
S7dDTXXCupZC3WAPYCtD/JM5ejIE/+dS28KMffV70HLd2O1JLYeT6blsSZsv1cY+
DID0G9h0ikjhzkCJmEPQ59MT+Ob+i1P4OFU88wrWLbRbgXJCIodB9BItBRiL36SB7
P0B9PdytjaYga3TzwIDAQAB
-----END PUBLIC KEY-----`;

async function rsaEncryptPassword(plain: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);

  const pem = EZ_PUBLIC_KEY.replace(/(-----(BEGIN|END) PUBLIC KEY-----|\n)/g, "");
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));

  const key = await crypto.subtle.importKey(
    "spki",
    der.buffer,
    { name: "RSAES-PKCS1-v1_5" },
    false,
    ["encrypt"],
  );

  const encrypted = await crypto.subtle.encrypt(
    { name: "RSAES-PKCS1-v1_5" },
    key,
    data
  );

  return btoa(String.fromCharCode(...new Uint8Array(encrypted)));
}

async function ezLogin(): Promise<string> {
  const username = Deno.env.get("EZTRACK_USERNAME");
  const password = Deno.env.get("EZTRACK_PASSWORD");

  if (!username || !password) {
    throw new Error("Missing EZTRACK_USERNAME or EZTRACK_PASSWORD");
  }

  console.log("Encrypting password with RSA...");
  const encrypted = await rsaEncryptPassword(password);

  const body = new URLSearchParams({
    username,
    password: encrypted,
    projectName: "VTS",
    projectentity: "EMC",
    webclient: "false"
  });

  console.log("Attempting ezTrack session login...");
  const res = await fetch(`${EZ_BASE}/jsp/UserLogin.jsp`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    redirect: "manual"
  });

  console.log(`Login response status: ${res.status}`);

  const cookie = res.headers.get("set-cookie");
  if (!cookie) {
    const responseText = await res.text();
    console.error(`Login failed - no session cookie. Response: ${responseText.substring(0, 500)}`);
    throw new Error("Login failed: No Set-Cookie returned");
  }

  const match = cookie.match(/JSESSIONID=[^;]+/);
  if (!match) {
    console.error(`No JSESSIONID in cookies: ${cookie}`);
    throw new Error("Login failed: JSESSIONID not found");
  }

  console.log("Session established successfully");
  return match[0]; // "JSESSIONID=XXXXX"
}

async function ezCall(method: string, cookie: string): Promise<string> {
  const res = await fetch(`${EZ_BASE}/jsp/GenerateJSON.jsp?method=${method}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Cookie": cookie
    },
    body: ""
  });

  const text = await res.text();
  return text;
}

serve(async (req) => {
  try {
    // Validate cron secret key
    const cronKey = req.headers.get("x-cron-key");
    const expectedKey = Deno.env.get("SYNC_CRON_KEY");
    
    if (!expectedKey || cronKey !== expectedKey) {
      console.error("Unauthorized: Invalid or missing cron key");
      return new Response("Unauthorized", { status: 401 });
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Login to ezTrack
    const cookie = await ezLogin();

    // Fetch devices list
    console.log("Fetching devices list...");
    const devicesRaw = await ezCall("getDevicesList", cookie);
    let devices = [];
    try {
      devices = JSON.parse(devicesRaw);
      console.log(`Received ${Array.isArray(devices) ? devices.length : 'unknown'} devices`);
    } catch (e) {
      console.error(`Failed to parse devices response: ${devicesRaw.substring(0, 500)}`);
    }

    // Fetch latest positions
    console.log("Fetching latest positions...");
    const positionsRaw = await ezCall("getLatestData", cookie);
    let positions = [];
    try {
      positions = JSON.parse(positionsRaw);
      console.log(`Received ${Array.isArray(positions) ? positions.length : 'unknown'} positions`);
    } catch (e) {
      console.error(`Failed to parse positions response: ${positionsRaw.substring(0, 500)}`);
    }

    // Update vehicles with position data
    let updatedCount = 0;
    if (Array.isArray(positions)) {
      for (const p of positions) {
        const { error } = await supabase
          .from("vehicles")
          .update({
            last_position: p,
            last_sync: new Date().toISOString()
          })
          .eq("device_id", p.deviceId || p.imei || p.id);
        
        if (!error) updatedCount++;
      }
    }

    // Log success
    await supabase.from("eztrack_sync_logs").insert({
      status: "success",
      message: `Synced ${updatedCount} vehicle positions from ${Array.isArray(positions) ? positions.length : 0} devices`
    });

    console.log(`EzTrack sync completed: ${updatedCount} vehicles updated`);
    return new Response(`EzTrack sync done: ${updatedCount} updated`, { status: 200 });

  } catch (err: unknown) {
    console.error(err);
    const errorMessage = err instanceof Error ? err.message : String(err);

    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
