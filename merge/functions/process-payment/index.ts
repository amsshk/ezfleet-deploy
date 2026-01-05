import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PaymentRequest {
  rentalId: string;
  amount: number;
  paymentMethod: "cash" | "card" | "bank_transfer" | "online";
  customerId: string;
  notes?: string;
}

// Role verification helper
async function verifyStaffRole(
  supabase: any,
  authHeader: string | null
): Promise<{ authorized: boolean; userId?: string; error?: string }> {
  if (!authHeader) {
    return { authorized: false, error: "Missing authorization header" };
  }

  const token = authHeader.replace("Bearer ", "");
  
  // Get user from JWT
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return { authorized: false, error: "Invalid or expired token" };
  }

  // Check if user has staff role (admin, manager, employee, or accountant)
  const { data: roles, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);

  if (roleError) {
    console.error("Error checking user roles:", roleError);
    return { authorized: false, error: "Failed to verify user role" };
  }

  const allowedRoles = ["admin", "manager", "employee", "accountant"];
  const hasStaffRole = roles?.some((r: { role: string }) => allowedRoles.includes(r.role));

  if (!hasStaffRole) {
    return { authorized: false, error: "Forbidden: Staff access required" };
  }

  return { authorized: true, userId: user.id };
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify staff role before processing any action
    const authHeader = req.headers.get("Authorization");
    const { authorized, error: authError } = await verifyStaffRole(supabase, authHeader);

    if (!authorized) {
      return new Response(
        JSON.stringify({ success: false, error: authError }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const payment: PaymentRequest = await req.json();
    console.log("Processing payment:", payment);

    // Validate payment amount
    if (payment.amount <= 0) {
      throw new Error("Payment amount must be greater than 0");
    }

    // Record payment in rental_payments
    const { data: paymentRecord, error: paymentError } = await supabase
      .from("rental_payments")
      .insert({
        rental_id: payment.rentalId,
        customer_id: payment.customerId,
        amount: payment.amount,
        payment_method: payment.paymentMethod,
        notes: payment.notes || `Payment for rental`,
      })
      .select()
      .single();

    if (paymentError) {
      console.error("Payment error:", paymentError);
      throw paymentError;
    }

    // Update rental paid_amount
    const { data: rental, error: rentalFetchError } = await supabase
      .from("rentals")
      .select("paid_amount")
      .eq("id", payment.rentalId)
      .single();

    if (rentalFetchError) throw rentalFetchError;

    const newPaidAmount = (rental.paid_amount || 0) + payment.amount;

    const { error: updateError } = await supabase
      .from("rentals")
      .update({ paid_amount: newPaidAmount })
      .eq("id", payment.rentalId);

    if (updateError) throw updateError;

    console.log("Payment recorded:", paymentRecord.id);

    return new Response(
      JSON.stringify({
        success: true,
        payment: paymentRecord,
        message: "Payment processed successfully",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error processing payment:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
