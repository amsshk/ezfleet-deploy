-- Create financial_transactions table for importing transaction records
CREATE TABLE IF NOT EXISTS public.financial_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  transaction_ref TEXT NOT NULL,
  description TEXT NOT NULL,
  transaction_type TEXT NOT NULL,
  amount_in DECIMAL(10,2) DEFAULT 0,
  amount_out DECIMAL(10,2) DEFAULT 0,
  fees DECIMAL(10,2) DEFAULT 0,
  payment_method TEXT,
  category TEXT,
  transaction_date TIMESTAMP WITH TIME ZONE NOT NULL,
  date_added TIMESTAMP WITH TIME ZONE,
  author TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_financial_transactions_ref ON public.financial_transactions(transaction_ref);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_date ON public.financial_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_category ON public.financial_transactions(category);

-- Enable RLS
ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;

-- Create policies for authenticated users
CREATE POLICY "Users can view all financial transactions"
  ON public.financial_transactions
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert financial transactions"
  ON public.financial_transactions
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can update financial transactions"
  ON public.financial_transactions
  FOR UPDATE
  USING (auth.role() = 'authenticated');

CREATE POLICY "Users can delete financial transactions"
  ON public.financial_transactions
  FOR DELETE
  USING (auth.role() = 'authenticated');

-- Add trigger for updated_at
CREATE TRIGGER update_financial_transactions_updated_at
  BEFORE UPDATE ON public.financial_transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();