import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Auth0User {
  user_id?: string;
  email?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  nickname?: string;
  picture?: string;
  connection?: string;
  password?: string;
  verify_email?: boolean;
  blocked?: boolean;
  email_verified?: boolean;
  app_metadata?: Record<string, any>;
  user_metadata?: Record<string, any>;
}

// Role verification helper - requires admin role for Auth0 management
async function verifyAdminRole(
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

  // Check if user has admin role - only admins can manage Auth0 users
  const { data: roles, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin");

  if (roleError) {
    console.error("Error checking user roles:", roleError);
    return { authorized: false, error: "Failed to verify user role" };
  }

  if (!roles?.length) {
    return { authorized: false, error: "Forbidden: Admin access required" };
  }

  return { authorized: true, userId: user.id };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify admin role before processing any Auth0 management action
    const authHeader = req.headers.get("Authorization");
    const { authorized, error: authError } = await verifyAdminRole(supabase, authHeader);

    if (!authorized) {
      return new Response(
        JSON.stringify({ success: false, error: authError }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const AUTH0_TOKEN = Deno.env.get('AUTH0_MANAGEMENT_API_TOKEN');
    if (!AUTH0_TOKEN) {
      throw new Error('Auth0 Management API token not configured');
    }

    // Decode the JWT to extract the domain
    const tokenParts = AUTH0_TOKEN.split('.');
    const payload = JSON.parse(atob(tokenParts[1]));
    const AUTH0_DOMAIN = payload.iss.replace('https://', '').replace('/', '');

    const { action, ...data } = await req.json();

    console.log(`Processing Auth0 action: ${action}`);

    let response;

    switch (action) {
      case 'getUsers':
        response = await fetch(`https://${AUTH0_DOMAIN}/api/v2/users?per_page=${data.perPage || 50}&page=${data.page || 0}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${AUTH0_TOKEN}`,
            'Content-Type': 'application/json',
          },
        });
        break;

      case 'getUser':
        if (!data.userId) throw new Error('userId is required');
        response = await fetch(`https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(data.userId)}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${AUTH0_TOKEN}`,
            'Content-Type': 'application/json',
          },
        });
        break;

      case 'createUser':
        if (!data.user) throw new Error('user data is required');
        response = await fetch(`https://${AUTH0_DOMAIN}/api/v2/users`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${AUTH0_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data.user),
        });
        break;

      case 'updateUser':
        if (!data.userId) throw new Error('userId is required');
        if (!data.updates) throw new Error('updates data is required');
        response = await fetch(`https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(data.userId)}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${AUTH0_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data.updates),
        });
        break;

      case 'deleteUser':
        if (!data.userId) throw new Error('userId is required');
        response = await fetch(`https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(data.userId)}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${AUTH0_TOKEN}`,
          },
        });
        break;

      case 'searchUsers':
        if (!data.query) throw new Error('query is required');
        const searchParams = new URLSearchParams({
          q: data.query,
          search_engine: 'v3',
          per_page: String(data.perPage || 50),
          page: String(data.page || 0),
        });
        response = await fetch(`https://${AUTH0_DOMAIN}/api/v2/users?${searchParams}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${AUTH0_TOKEN}`,
            'Content-Type': 'application/json',
          },
        });
        break;

      case 'getUserRoles':
        if (!data.userId) throw new Error('userId is required');
        response = await fetch(`https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(data.userId)}/roles`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${AUTH0_TOKEN}`,
            'Content-Type': 'application/json',
          },
        });
        break;

      case 'assignRoles':
        if (!data.userId) throw new Error('userId is required');
        if (!data.roles || !Array.isArray(data.roles)) throw new Error('roles array is required');
        response = await fetch(`https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(data.userId)}/roles`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${AUTH0_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ roles: data.roles }),
        });
        break;

      case 'removeRoles':
        if (!data.userId) throw new Error('userId is required');
        if (!data.roles || !Array.isArray(data.roles)) throw new Error('roles array is required');
        response = await fetch(`https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(data.userId)}/roles`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${AUTH0_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ roles: data.roles }),
        });
        break;

      case 'getRoles':
        response = await fetch(`https://${AUTH0_DOMAIN}/api/v2/roles?per_page=${data.perPage || 50}&page=${data.page || 0}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${AUTH0_TOKEN}`,
            'Content-Type': 'application/json',
          },
        });
        break;

      case 'getPermissions':
        if (!data.userId) throw new Error('userId is required');
        response = await fetch(`https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(data.userId)}/permissions`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${AUTH0_TOKEN}`,
            'Content-Type': 'application/json',
          },
        });
        break;

      case 'assignPermissions':
        if (!data.userId) throw new Error('userId is required');
        if (!data.permissions || !Array.isArray(data.permissions)) throw new Error('permissions array is required');
        response = await fetch(`https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(data.userId)}/permissions`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${AUTH0_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ permissions: data.permissions }),
        });
        break;

      case 'removePermissions':
        if (!data.userId) throw new Error('userId is required');
        if (!data.permissions || !Array.isArray(data.permissions)) throw new Error('permissions array is required');
        response = await fetch(`https://${AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(data.userId)}/permissions`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${AUTH0_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ permissions: data.permissions }),
        });
        break;

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    const responseData = response.status === 204 ? null : await response.json();

    if (!response.ok) {
      console.error('Auth0 API error:', responseData);
      throw new Error(responseData.message || 'Auth0 API request failed');
    }

    console.log(`Action ${action} completed successfully`);

    return new Response(
      JSON.stringify({ success: true, data: responseData }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error) {
    console.error('Error in auth0-management function:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
