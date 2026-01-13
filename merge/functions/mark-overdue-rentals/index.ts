/**
 * MARK OVERDUE RENTALS - Cron Job Edge Function
 * Runs on schedule to mark checked_out rentals as overdue
 * when return_datetime_planned has passed
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-key',
};

Deno.serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify cron key for security (since JWT is disabled for cron jobs)
    const cronKey = req.headers.get('x-cron-key');
    const expectedKey = Deno.env.get('SYNC_CRON_KEY');
    
    if (cronKey !== expectedKey) {
      console.error('Invalid cron key');
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client with service role
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const now = new Date().toISOString();
    console.log(`[mark-overdue-rentals] Starting at ${now}`);

    // Find and update overdue rentals
    const { data: overdueRentals, error: updateError } = await supabase
      .from('rentals')
      .update({ status: 'overdue' })
      .in('status', ['checked_out', 'in_rental'])
      .lt('return_datetime_planned', now)
      .select('id, rental_number, customer_id, vehicle_id, return_datetime_planned');

    if (updateError) {
      throw updateError;
    }

    const count = overdueRentals?.length || 0;
    console.log(`[mark-overdue-rentals] Marked ${count} rentals as overdue`);

    // Log activity for each overdue rental
    if (count > 0) {
      const logEntries = overdueRentals.map((rental: any) => ({
        module: 'rentals',
        action: 'update',
        entity_type: 'rental',
        entity_id: rental.id,
        details: {
          action: 'mark_overdue',
          rental_number: rental.rental_number,
          planned_return: rental.return_datetime_planned,
        },
      }));

      await supabase.from('system_logs').insert(logEntries);
    }

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        timestamp: now,
        rentals_marked_overdue: count,
        rental_ids: overdueRentals?.map((r: any) => r.id) || [],
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[mark-overdue-rentals] Error:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
