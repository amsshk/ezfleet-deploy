-- Drop the restrictive policy
DROP POLICY IF EXISTS "Users can view their own migration jobs" ON storage_migration_jobs;

-- Create a new policy that allows all authenticated users to view migration jobs
CREATE POLICY "All authenticated users can view migration jobs" 
ON storage_migration_jobs 
FOR SELECT 
USING (true);