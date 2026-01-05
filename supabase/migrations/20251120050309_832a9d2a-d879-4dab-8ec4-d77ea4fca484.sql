-- Add customer role to existing app_role enum
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'customer';

-- Create customers table to link auth users to contract customers
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT,
  id_number TEXT UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  is_active BOOLEAN DEFAULT true
);

-- Enable RLS on customers table
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- Customers can view their own data
CREATE POLICY "Customers can view their own profile"
ON public.customers FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Customers can update their own data
CREATE POLICY "Customers can update their own profile"
ON public.customers FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Admins and managers can view all customers
CREATE POLICY "Staff can view all customers"
ON public.customers FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role));

-- Admins can manage customers
CREATE POLICY "Admins can manage customers"
ON public.customers FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add customer policies for contracts - customers can view their own contracts
CREATE POLICY "Customers can view their own contracts"
ON public.contracts FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.customers
    WHERE customers.user_id = auth.uid()
    AND (customers.email = contracts.customer_email OR customers.id_number = contracts.customer_id_number)
  )
);

-- Add customer policies for fines - customers can view fines assigned to them
CREATE POLICY "Customers can view their assigned fines"
ON public.fines FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.customers
    WHERE customers.user_id = auth.uid()
    AND customers.id_number = fines.assigned_to_customer
  )
);

-- Trigger for updating customers updated_at
CREATE TRIGGER update_customers_updated_at
BEFORE UPDATE ON public.customers
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();