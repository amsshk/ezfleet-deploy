-- Drop the overly permissive SELECT policy
DROP POLICY IF EXISTS "All authenticated can view feature toggles" ON public.feature_toggles;

-- Create new SELECT policy that requires authentication
CREATE POLICY "Authenticated users can view feature toggles" 
ON public.feature_toggles 
FOR SELECT 
TO authenticated
USING (true);