-- Add transaction type, transaction number, and invoice reference to rental_payments
ALTER TABLE public.rental_payments 
ADD COLUMN IF NOT EXISTS transaction_type text DEFAULT 'payment',
ADD COLUMN IF NOT EXISTS transaction_number text,
ADD COLUMN IF NOT EXISTS invoice_id text,
ADD COLUMN IF NOT EXISTS is_refund boolean DEFAULT false;

-- Add comment for transaction types
COMMENT ON COLUMN public.rental_payments.transaction_type IS 'Type: payment, refund, hold, invoice';

-- Create index on transaction_number for quick lookups
CREATE INDEX IF NOT EXISTS idx_rental_payments_transaction_number ON public.rental_payments(transaction_number);
CREATE INDEX IF NOT EXISTS idx_rental_payments_transaction_type ON public.rental_payments(transaction_type);