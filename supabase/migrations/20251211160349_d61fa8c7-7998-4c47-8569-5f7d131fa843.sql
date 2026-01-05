-- Drop the overly permissive SELECT policy
DROP POLICY IF EXISTS "All authenticated users can view migration jobs" ON public.storage_migration_jobs;

-- Create admin-only SELECT policy
CREATE POLICY "Admins can view migration jobs" 
ON public.storage_migration_jobs 
FOR SELECT 
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));