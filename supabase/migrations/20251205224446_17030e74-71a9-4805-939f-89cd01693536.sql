-- Drop the restrictive admin-only policy
DROP POLICY IF EXISTS "Admins can manage customer profiles" ON customer_profiles;

-- Create a new policy that allows admins, managers, and employees to manage customer profiles
CREATE POLICY "Staff can manage customer profiles" 
ON customer_profiles 
FOR ALL 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
);