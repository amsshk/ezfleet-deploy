-- Add branch subscription tracking
ALTER TABLE public.branches 
ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'active',
ADD COLUMN IF NOT EXISTS monthly_fee NUMERIC DEFAULT 2000,
ADD COLUMN IF NOT EXISTS subscription_start_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS subscription_end_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS last_payment_date TIMESTAMP WITH TIME ZONE;

-- Create branch_payments table to track subscription payments
CREATE TABLE IF NOT EXISTS public.branch_payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  payment_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  payment_method TEXT,
  payment_reference TEXT,
  billing_period_start DATE NOT NULL,
  billing_period_end DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on branch_payments
ALTER TABLE public.branch_payments ENABLE ROW LEVEL SECURITY;

-- Admins can manage branch payments
CREATE POLICY "Admins can manage branch payments"
ON public.branch_payments
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Staff can view branch payments
CREATE POLICY "Staff can view branch payments"
ON public.branch_payments
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR
  has_role(auth.uid(), 'manager'::app_role) OR
  has_role(auth.uid(), 'accountant'::app_role)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_branch_payments_branch_id ON public.branch_payments(branch_id);
CREATE INDEX IF NOT EXISTS idx_branch_payments_payment_date ON public.branch_payments(payment_date DESC);