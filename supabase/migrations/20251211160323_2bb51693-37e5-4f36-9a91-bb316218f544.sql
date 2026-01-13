-- Drop existing policies and recreate with proper authentication requirements
DROP POLICY IF EXISTS "Admins and managers can manage fines" ON public.fines;
DROP POLICY IF EXISTS "Staff can view fines in their branches" ON public.fines;
DROP POLICY IF EXISTS "Staff can view fines" ON public.fines;

-- Ensure RLS is enabled
ALTER TABLE public.fines ENABLE ROW LEVEL SECURITY;

-- Admins and managers can manage all fines (requires authentication)
CREATE POLICY "Admins and managers can manage fines" 
ON public.fines 
FOR ALL 
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role));

-- Staff can view fines in their branches (requires authentication)
CREATE POLICY "Staff can view fines in their branches" 
ON public.fines 
FOR SELECT 
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR has_role(auth.uid(), 'manager'::app_role) 
  OR has_role(auth.uid(), 'accountant'::app_role) 
  OR (has_role(auth.uid(), 'employee'::app_role) AND has_branch_access(auth.uid(), branch_id))
);