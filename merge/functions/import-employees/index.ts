import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    const { employees } = await req.json();
    
    console.log(`Starting import of ${employees.length} employees`);
    
    const results = {
      successful: 0,
      failed: 0,
      skipped: 0,
      errors: [] as any[],
      imported: [] as string[],
    };

    // Role mapping from display names to database values
    const roleMap: Record<string, string> = {
      'administrator': 'admin',
      'admin': 'admin',
      'accountant': 'accountant',
      'employee': 'employee',
      'manager': 'manager',
      'مساعد مدير': 'manager', // Assistant Manager in Arabic
      'customer': 'customer',
    };

    // Get all branches for mapping
    const { data: allBranches } = await supabaseAdmin
      .from('branches')
      .select('id, name');
    
    const branchMap = new Map<string, string>();
    if (allBranches) {
      for (const branch of allBranches) {
        // Map both full name and abbreviations
        branchMap.set(branch.name.toLowerCase(), branch.id);
        // Also map common abbreviations
        if (branch.name.includes('Head Office')) branchMap.set('ho', branch.id);
        if (branch.name.includes('Dubai')) branchMap.set('db', branch.id);
        if (branch.name.includes('Abu Dhabi')) branchMap.set('ad', branch.id);
        if (branch.name.includes('Musaffah')) branchMap.set('mf', branch.id);
        if (branch.name.includes('Sarouj')) branchMap.set('sj', branch.id);
        if (branch.name.includes('Sanaiya')) branchMap.set('ssn', branch.id);
        if (branch.name.includes('Sharjah')) branchMap.set('shj', branch.id);
      }
    }

    for (let i = 0; i < employees.length; i++) {
      const employee = employees[i];
      
      try {
        const email = employee.email?.trim();
        const fullName = employee.full_name?.trim();
        
        if (!email) {
          results.failed++;
          results.errors.push({
            row: i + 1,
            name: fullName || 'N/A',
            error: 'Email is required',
          });
          continue;
        }

        // Check if user already exists
        const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
        const existingUser = existingUsers?.users?.find(u => u.email?.toLowerCase() === email.toLowerCase());
        
        if (existingUser) {
          console.log(`User ${email} already exists, skipping...`);
          results.skipped++;
          continue;
        }
        
        const phone = employee.phone?.trim() || null;
        
        // Parse roles - can be array or comma-separated string
        let roles: string[] = [];
        if (Array.isArray(employee.roles)) {
          roles = employee.roles;
        } else if (typeof employee.roles === 'string') {
          roles = employee.roles.split(',').map((r: string) => r.trim());
        } else if (employee.role) {
          roles = [employee.role];
        }
        
        // Map roles to database values
        const mappedRoles = roles
          .map(r => roleMap[r.toLowerCase()] || roleMap[r])
          .filter(Boolean);
        
        // Default to employee if no valid roles
        if (mappedRoles.length === 0) {
          mappedRoles.push('employee');
        }

        // Parse branches - can be array or comma-separated string
        let branches: string[] = [];
        if (Array.isArray(employee.branches)) {
          branches = employee.branches;
        } else if (typeof employee.branches === 'string') {
          branches = employee.branches.split(',').map((b: string) => b.trim());
        } else if (employee.branch) {
          branches = [employee.branch];
        }

        // Create auth user with a temporary password
        const tempPassword = `Temp${Math.random().toString(36).slice(2)}!`;
        
        console.log(`Creating user: ${email} with roles: ${mappedRoles.join(', ')}`);
        
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: email,
          password: tempPassword,
          email_confirm: true,
          user_metadata: {
            full_name: fullName,
          }
        });

        if (authError) throw authError;
        if (!authData.user) throw new Error("Failed to create user");

        const userId = authData.user.id;

        // Create profile
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .insert({
            user_id: userId,
            full_name: fullName,
            phone: phone,
            is_active: employee.status ? employee.status.toLowerCase() === 'active' : true,
          });

        if (profileError) {
          console.error(`Profile error for ${email}:`, profileError);
          // Continue anyway, profile might already exist
        }

        // Assign all roles (deduplicated)
        const uniqueRoles = [...new Set(mappedRoles)];
        for (const role of uniqueRoles) {
          const { error: roleError } = await supabaseAdmin
            .from('user_roles')
            .insert({
              user_id: userId,
              role: role,
            });

          if (roleError) {
            console.error(`Role error for ${email} (${role}):`, roleError);
            // Continue with other roles
          }
        }

        // Assign all branches
        for (const branch of branches) {
          // Extract branch code from format like "HO# Head Office" or just "Head Office"
          let branchId: string | undefined;
          
          // Try matching by abbreviation first (e.g., "HO#" -> "ho")
          const abbrevMatch = branch.match(/^([A-Z]+)#/i);
          if (abbrevMatch) {
            branchId = branchMap.get(abbrevMatch[1].toLowerCase());
          }
          
          // If not found, try matching by full name
          if (!branchId) {
            const branchName = branch.replace(/^[A-Z]+#\s*/i, '').trim().toLowerCase();
            branchId = branchMap.get(branchName);
            
            // Try partial matching
            if (!branchId) {
              for (const [key, id] of branchMap.entries()) {
                if (branchName.includes(key) || key.includes(branchName)) {
                  branchId = id;
                  break;
                }
              }
            }
          }

          if (branchId) {
            const { error: branchError } = await supabaseAdmin
              .from('user_branches')
              .insert({
                user_id: userId,
                branch_id: branchId,
              });

            if (branchError) {
              console.error(`Branch error for ${email}:`, branchError);
              // Continue with other branches
            }
          } else {
            console.warn(`Branch not found: ${branch}`);
          }
        }

        // Set current branch (first branch or default)
        if (branches.length > 0) {
          const firstBranch = branches[0];
          const abbrevMatch = firstBranch.match(/^([A-Z]+)#/i);
          let currentBranchId: string | undefined;
          
          if (abbrevMatch) {
            currentBranchId = branchMap.get(abbrevMatch[1].toLowerCase());
          }
          
          if (!currentBranchId) {
            const branchName = firstBranch.replace(/^[A-Z]+#\s*/i, '').trim().toLowerCase();
            currentBranchId = branchMap.get(branchName);
          }
          
          if (currentBranchId) {
            await supabaseAdmin
              .from('profiles')
              .update({ current_branch_id: currentBranchId })
              .eq('user_id', userId);
          }
        }

        results.successful++;
        results.imported.push(email);
        console.log(`Successfully created user: ${email}`);
        
      } catch (error: any) {
        console.error(`Error importing employee ${i + 1}:`, error);
        results.failed++;
        results.errors.push({
          row: i + 1,
          email: employee.email,
          name: employee.full_name,
          error: error.message,
        });
      }
    }

    console.log(`Import complete: ${results.successful} successful, ${results.failed} failed, ${results.skipped} skipped`);

    return new Response(
      JSON.stringify(results),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Import error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );
  }
});
