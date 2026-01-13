-- Update close_rental to use summary fields with correct outstanding formula
CREATE OR REPLACE FUNCTION public.close_rental(
  p_rental_id uuid, 
  p_admin_override boolean DEFAULT false, 
  p_user_id uuid DEFAULT auth.uid()
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_rental record;
  v_total_charges numeric;
  v_total_paid numeric;
  v_deposit_balance numeric;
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

  -- Calculate total charges from summary fields
  v_total_charges := COALESCE(v_rental.summary_base_rent, 0) 
                   + COALESCE(v_rental.summary_late_fee, 0)
                   + COALESCE(v_rental.summary_extra_km, 0)
                   + COALESCE(v_rental.summary_fuel_charge, 0)
                   + COALESCE(v_rental.summary_damage_charge, 0)
                   + COALESCE(v_rental.summary_fines, 0)
                   + COALESCE(v_rental.summary_other_charges, 0)
                   + COALESCE(v_rental.summary_vat, 0);

  -- Fallback to total_amount if no summary fields populated
  IF v_total_charges = 0 THEN
    v_total_charges := COALESCE(v_rental.total_amount, 0);
  END IF;

  -- Sum all payments (excluding refunds)
  SELECT COALESCE(SUM(amount), 0) INTO v_total_paid
  FROM rental_payments
  WHERE rental_id = p_rental_id AND (is_refund IS NULL OR is_refund = false);

  -- Calculate deposit balance
  v_deposit_balance := COALESCE(v_rental.deposit_taken, 0) - COALESCE(v_rental.deposit_refunded, 0);

  -- Calculate outstanding using the formula: total_charges - total_paid - deposit_balance
  v_outstanding := v_total_charges - v_total_paid - v_deposit_balance;

  -- Check if can close
  IF v_outstanding > 0 AND NOT p_admin_override THEN
    RAISE EXCEPTION 'Cannot close rental with outstanding balance of AED %. Use admin override or collect payment first.', v_outstanding;
  END IF;

  -- Update summary_total before closing
  UPDATE rentals SET
    summary_total = v_total_charges,
    status = 'closed'
  WHERE id = p_rental_id;

  RETURN jsonb_build_object(
    'success', true,
    'rental_id', p_rental_id,
    'rental_number', v_rental.rental_number,
    'status', 'closed',
    'total_charges', v_total_charges,
    'total_paid', v_total_paid,
    'deposit_balance', v_deposit_balance,
    'outstanding', v_outstanding,
    'admin_override', p_admin_override
  );
END;
$function$;