-- Fix Financial Transactions RLS Policies
-- Drop overly permissive policies
DROP POLICY IF EXISTS "Users can view all financial transactions" ON financial_transactions;
DROP POLICY IF EXISTS "Users can insert financial transactions" ON financial_transactions;
DROP POLICY IF EXISTS "Users can update financial transactions" ON financial_transactions;
DROP POLICY IF EXISTS "Users can delete financial transactions" ON financial_transactions;

-- Create proper role-based policies for financial transactions
CREATE POLICY "Staff can view transactions" ON financial_transactions
FOR SELECT USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'manager') OR
  has_role(auth.uid(), 'accountant')
);

CREATE POLICY "Accountants and admins can insert transactions" ON financial_transactions
FOR INSERT WITH CHECK (
  has_role(auth.uid(), 'admin') OR
  has_role(auth.uid(), 'accountant')
);

CREATE POLICY "Accountants and admins can update transactions" ON financial_transactions
FOR UPDATE USING (
  has_role(auth.uid(), 'admin') OR
  has_role(auth.uid(), 'accountant')
);

CREATE POLICY "Only admins can delete transactions" ON financial_transactions
FOR DELETE USING (has_role(auth.uid(), 'admin'));

-- Fix Customer Role Assignment Issue
-- Create function to auto-assign customer role on signup
CREATE OR REPLACE FUNCTION assign_customer_role()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_roles (user_id, role)
  VALUES (NEW.user_id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to auto-assign customer role
CREATE TRIGGER on_customer_created
AFTER INSERT ON customers
FOR EACH ROW EXECUTE FUNCTION assign_customer_role();