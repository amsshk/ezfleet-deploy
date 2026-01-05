-- Create helper function to check branch access (security definer to avoid recursion)
CREATE OR REPLACE FUNCTION public.has_branch_access(_user_id uuid, _branch_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    -- Admins see all
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'admin')
    OR
    -- Staff see their assigned branches
    EXISTS (SELECT 1 FROM public.user_branches WHERE user_id = _user_id AND branch_id = _branch_id)
    OR
    -- Allow null branch_id records (unassigned) to be visible to all authenticated staff
    _branch_id IS NULL
$$;

-- Update vehicles RLS policies
DROP POLICY IF EXISTS "Admins and managers can manage vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "All authenticated users can view vehicles" ON public.vehicles;

CREATE POLICY "Staff can view vehicles in their branches"
ON public.vehicles FOR SELECT
USING (has_branch_access(auth.uid(), branch_id));

CREATE POLICY "Admins and managers can manage vehicles"
ON public.vehicles FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role));

-- Update rentals RLS policies
DROP POLICY IF EXISTS "Staff can view rentals" ON public.rentals;
DROP POLICY IF EXISTS "Staff can manage rentals" ON public.rentals;

CREATE POLICY "Staff can view rentals in their branches"
ON public.rentals FOR SELECT
USING (has_branch_access(auth.uid(), branch_id));

CREATE POLICY "Staff can manage rentals in their branches"
ON public.rentals FOR ALL
USING (
  (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role))
  OR 
  (has_role(auth.uid(), 'employee'::app_role) AND has_branch_access(auth.uid(), branch_id))
);

-- Update fines RLS policies  
DROP POLICY IF EXISTS "Admins can manage fines" ON public.fines;
DROP POLICY IF EXISTS "Staff can view fines" ON public.fines;

CREATE POLICY "Staff can view fines in their branches"
ON public.fines FOR SELECT
USING (has_branch_access(auth.uid(), branch_id));

CREATE POLICY "Admins and managers can manage fines"
ON public.fines FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role));