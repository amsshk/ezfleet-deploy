-- Add type column to rental_payments for categorizing payment purpose
ALTER TABLE public.rental_payments 
ADD COLUMN IF NOT EXISTS type text DEFAULT 'rent' CHECK (type IN ('rent', 'fine', 'damage', 'deposit', 'other'));

-- Create function to calculate rental financial summary
CREATE OR REPLACE FUNCTION public.get_rental_financial_summary(p_rental_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rental record;
  v_total_charges numeric;
  v_total_paid numeric;
  v_deposit_taken numeric;
  v_deposit_refunded numeric;
  v_deposit_balance numeric;
  v_outstanding numeric;
BEGIN
  -- Get rental with summary fields
  SELECT * INTO v_rental FROM rentals WHERE id = p_rental_id;
  
  IF v_rental IS NULL THEN
    RAISE EXCEPTION 'Rental not found';
  END IF;

  -- Calculate total charges from summary fields
  v_total_charges := COALESCE(v_rental.summary_base_rent, 0) 
                   + COALESCE(v_rental.summary_extra_km, 0)
                   + COALESCE(v_rental.summary_late_fee, 0)
                   + COALESCE(v_rental.summary_fuel_charge, 0)
                   + COALESCE(v_rental.summary_damage_charge, 0)
                   + COALESCE(v_rental.summary_other_charges, 0);

  -- If no summary yet, use total_amount
  IF v_total_charges = 0 THEN
    v_total_charges := COALESCE(v_rental.total_amount, 0);
  END IF;

  -- Sum all payments
  SELECT COALESCE(SUM(amount), 0) INTO v_total_paid
  FROM rental_payments
  WHERE rental_id = p_rental_id AND (is_refund IS NULL OR is_refund = false);

  -- Get deposit balances
  v_deposit_taken := COALESCE(v_rental.deposit_taken, 0);
  v_deposit_refunded := COALESCE(v_rental.deposit_refunded, 0);
  v_deposit_balance := v_deposit_taken - v_deposit_refunded;

  -- Calculate outstanding
  v_outstanding := v_total_charges - v_total_paid - v_deposit_balance;

  RETURN jsonb_build_object(
    'rental_id', p_rental_id,
    'rental_number', v_rental.rental_number,
    'status', v_rental.status,
    'charges', jsonb_build_object(
      'base_rent', COALESCE(v_rental.summary_base_rent, 0),
      'extra_km', COALESCE(v_rental.summary_extra_km, 0),
      'late_fee', COALESCE(v_rental.summary_late_fee, 0),
      'fuel_charge', COALESCE(v_rental.summary_fuel_charge, 0),
      'damage_charge', COALESCE(v_rental.summary_damage_charge, 0),
      'other_charges', COALESCE(v_rental.summary_other_charges, 0),
      'total', v_total_charges
    ),
    'payments', jsonb_build_object(
      'total_paid', v_total_paid,
      'paid_amount', COALESCE(v_rental.paid_amount, 0)
    ),
    'deposit', jsonb_build_object(
      'expected', COALESCE(v_rental.deposit_amount, 0),
      'taken', v_deposit_taken,
      'refunded', v_deposit_refunded,
      'balance', v_deposit_balance
    ),
    'outstanding', v_outstanding,
    'can_close', v_outstanding <= 0
  );
END;
$$;

-- Create function to record a rental payment
CREATE OR REPLACE FUNCTION public.record_rental_payment(
  p_rental_id uuid,
  p_amount numeric,
  p_method text DEFAULT 'cash',
  p_type text DEFAULT 'rent',
  p_reference text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_user_id uuid DEFAULT auth.uid()
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rental record;
  v_payment_id uuid;
  v_new_paid_amount numeric;
BEGIN
  -- Get rental
  SELECT * INTO v_rental FROM rentals WHERE id = p_rental_id FOR UPDATE;
  
  IF v_rental IS NULL THEN
    RAISE EXCEPTION 'Rental not found';
  END IF;

  -- Validate type
  IF p_type NOT IN ('rent', 'fine', 'damage', 'deposit', 'other') THEN
    RAISE EXCEPTION 'Invalid payment type. Must be: rent, fine, damage, deposit, other';
  END IF;

  -- Insert payment
  INSERT INTO rental_payments (
    rental_id,
    customer_id,
    amount,
    payment_method,
    type,
    transaction_number,
    notes,
    created_by
  ) VALUES (
    p_rental_id,
    v_rental.customer_id,
    p_amount,
    p_method,
    p_type,
    p_reference,
    p_notes,
    p_user_id::text
  )
  RETURNING id INTO v_payment_id;

  -- Update rental paid_amount
  v_new_paid_amount := COALESCE(v_rental.paid_amount, 0) + p_amount;
  
  UPDATE rentals SET
    paid_amount = v_new_paid_amount
  WHERE id = p_rental_id;

  RETURN jsonb_build_object(
    'success', true,
    'payment_id', v_payment_id,
    'amount', p_amount,
    'method', p_method,
    'type', p_type,
    'new_paid_amount', v_new_paid_amount
  );
END;
$$;

-- Update close_rental function to validate payment status
CREATE OR REPLACE FUNCTION public.close_rental(
  p_rental_id uuid,
  p_admin_override boolean DEFAULT false,
  p_user_id uuid DEFAULT auth.uid()
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rental record;
  v_summary jsonb;
  v_outstanding numeric;
  v_is_admin boolean;
  v_is_accountant boolean;
BEGIN
  -- Check user roles
  v_is_admin := has_role(p_user_id, 'admin');
  v_is_accountant := has_role(p_user_id, 'accountant');

  IF NOT v_is_admin AND NOT v_is_accountant THEN
    RAISE EXCEPTION 'Only admin or accountant can close rentals';
  END IF;

  -- Get rental
  SELECT * INTO v_rental FROM rentals WHERE id = p_rental_id FOR UPDATE;
  
  IF v_rental IS NULL THEN
    RAISE EXCEPTION 'Rental not found';
  END IF;

  IF v_rental.status != 'checked_in' THEN
    RAISE EXCEPTION 'Rental must be checked_in to close. Current: %', v_rental.status;
  END IF;

  -- Get financial summary
  v_summary := get_rental_financial_summary(p_rental_id);
  v_outstanding := (v_summary->>'outstanding')::numeric;

  -- Check if can close
  IF v_outstanding > 0 AND NOT p_admin_override THEN
    RAISE EXCEPTION 'Cannot close rental with outstanding balance of %. Use admin override or collect payment first.', v_outstanding;
  END IF;

  -- Close the rental
  UPDATE rentals SET
    status = 'closed'
  WHERE id = p_rental_id;

  RETURN jsonb_build_object(
    'success', true,
    'rental_id', p_rental_id,
    'rental_number', v_rental.rental_number,
    'status', 'closed',
    'financial_summary', v_summary,
    'admin_override', p_admin_override
  );
END;
$$;