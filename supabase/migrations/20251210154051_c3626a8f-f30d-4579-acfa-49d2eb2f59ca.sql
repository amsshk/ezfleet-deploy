-- Create rental_deposit_transactions table for clean deposit money trail
CREATE TABLE public.rental_deposit_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  rental_id uuid NOT NULL REFERENCES public.rentals(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customer_profiles(id) ON DELETE SET NULL,
  
  -- Transaction details
  method text NOT NULL, -- cash, card_block, bank_transfer, cheque, online
  direction text NOT NULL CHECK (direction IN ('in', 'out')), -- in = deposit taken, out = refund/usage
  amount numeric NOT NULL CHECK (amount > 0),
  
  -- References
  reference text, -- POS ref, bank ref, card auth code, etc.
  notes text,
  
  -- Audit
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by_user_id text -- matches staff.id type
);

-- Create indexes
CREATE INDEX idx_rental_deposit_transactions_rental_id ON public.rental_deposit_transactions(rental_id);
CREATE INDEX idx_rental_deposit_transactions_customer_id ON public.rental_deposit_transactions(customer_id);
CREATE INDEX idx_rental_deposit_transactions_direction ON public.rental_deposit_transactions(direction);
CREATE INDEX idx_rental_deposit_transactions_created_at ON public.rental_deposit_transactions(created_at DESC);

-- Enable RLS
ALTER TABLE public.rental_deposit_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Staff can view deposit transactions"
ON public.rental_deposit_transactions
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'accountant'::app_role) OR
  has_role(auth.uid(), 'employee'::app_role)
);

CREATE POLICY "Admins and accountants can manage deposit transactions"
ON public.rental_deposit_transactions
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'accountant'::app_role)
);

CREATE POLICY "Staff can insert deposit transactions"
ON public.rental_deposit_transactions
FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'accountant'::app_role) OR
  has_role(auth.uid(), 'employee'::app_role)
);

-- Function to automatically update rentals.deposit_taken/deposit_refunded
CREATE OR REPLACE FUNCTION public.update_rental_deposit_totals()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    -- Recalculate deposit_taken and deposit_refunded from transactions
    UPDATE public.rentals
    SET 
      deposit_taken = COALESCE((
        SELECT SUM(amount) FROM public.rental_deposit_transactions 
        WHERE rental_id = NEW.rental_id AND direction = 'in'
      ), 0),
      deposit_refunded = COALESCE((
        SELECT SUM(amount) FROM public.rental_deposit_transactions 
        WHERE rental_id = NEW.rental_id AND direction = 'out'
      ), 0)
    WHERE id = NEW.rental_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.rentals
    SET 
      deposit_taken = COALESCE((
        SELECT SUM(amount) FROM public.rental_deposit_transactions 
        WHERE rental_id = OLD.rental_id AND direction = 'in'
      ), 0),
      deposit_refunded = COALESCE((
        SELECT SUM(amount) FROM public.rental_deposit_transactions 
        WHERE rental_id = OLD.rental_id AND direction = 'out'
      ), 0)
    WHERE id = OLD.rental_id;
    RETURN OLD;
  END IF;
END;
$$;

-- Trigger to auto-update rental deposit totals
CREATE TRIGGER sync_rental_deposit_totals
AFTER INSERT OR UPDATE OR DELETE ON public.rental_deposit_transactions
FOR EACH ROW
EXECUTE FUNCTION public.update_rental_deposit_totals();

-- Comments
COMMENT ON TABLE public.rental_deposit_transactions IS 'Tracks all deposit movements: taken at checkout, refunded/used at checkin';
COMMENT ON COLUMN public.rental_deposit_transactions.direction IS 'in = deposit collected, out = deposit refunded or used against charges';
COMMENT ON COLUMN public.rental_deposit_transactions.method IS 'Payment method: cash, card_block, bank_transfer, cheque, online';