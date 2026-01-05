-- Update record_rental_payment to support all payment types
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

  -- Validate type - expanded list
  IF p_type NOT IN ('rent', 'extra_km', 'fuel', 'damage', 'fine', 'deposit', 'other') THEN
    RAISE EXCEPTION 'Invalid payment type. Must be: rent, extra_km, fuel, damage, fine, deposit, other';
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