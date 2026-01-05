-- Fix critical RLS policy issues

-- 1. Fix fines table - remove public access, add role-based policies
DROP POLICY IF EXISTS "Allow all access to fines" ON public.fines;

CREATE POLICY "Staff can view fines"
ON public.fines FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
);

CREATE POLICY "Staff can manage fines"
ON public.fines FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role)
);

-- 2. Fix fines_sync_log table - remove public access, add admin-only policies
DROP POLICY IF EXISTS "Allow all access to fines_sync_log" ON public.fines_sync_log;

CREATE POLICY "Admins can view sync logs"
ON public.fines_sync_log FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can manage sync logs"
ON public.fines_sync_log FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- 3. Fix profiles table - restrict to own profile only, with admin/manager access
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

CREATE POLICY "Users view own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins view all profiles"
ON public.profiles FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Managers view branch staff"
ON public.profiles FOR SELECT
USING (
  has_role(auth.uid(), 'manager'::app_role) AND
  EXISTS (
    SELECT 1 FROM user_branches ub1, user_branches ub2
    WHERE ub1.user_id = auth.uid()
    AND ub2.user_id = profiles.user_id
    AND ub1.branch_id = ub2.branch_id
  )
);