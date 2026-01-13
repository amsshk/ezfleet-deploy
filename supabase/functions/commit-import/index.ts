import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Map entity types to staging and production table names
const tableMapping: Record<string, { staging: string; production: string }> = {
  bank_transactions: { 
    staging: 'bank_transactions_staging', 
    production: 'bank_transactions' 
  },
  vehicles: { 
    staging: 'vehicles_staging', 
    production: 'vehicles' 
  },
  customers: { 
    staging: 'customer_profiles_staging', 
    production: 'customer_profiles' 
  },
  contracts: { 
    staging: 'rentals_staging', 
    production: 'rentals' 
  },
  financial_transactions: { 
    staging: 'rental_payments_staging', 
    production: 'rental_payments' 
  },
  staff: { 
    staging: 'staff_staging', 
    production: 'staff' 
  },
  orders: { 
    staging: 'orders_staging', 
    production: 'orders' 
  },
  invoices: { 
    staging: 'invoices_staging', 
    production: 'invoices' 
  },
  blacklists: { 
    staging: 'blacklists_staging', 
    production: 'blacklists' 
  },
  customer_blacklist: { 
    staging: 'customer_blacklist_staging', 
    production: 'customer_blacklist' 
  },
  branches: { 
    staging: 'branches_staging', 
    production: 'branches' 
  },
  fines: { 
    staging: 'fines_staging', 
    production: 'fines' 
  },
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { entity_type, log_id, action } = await req.json();

    if (!entity_type) {
      throw new Error('Missing entity_type');
    }

    const tables = tableMapping[entity_type];
    if (!tables) {
      throw new Error(`Unsupported entity type: ${entity_type}`);
    }

    console.log(`Commit import action: ${action} for ${entity_type}`);

    if (action === 'commit') {
      // Move data from staging to production
      const { data: commitResult, error: commitError } = await supabase.rpc('commit_staging_to_production', {
        staging_table_name: tables.staging,
        production_table_name: tables.production
      });

      if (commitError) {
        throw commitError;
      }

      // Update import log status
      if (log_id) {
        await supabase
          .from('import_logs')
          .update({ 
            status: 'completed',
            completed_at: new Date().toISOString()
          })
          .eq('id', log_id);
      }

      console.log(`Successfully committed ${entity_type} from staging to production`);

      return new Response(
        JSON.stringify({
          success: true,
          message: `Successfully committed ${entity_type} data to production`,
          rows_committed: commitResult
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } else if (action === 'discard') {
      // Clear staging table
      const { error: discardError } = await supabase.rpc('truncate_staging_table', {
        table_name: `csv_staging.${tables.staging}`
      });

      if (discardError) {
        throw discardError;
      }

      // Update import log status
      if (log_id) {
        await supabase
          .from('import_logs')
          .update({ 
            status: 'discarded',
            completed_at: new Date().toISOString()
          })
          .eq('id', log_id);
      }

      console.log(`Discarded staging data for ${entity_type}`);

      return new Response(
        JSON.stringify({
          success: true,
          message: `Discarded staging data for ${entity_type}`
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } else if (action === 'preview') {
      // Get preview of staged data
      const { data: previewData, error: previewError } = await supabase.rpc('get_staging_preview', {
        staging_table_name: tables.staging,
        row_limit: 50
      });

      if (previewError) {
        throw previewError;
      }

      return new Response(
        JSON.stringify({
          success: true,
          data: previewData,
          entity_type
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } else {
      throw new Error(`Invalid action: ${action}. Use 'commit', 'discard', or 'preview'`);
    }

  } catch (error: any) {
    console.error('Commit import error:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Commit failed'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
