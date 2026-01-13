import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RentalRequest {
  action: "create" | "update" | "checkout" | "checkin" | "close" | "cancel" | "get" | "list" | "payment" | "summary";
  rentalId?: string;
  rental?: {
    vehicle_id: string;
    customer_id: string;
    pickup_date: string;
    expected_return: string;
    daily_rate: number;
    deposit?: number;
    notes?: string;
    auto_calculate_price?: boolean;
    payment_method?: "cash" | "card" | "bank_transfer" | "online";
    payment_amount?: number;
  };
  checkoutData?: {
    odometer_out: number;
    fuel_level_out: number;
    has_damage_out?: boolean;
    deposit_amount?: number;
    deposit_method?: string;
    deposit_reference?: string;
  };
  checkinData?: {
    return_branch_id: string;
    odometer_in: number;
    fuel_level_in: number;
    has_damage_in?: boolean;
    fuel_rate_per_percent?: number;
  };
  paymentData?: {
    amount: number;
    method?: string;
    type?: string;
    reference?: string;
    notes?: string;
  };
  adminOverride?: boolean;
  filters?: {
    status?: string;
    vehicle_id?: string;
    customer_id?: string;
    date_from?: string;
    date_to?: string;
  };
}

const generateRentalNumber = (): string => {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `RNT-${timestamp}-${random}`;
};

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

  // Check if user has staff role (admin, manager, employee, or accountant for financial ops)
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

    const request: RentalRequest = await req.json();
    console.log("Rental management action:", request.action);

    let result;

    switch (request.action) {
      case "create": {
        if (!request.rental) {
          throw new Error("Rental data is required");
        }

        const rental = request.rental;

        // Validate dates
        const pickupDate = new Date(rental.pickup_date);
        const expectedReturn = new Date(rental.expected_return);
        if (expectedReturn <= pickupDate) {
          throw new Error("Expected return date must be after pickup date");
        }

        // Check vehicle availability
        const { data: vehicle, error: vehicleError } = await supabase
          .from("vehicles")
          .select("*")
          .eq("id", rental.vehicle_id)
          .eq("is_active", true)
          .single();

        if (vehicleError || !vehicle) {
          throw new Error("Vehicle not found or inactive");
        }

        if (vehicle.status !== "available") {
          throw new Error(`Vehicle is currently ${vehicle.status} and not available for rental`);
        }

        // Calculate total amount
        const days = Math.ceil((expectedReturn.getTime() - pickupDate.getTime()) / (1000 * 60 * 60 * 24));
        const totalAmount = rental.daily_rate * days;

        // Generate rental number
        const rentalNumber = generateRentalNumber();

        // Create rental
        const { data: newRental, error: rentalError } = await supabase
          .from("rentals")
          .insert({
            rental_number: rentalNumber,
            vehicle_id: rental.vehicle_id,
            customer_id: rental.customer_id,
            pickup_date: rental.pickup_date,
            expected_return: rental.expected_return,
            daily_rate: rental.daily_rate,
            total_amount: totalAmount,
            deposit: rental.deposit || 0,
            status: "active",
            notes: rental.notes,
          })
          .select()
          .single();

        if (rentalError) throw rentalError;

        // Update vehicle status to rented
        await supabase
          .from("vehicles")
          .update({
            status: "rented",
            expected_return_date: rental.expected_return,
          })
          .eq("id", rental.vehicle_id);

        console.log("Rental created:", newRental.id);

        // Process payment if provided
        if (rental.payment_amount && rental.payment_amount > 0) {
          const { error: paymentError } = await supabase
            .from("rental_payments")
            .insert({
              rental_id: newRental.id,
              customer_id: rental.customer_id,
              amount: rental.payment_amount,
              payment_method: rental.payment_method || "cash",
              notes: `Initial payment for rental ${rentalNumber}`,
            });

          if (paymentError) {
            console.error("Payment recording failed (non-blocking):", paymentError);
          } else {
            // Update paid amount
            await supabase
              .from("rentals")
              .update({ paid_amount: rental.payment_amount })
              .eq("id", newRental.id);
          }
        }

        result = {
          success: true,
          message: "Rental created successfully",
          rental: newRental,
        };
        break;
      }

      case "update": {
        if (!request.rentalId) {
          throw new Error("Rental ID is required");
        }
        if (!request.rental) {
          throw new Error("Rental data is required");
        }

        const { data: existingRental, error: existingError } = await supabase
          .from("rentals")
          .select("*")
          .eq("id", request.rentalId)
          .maybeSingle();

        if (existingError) throw existingError;
        if (!existingRental) {
          throw new Error("Rental not found");
        }

        const updateData: Record<string, any> = {};
        const rental = request.rental;

        if (rental.pickup_date) updateData.pickup_date = rental.pickup_date;
        if (rental.expected_return) updateData.expected_return = rental.expected_return;
        if (rental.daily_rate !== undefined) updateData.daily_rate = rental.daily_rate;
        if (rental.deposit !== undefined) updateData.deposit = rental.deposit;
        if (rental.notes !== undefined) updateData.notes = rental.notes;

        // Recalculate total if dates or rate changed
        if (rental.pickup_date || rental.expected_return || rental.daily_rate !== undefined) {
          const pickupDate = new Date(rental.pickup_date || existingRental.pickup_date);
          const expectedReturn = new Date(rental.expected_return || existingRental.expected_return);
          const dailyRate = rental.daily_rate ?? existingRental.daily_rate;
          const days = Math.ceil((expectedReturn.getTime() - pickupDate.getTime()) / (1000 * 60 * 60 * 24));
          updateData.total_amount = dailyRate * days;
        }

        const { data: updatedRental, error: updateError } = await supabase
          .from("rentals")
          .update(updateData)
          .eq("id", request.rentalId)
          .select()
          .single();

        if (updateError) throw updateError;

        // Update vehicle expected return if changed
        if (rental.expected_return && existingRental.vehicle_id) {
          await supabase
            .from("vehicles")
            .update({ expected_return_date: rental.expected_return })
            .eq("id", existingRental.vehicle_id);
        }

        result = {
          success: true,
          message: "Rental updated successfully",
          rental: updatedRental,
        };
        break;
      }

      case "checkout": {
        if (!request.rentalId) {
          throw new Error("Rental ID is required");
        }
        if (!request.checkoutData) {
          throw new Error("Checkout data is required");
        }

        const checkoutData = request.checkoutData;

        // Call the checkout_rental database function
        const { data: checkoutResult, error: checkoutError } = await supabase.rpc(
          "checkout_rental",
          {
            p_rental_id: request.rentalId,
            p_odometer_out: checkoutData.odometer_out,
            p_fuel_level_out: checkoutData.fuel_level_out,
            p_has_damage_out: checkoutData.has_damage_out || false,
            p_deposit_amount: checkoutData.deposit_amount || 0,
            p_deposit_method: checkoutData.deposit_method || "cash",
            p_deposit_reference: checkoutData.deposit_reference || null,
          }
        );

        if (checkoutError) throw checkoutError;

        console.log("Rental checked out:", checkoutResult);

        result = {
          success: true,
          message: "Vehicle checked out successfully",
          ...checkoutResult,
        };
        break;
      }

      case "checkin": {
        if (!request.rentalId) {
          throw new Error("Rental ID is required");
        }
        if (!request.checkinData) {
          throw new Error("Check-in data is required");
        }

        const checkinData = request.checkinData;

        // Call the checkin_rental database function
        const { data: checkinResult, error: checkinError } = await supabase.rpc(
          "checkin_rental",
          {
            p_rental_id: request.rentalId,
            p_return_branch_id: checkinData.return_branch_id,
            p_odometer_in: checkinData.odometer_in,
            p_fuel_level_in: checkinData.fuel_level_in,
            p_has_damage_in: checkinData.has_damage_in || false,
            p_fuel_rate_per_percent: checkinData.fuel_rate_per_percent || 5.0,
          }
        );

        if (checkinError) throw checkinError;

        console.log("Rental checked in:", checkinResult);

        result = {
          success: true,
          message: "Vehicle checked in successfully",
          ...checkinResult,
        };
        break;
      }

      case "close": {
        if (!request.rentalId) {
          throw new Error("Rental ID is required");
        }

        // Use the close_rental database function with payment validation
        const { data: closeResult, error: closeError } = await supabase.rpc(
          "close_rental",
          {
            p_rental_id: request.rentalId,
            p_admin_override: request.adminOverride || false,
          }
        );

        if (closeError) throw closeError;

        console.log("Rental closed:", closeResult);

        result = {
          success: true,
          message: "Rental closed successfully",
          ...closeResult,
        };
        break;
      }

      case "payment": {
        if (!request.rentalId) {
          throw new Error("Rental ID is required");
        }
        if (!request.paymentData) {
          throw new Error("Payment data is required");
        }

        const paymentData = request.paymentData;

        // Use the record_rental_payment database function
        const { data: paymentResult, error: paymentError } = await supabase.rpc(
          "record_rental_payment",
          {
            p_rental_id: request.rentalId,
            p_amount: paymentData.amount,
            p_method: paymentData.method || "cash",
            p_type: paymentData.type || "rent",
            p_reference: paymentData.reference || null,
            p_notes: paymentData.notes || null,
          }
        );

        if (paymentError) throw paymentError;

        console.log("Payment recorded:", paymentResult);

        result = {
          success: true,
          message: "Payment recorded successfully",
          ...paymentResult,
        };
        break;
      }

      case "summary": {
        if (!request.rentalId) {
          throw new Error("Rental ID is required");
        }

        // Get financial summary
        const { data: summaryResult, error: summaryError } = await supabase.rpc(
          "get_rental_financial_summary",
          { p_rental_id: request.rentalId }
        );

        if (summaryError) throw summaryError;

        result = {
          success: true,
          ...summaryResult,
        };
        break;
      }

      case "cancel": {
        if (!request.rentalId) {
          throw new Error("Rental ID is required");
        }

        const { data: rental, error: getError } = await supabase
          .from("rentals")
          .select("*")
          .eq("id", request.rentalId)
          .single();

        if (getError || !rental) {
          throw new Error("Rental not found");
        }

        // Update rental status
        const { data: updatedRental, error: updateError } = await supabase
          .from("rentals")
          .update({
            status: "canceled",
          })
          .eq("id", request.rentalId)
          .select()
          .single();

        if (updateError) throw updateError;

        // Update vehicle status back to available
        await supabase
          .from("vehicles")
          .update({
            status: "available",
            expected_return_date: null,
          })
          .eq("id", rental.vehicle_id);

        result = {
          success: true,
          message: "Rental cancelled successfully",
          rental: updatedRental,
        };
        break;
      }

      case "get": {
        if (!request.rentalId) {
          throw new Error("Rental ID is required");
        }

        const { data: rental, error: getError } = await supabase
          .from("rentals")
          .select(`
            *,
            vehicle:vehicles(*),
            customer:customer_profiles(*)
          `)
          .eq("id", request.rentalId)
          .single();

        if (getError) throw getError;

        result = {
          success: true,
          rental,
        };
        break;
      }

      case "list": {
        let query = supabase
          .from("rentals")
          .select(`
            *,
            vehicle:vehicles(make, model, plate_number, image_url),
            customer:customer_profiles(name_en, email, mobile)
          `)
          .order("created_at", { ascending: false });

        if (request.filters) {
          if (request.filters.status) {
            query = query.eq("status", request.filters.status);
          }
          if (request.filters.vehicle_id) {
            query = query.eq("vehicle_id", request.filters.vehicle_id);
          }
          if (request.filters.customer_id) {
            query = query.eq("customer_id", request.filters.customer_id);
          }
          if (request.filters.date_from) {
            query = query.gte("pickup_date", request.filters.date_from);
          }
          if (request.filters.date_to) {
            query = query.lte("expected_return", request.filters.date_to);
          }
        }

        const { data: rentals, error: listError } = await query;

        if (listError) throw listError;

        result = {
          success: true,
          rentals,
          count: rentals?.length || 0,
        };
        break;
      }

      default:
        throw new Error(`Unknown action: ${request.action}`);
    }

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in rental management:", error);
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
