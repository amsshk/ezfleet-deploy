import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface VehicleRequest {
  action: "add" | "update" | "get" | "list" | "delete" | "update_status";
  vehicleId?: string;
  vehicle?: {
    make: string;
    model: string;
    year: number;
    plate_number: string;
    color?: string;
    vin?: string;
    chassis_number?: string;
    mileage?: number;
    odometer?: number;
    status?: "available" | "rented" | "maintenance" | "reserved" | "sold";
    daily_rate?: number;
    branch_id?: string;
    current_location?: string;
    fuel_type?: string;
    transmission?: string;
    seats?: number;
    categories?: string[];
    insurance_expiry_date?: string;
    license_expiry_date?: string;
    notes?: string;
  };
  filters?: {
    status?: string;
    branch_id?: string;
    make?: string;
    available_only?: boolean;
  };
  newStatus?: "available" | "rented" | "maintenance" | "reserved" | "sold";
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

  // Check if user has staff role (admin, manager, or employee)
  const { data: roles, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);

  if (roleError) {
    console.error("Error checking user roles:", roleError);
    return { authorized: false, error: "Failed to verify user role" };
  }

  const allowedRoles = ["admin", "manager", "employee"];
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

    const request: VehicleRequest = await req.json();
    console.log("Vehicle management action:", request.action);

    let result;

    switch (request.action) {
      case "add": {
        if (!request.vehicle) {
          throw new Error("Vehicle data is required");
        }

        // Check if vehicle with VIN already exists
        if (request.vehicle.vin) {
          const { data: existing } = await supabase
            .from("vehicles")
            .select("id, plate_number")
            .eq("vin", request.vehicle.vin)
            .maybeSingle();

          if (existing) {
            return new Response(
              JSON.stringify({
                success: false,
                error: `Vehicle already exists with VIN ${request.vehicle.vin} (Plate: ${existing.plate_number})`,
              }),
              {
                status: 400,
                headers: { "Content-Type": "application/json", ...corsHeaders },
              }
            );
          }
        }

        // Check if plate number already exists
        const { data: existingPlate } = await supabase
          .from("vehicles")
          .select("id, vin")
          .eq("plate_number", request.vehicle.plate_number)
          .maybeSingle();

        if (existingPlate) {
          return new Response(
            JSON.stringify({
              success: false,
              error: `Vehicle already exists with plate number ${request.vehicle.plate_number}`,
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json", ...corsHeaders },
            }
          );
        }

        const { data: newVehicle, error: insertError } = await supabase
          .from("vehicles")
          .insert({
            ...request.vehicle,
            status: request.vehicle.status || "available",
            is_active: true,
          })
          .select()
          .single();

        if (insertError) throw insertError;

        result = {
          success: true,
          message: "Vehicle added to fleet successfully",
          vehicle: newVehicle,
        };
        break;
      }

      case "update": {
        if (!request.vehicleId || !request.vehicle) {
          throw new Error("Vehicle ID and data are required");
        }

        const { data: updatedVehicle, error: updateError } = await supabase
          .from("vehicles")
          .update(request.vehicle)
          .eq("id", request.vehicleId)
          .select()
          .single();

        if (updateError) throw updateError;

        result = {
          success: true,
          message: "Vehicle updated successfully",
          vehicle: updatedVehicle,
        };
        break;
      }

      case "update_status": {
        if (!request.vehicleId || !request.newStatus) {
          throw new Error("Vehicle ID and new status are required");
        }

        const { data: vehicle, error: statusError } = await supabase
          .from("vehicles")
          .update({ status: request.newStatus })
          .eq("id", request.vehicleId)
          .select()
          .single();

        if (statusError) throw statusError;

        // Log status change in maintenance log
        await supabase.from("vehicle_maintenance_log").insert({
          vehicle_id: request.vehicleId,
          note: `Status changed to ${request.newStatus}`,
          status_change: request.newStatus,
          log_date: new Date().toISOString(),
        });

        result = {
          success: true,
          message: `Vehicle status updated to ${request.newStatus}`,
          vehicle,
        };
        break;
      }

      case "get": {
        if (!request.vehicleId) {
          throw new Error("Vehicle ID is required");
        }

        const { data: vehicle, error: getError } = await supabase
          .from("vehicles")
          .select("*")
          .eq("id", request.vehicleId)
          .single();

        if (getError) throw getError;

        result = {
          success: true,
          vehicle,
        };
        break;
      }

      case "list": {
        let query = supabase.from("vehicles").select("*").eq("is_active", true);

        if (request.filters) {
          if (request.filters.status) {
            query = query.eq("status", request.filters.status);
          }
          if (request.filters.branch_id) {
            query = query.eq("branch_id", request.filters.branch_id);
          }
          if (request.filters.make) {
            query = query.ilike("make", `%${request.filters.make}%`);
          }
          if (request.filters.available_only) {
            query = query.eq("status", "available");
          }
        }

        const { data: vehicles, error: listError } = await query.order("created_at", { ascending: false });

        if (listError) throw listError;

        result = {
          success: true,
          vehicles,
          count: vehicles?.length || 0,
        };
        break;
      }

      case "delete": {
        if (!request.vehicleId) {
          throw new Error("Vehicle ID is required");
        }

        // Soft delete - mark as inactive instead of deleting
        const { data: vehicle, error: deleteError } = await supabase
          .from("vehicles")
          .update({ is_active: false, status: "sold" })
          .eq("id", request.vehicleId)
          .select()
          .single();

        if (deleteError) throw deleteError;

        result = {
          success: true,
          message: "Vehicle removed from fleet",
          vehicle,
        };
        break;
      }

      default:
        throw new Error(`Unknown action: ${request.action}`);
    }

    console.log("Vehicle operation completed:", result);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in vehicle management:", error);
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
