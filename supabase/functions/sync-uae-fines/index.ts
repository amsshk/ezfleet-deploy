import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface SyncResult {
  authority: string;
  emirate: string;
  finesFound: number;
  finesAdded: number;
  finesUpdated: number;
  error?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log("Starting UAE fines sync...");

    const syncResults: SyncResult[] = [];
    const syncStartTime = new Date().toISOString();

    // Create sync log entry
    const { data: syncLog } = await supabase
      .from("fines_sync_log")
      .insert({
        sync_type: "api",
        status: "in_progress",
        started_at: syncStartTime,
      })
      .select()
      .single();

    // UAE Authorities to sync
    const authorities = [
      { name: "Dubai Police", emirate: "dubai", endpoint: "DUBAI_POLICE_API" },
      { name: "Abu Dhabi Police", emirate: "abu_dhabi", endpoint: "ABU_DHABI_POLICE_API" },
      { name: "Sharjah Police", emirate: "sharjah", endpoint: "SHARJAH_POLICE_API" },
      { name: "Salik", emirate: "dubai", endpoint: "SALIK_API" },
      { name: "Darb", emirate: "abu_dhabi", endpoint: "DARB_API" },
    ];

    // Sync each authority
    for (const authority of authorities) {
      try {
        console.log(`Syncing ${authority.name}...`);

        // In production, you would call the actual API here
        // For now, we'll simulate the response
        const apiKey = Deno.env.get(authority.endpoint);
        
        if (!apiKey) {
          console.log(`API key not configured for ${authority.name}`);
          syncResults.push({
            authority: authority.name,
            emirate: authority.emirate,
            finesFound: 0,
            finesAdded: 0,
            finesUpdated: 0,
            error: "API key not configured",
          });
          continue;
        }

        // TODO: Replace with actual API call
        // const response = await fetch(apiEndpoint, {
        //   headers: { 'Authorization': `Bearer ${apiKey}` }
        // });
        // const fines = await response.json();

        // For now, simulate successful sync
        syncResults.push({
          authority: authority.name,
          emirate: authority.emirate,
          finesFound: 0,
          finesAdded: 0,
          finesUpdated: 0,
        });

      } catch (error) {
        console.error(`Error syncing ${authority.name}:`, error);
        syncResults.push({
          authority: authority.name,
          emirate: authority.emirate,
          finesFound: 0,
          finesAdded: 0,
          finesUpdated: 0,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    // Calculate totals
    const totalAdded = syncResults.reduce((sum, r) => sum + r.finesAdded, 0);
    const totalUpdated = syncResults.reduce((sum, r) => sum + r.finesUpdated, 0);
    const totalFound = syncResults.reduce((sum, r) => sum + r.finesFound, 0);

    // Update sync log
    if (syncLog) {
      await supabase
        .from("fines_sync_log")
        .update({
          status: "completed",
          fines_found: totalFound,
          fines_added: totalAdded,
          fines_updated: totalUpdated,
          completed_at: new Date().toISOString(),
        })
        .eq("id", syncLog.id);
    }

    console.log("Sync complete:", { totalFound, totalAdded, totalUpdated });

    return new Response(
      JSON.stringify({
        success: true,
        results: syncResults,
        summary: {
          totalFound,
          totalAdded,
          totalUpdated,
        },
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in sync-uae-fines function:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
