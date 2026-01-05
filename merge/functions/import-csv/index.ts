import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

console.info('import-csv function starting');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Whitelist of allowed tables for CSV import
const ALLOWED_TABLES = [
  'customer_profiles',
  'vehicles',
  'rentals',
  'orders',
  'invoices',
  'bank_transactions',
  'cashbox_transactions',
  'staff',
  'fines',
  'branches',
];

// Roles allowed to perform imports
const ALLOWED_ROLES = ['admin', 'manager'];

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const roleKey = Deno.env.get('ROLE_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!roleKey) {
      return new Response(JSON.stringify({ error: 'Missing service role key. Set ROLE_KEY in Edge Function secrets.' }), { 
        status: 500, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      });
    }

    const url = Deno.env.get('SUPABASE_URL');
    if (!url) {
      return new Response(JSON.stringify({ error: 'Missing SUPABASE_URL environment variable.' }), { 
        status: 500, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      });
    }

    // Verify authentication and authorization
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization header' }), { 
        status: 401, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseAuth = createClient(url, Deno.env.get('SUPABASE_ANON_KEY') || '', {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } }
    });

    // Get the authenticated user
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(token);
    if (authError || !user) {
      console.error('Auth error:', authError);
      return new Response(JSON.stringify({ error: 'Invalid or expired token' }), { 
        status: 401, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      });
    }

    // Create service role client for role check and data operations
    const supabase = createClient(url, roleKey, { auth: { persistSession: false } });

    // Check user roles
    const { data: userRoles, error: rolesError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);

    if (rolesError) {
      console.error('Roles fetch error:', rolesError);
      return new Response(JSON.stringify({ error: 'Failed to verify user roles' }), { 
        status: 500, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      });
    }

    const hasAllowedRole = userRoles?.some(r => ALLOWED_ROLES.includes(r.role));
    if (!hasAllowedRole) {
      console.warn(`User ${user.id} attempted import without proper role. Roles: ${userRoles?.map(r => r.role).join(', ')}`);
      return new Response(JSON.stringify({ error: 'Forbidden: Admin or Manager role required' }), { 
        status: 403, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      });
    }

    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Only POST allowed. Send multipart/form-data with file field "file" or raw CSV in body.' }), { 
        status: 405, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      });
    }

    // Validate table parameter against whitelist
    const urlObj = new URL(req.url);
    const table = urlObj.searchParams.get('table');
    if (!table) {
      return new Response(JSON.stringify({ error: 'Missing table query param, e.g. ?table=vehicles' }), { 
        status: 400, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      });
    }

    if (!ALLOWED_TABLES.includes(table)) {
      console.warn(`User ${user.id} attempted to import to disallowed table: ${table}`);
      return new Response(JSON.stringify({ 
        error: `Table '${table}' is not allowed for CSV import`,
        allowed_tables: ALLOWED_TABLES 
      }), { 
        status: 403, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      });
    }

    const contentType = req.headers.get('content-type') || '';
    let csvText = '';

    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData();
      const file = form.get('file') as File | null;
      if (!file) return new Response(JSON.stringify({ error: 'file field missing in form-data' }), { 
        status: 400, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      });
      csvText = await file.text();
    } else {
      csvText = await req.text();
    }

    if (!csvText) return new Response(JSON.stringify({ error: 'Empty CSV payload' }), { 
      status: 400, 
      headers: { 'Content-Type': 'application/json', ...corsHeaders } 
    });

    // Parse CSV (simple split, assumes first line headers)
    const lines = csvText.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) return new Response(JSON.stringify({ error: 'CSV must include header and at least one row' }), { 
      status: 400, 
      headers: { 'Content-Type': 'application/json', ...corsHeaders } 
    });
    
    const headers = lines[0].split(',').map(h => h.trim());
    const rows = lines.slice(1).map(line => {
      const values = line.split(',').map(v => v.trim());
      const obj: Record<string, any> = {};
      headers.forEach((h, i) => { obj[h] = values[i] ?? null; });
      return obj;
    });

    console.info(`User ${user.id} importing ${rows.length} rows to table ${table}`);

    // Insert using service role
    const { data, error } = await supabase.from(table).insert(rows).select();
    if (error) {
      console.error('Insert error', error);
      return new Response(JSON.stringify({ error: error.message, details: error }), { 
        status: 500, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      });
    }

    console.info(`Successfully imported ${data?.length ?? 0} rows to ${table}`);
    return new Response(JSON.stringify({ inserted: data?.length ?? 0, data }), { 
      status: 200, 
      headers: { 'Content-Type': 'application/json', ...corsHeaders } 
    });

  } catch (err) {
    console.error('Unexpected error', err);
    return new Response(JSON.stringify({ error: 'Unexpected error', details: String(err) }), { 
      status: 500, 
      headers: { 'Content-Type': 'application/json', ...corsHeaders } 
    });
  }
});
