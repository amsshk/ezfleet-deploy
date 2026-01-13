import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CustomerRequest {
  action: "add" | "update" | "get" | "list" | "search";
  customerId?: string;
  customer?: {
    name_en: string;
    email: string;
    mobile?: string;
    name_ar?: string;
    emirates_id?: string;
    driving_license?: string;
    nationality?: string;
    gender?: string;
    date_of_birth?: string;
    type?: string;
    license_expiry?: string;
  };
  searchQuery?: string;
  filters?: {
    type?: string;
    is_blacklisted?: boolean;
  };
}

// Input validation helper
const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 255;
};

const validatePhone = (phone: string): boolean => {
  // Allow international formats, 7-15 digits
  const phoneRegex = /^[\d\s\-\+\(\)]{7,20}$/;
  return phoneRegex.test(phone);
};

const sanitizeString = (str: string, maxLength: number = 255): string => {
  return str.trim().slice(0, maxLength);
};

// Escape LIKE pattern wildcards to prevent pattern injection
const escapeLikePattern = (str: string): string => {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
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

    const request: CustomerRequest = await req.json();
    console.log("Customer management action:", request.action);

    let result;

    switch (request.action) {
      case "add": {
        if (!request.customer) {
          throw new Error("Customer data is required");
        }

        const customer = request.customer;

        // Validate required fields
        if (!customer.name_en || customer.name_en.trim().length === 0) {
          return new Response(
            JSON.stringify({ success: false, error: "Customer name is required" }),
            { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }

        if (customer.email && !validateEmail(customer.email)) {
          return new Response(
            JSON.stringify({ success: false, error: "Valid email is required" }),
            { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }

        if (customer.mobile && !validatePhone(customer.mobile)) {
          return new Response(
            JSON.stringify({ success: false, error: "Invalid phone number format" }),
            { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }

        // Sanitize inputs
        const sanitizedCustomer = {
          name_en: sanitizeString(customer.name_en, 100),
          email: customer.email ? sanitizeString(customer.email.toLowerCase(), 255) : null,
          mobile: customer.mobile ? sanitizeString(customer.mobile, 20) : null,
          name_ar: customer.name_ar ? sanitizeString(customer.name_ar, 100) : null,
          emirates_id: customer.emirates_id ? sanitizeString(customer.emirates_id, 50) : null,
          driving_license: customer.driving_license ? sanitizeString(customer.driving_license, 50) : null,
          nationality: customer.nationality ? sanitizeString(customer.nationality, 100) : null,
          gender: customer.gender,
          date_of_birth: customer.date_of_birth || null,
          type: customer.type || "individual",
          license_expiry: customer.license_expiry || null,
        };

        // Check if customer with email already exists
        if (sanitizedCustomer.email) {
          const { data: existingCustomer } = await supabase
            .from("customer_profiles")
            .select("id, name_en, email")
            .eq("email", sanitizedCustomer.email)
            .maybeSingle();

          if (existingCustomer) {
            return new Response(
              JSON.stringify({
                success: false,
                error: `Customer already registered with email: ${sanitizedCustomer.email}`,
                existingCustomer: {
                  id: existingCustomer.id,
                  name: existingCustomer.name_en,
                },
              }),
              { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
            );
          }
        }

        // Check if Emirates ID already exists (if provided)
        if (sanitizedCustomer.emirates_id) {
          const { data: existingId } = await supabase
            .from("customer_profiles")
            .select("id, name_en, emirates_id")
            .eq("emirates_id", sanitizedCustomer.emirates_id)
            .maybeSingle();

          if (existingId) {
            return new Response(
              JSON.stringify({
                success: false,
                error: `Customer already registered with Emirates ID: ${sanitizedCustomer.emirates_id}`,
                existingCustomer: {
                  id: existingId.id,
                  name: existingId.name_en,
                },
              }),
              { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
            );
          }
        }

        const { data: newCustomer, error: insertError } = await supabase
          .from("customer_profiles")
          .insert(sanitizedCustomer)
          .select()
          .single();

        if (insertError) throw insertError;

        console.log("Customer registered successfully:", newCustomer.id);

        result = {
          success: true,
          message: "Customer registered successfully",
          customer: newCustomer,
        };
        break;
      }

      case "update": {
        if (!request.customerId || !request.customer) {
          throw new Error("Customer ID and data are required");
        }

        // Validate email if being updated
        if (request.customer.email && !validateEmail(request.customer.email)) {
          return new Response(
            JSON.stringify({ success: false, error: "Invalid email format" }),
            { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }

        // Validate phone if being updated
        if (request.customer.mobile && !validatePhone(request.customer.mobile)) {
          return new Response(
            JSON.stringify({ success: false, error: "Invalid phone number format" }),
            { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }

        // Sanitize update data
        const updateData: any = {};
        if (request.customer.name_en) updateData.name_en = sanitizeString(request.customer.name_en, 100);
        if (request.customer.email) updateData.email = sanitizeString(request.customer.email.toLowerCase(), 255);
        if (request.customer.mobile) updateData.mobile = sanitizeString(request.customer.mobile, 20);
        if (request.customer.name_ar) updateData.name_ar = sanitizeString(request.customer.name_ar, 100);
        if (request.customer.emirates_id) updateData.emirates_id = sanitizeString(request.customer.emirates_id, 50);
        if (request.customer.driving_license) updateData.driving_license = sanitizeString(request.customer.driving_license, 50);
        if (request.customer.nationality) updateData.nationality = sanitizeString(request.customer.nationality, 100);
        if (request.customer.gender) updateData.gender = request.customer.gender;
        if (request.customer.date_of_birth) updateData.date_of_birth = request.customer.date_of_birth;
        if (request.customer.type) updateData.type = request.customer.type;
        if (request.customer.license_expiry) updateData.license_expiry = request.customer.license_expiry;

        const { data: updatedCustomer, error: updateError } = await supabase
          .from("customer_profiles")
          .update(updateData)
          .eq("id", request.customerId)
          .select()
          .single();

        if (updateError) throw updateError;

        result = {
          success: true,
          message: "Customer updated successfully",
          customer: updatedCustomer,
        };
        break;
      }

      case "get": {
        if (!request.customerId) {
          throw new Error("Customer ID is required");
        }

        const { data: customer, error: getError } = await supabase
          .from("customer_profiles")
          .select(`
            *,
            rentals:rentals(
              id,
              rental_number,
              pickup_date,
              expected_return,
              status,
              total_amount,
              vehicle:vehicles(make, model, plate_number)
            )
          `)
          .eq("id", request.customerId)
          .single();

        if (getError) throw getError;

        result = {
          success: true,
          customer,
        };
        break;
      }

      case "list": {
        let query = supabase
          .from("customer_profiles")
          .select("*")
          .order("created_at", { ascending: false });

        if (request.filters) {
          if (request.filters.type) {
            query = query.eq("type", request.filters.type);
          }
          if (request.filters.is_blacklisted !== undefined) {
            query = query.eq("is_blacklisted", request.filters.is_blacklisted);
          }
        }

        const { data: customers, error: listError } = await query;

        if (listError) throw listError;

        result = {
          success: true,
          customers,
          count: customers?.length || 0,
        };
        break;
      }

      case "search": {
        if (!request.searchQuery || request.searchQuery.trim().length === 0) {
          throw new Error("Search query is required");
        }

        // Sanitize and escape LIKE wildcards to prevent pattern injection
        const searchTerm = escapeLikePattern(sanitizeString(request.searchQuery, 100));

        const { data: customers, error: searchError } = await supabase
          .from("customer_profiles")
          .select("*")
          .or(`name_en.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,mobile.ilike.%${searchTerm}%,emirates_id.ilike.%${searchTerm}%`)
          .order("created_at", { ascending: false })
          .limit(50);

        if (searchError) throw searchError;

        result = {
          success: true,
          customers,
          count: customers?.length || 0,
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
    console.error("Error in customer management:", error);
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
