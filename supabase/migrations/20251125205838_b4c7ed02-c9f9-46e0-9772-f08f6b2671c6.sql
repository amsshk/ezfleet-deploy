-- Create bank_accounts table
CREATE TABLE IF NOT EXISTS public.bank_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  account_name text NOT NULL,
  account_number text NOT NULL,
  bank_name text NOT NULL,
  currency text DEFAULT 'AED',
  current_balance numeric DEFAULT 0,
  is_active boolean DEFAULT true,
  account_type text DEFAULT 'checking',
  branch_id uuid REFERENCES public.branches(id)
);

-- Create bank_transactions table
CREATE TABLE IF NOT EXISTS public.bank_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  
  -- Transaction details
  account_id uuid REFERENCES public.bank_accounts(id) ON DELETE CASCADE,
  transaction_date timestamp with time zone NOT NULL,
  description text NOT NULL,
  amount numeric NOT NULL,
  balance_after numeric,
  reference_number text,
  
  -- AI-powered categorization
  category text,
  subcategory text,
  ai_confidence numeric,
  ai_suggested_category text,
  is_categorized boolean DEFAULT false,
  
  -- Smart features
  is_duplicate boolean DEFAULT false,
  duplicate_of uuid REFERENCES public.bank_transactions(id),
  merchant_name text,
  notes text,
  tags text[],
  
  -- Reconciliation
  is_reconciled boolean DEFAULT false,
  reconciled_at timestamp with time zone,
  reconciled_by uuid,
  linked_transaction_id uuid
);

-- Enable RLS
ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_transactions ENABLE ROW LEVEL SECURITY;

-- Policies for bank_accounts
CREATE POLICY "Admins and accountants can manage bank accounts"
ON public.bank_accounts
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'accountant'::app_role));

CREATE POLICY "Staff can view bank accounts"
ON public.bank_accounts
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role) OR has_role(auth.uid(), 'accountant'::app_role));

-- Policies for bank_transactions
CREATE POLICY "Admins and accountants can manage transactions"
ON public.bank_transactions
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'accountant'::app_role));

CREATE POLICY "Staff can view transactions"
ON public.bank_transactions
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'manager'::app_role) OR has_role(auth.uid(), 'accountant'::app_role));

-- Triggers for updated_at
CREATE TRIGGER update_bank_accounts_updated_at
BEFORE UPDATE ON public.bank_accounts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bank_transactions_updated_at
BEFORE UPDATE ON public.bank_transactions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for transactions
ALTER TABLE public.bank_transactions REPLICA IDENTITY FULL;

-- Create indexes for better performance
CREATE INDEX idx_bank_transactions_account_id ON public.bank_transactions(account_id);
CREATE INDEX idx_bank_transactions_date ON public.bank_transactions(transaction_date DESC);
CREATE INDEX idx_bank_transactions_category ON public.bank_transactions(category);
CREATE INDEX idx_bank_transactions_reconciled ON public.bank_transactions(is_reconciled);