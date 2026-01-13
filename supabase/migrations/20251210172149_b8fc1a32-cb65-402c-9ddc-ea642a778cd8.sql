-- Update state machine to allow quote → checked_out (auto-reserve internally)
CREATE OR REPLACE FUNCTION public.validate_rental_status_transition(
  p_old_status text,
  p_new_status text,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_admin boolean;
  v_is_manager boolean;
  v_is_employee boolean;
  v_is_accountant boolean;
  v_is_valid_transition boolean := false;
BEGIN
  -- Get user roles
  v_is_admin := has_role(p_user_id, 'admin');
  v_is_manager := has_role(p_user_id, 'manager');
  v_is_employee := has_role(p_user_id, 'employee');
  v_is_accountant := has_role(p_user_id, 'accountant');

  -- Check if transition is valid based on state machine
  v_is_valid_transition := CASE
    -- draft can go to quote or cancelled
    WHEN p_old_status = 'draft' AND p_new_status IN ('quote', 'cancelled') THEN true
    -- quote can go to reserved, checked_out (auto-reserve), or cancelled
    WHEN p_old_status = 'quote' AND p_new_status IN ('reserved', 'checked_out', 'cancelled') THEN true
    -- reserved can go to checked_out or cancelled
    WHEN p_old_status = 'reserved' AND p_new_status IN ('checked_out', 'cancelled') THEN true
    -- checked_out can go to overdue or checked_in
    WHEN p_old_status = 'checked_out' AND p_new_status IN ('overdue', 'checked_in') THEN true
    -- overdue can go to checked_in
    WHEN p_old_status = 'overdue' AND p_new_status = 'checked_in' THEN true
    -- checked_in can go to closed
    WHEN p_old_status = 'checked_in' AND p_new_status = 'closed' THEN true
    ELSE false
  END;

  -- Admin can do any transition including cancel from any state
  IF v_is_admin THEN
    IF p_new_status = 'cancelled' THEN
      RETURN true;
    END IF;
    RETURN v_is_valid_transition;
  END IF;

  -- Manager can do all transitions except re-opening closed
  IF v_is_manager THEN
    IF p_old_status = 'closed' THEN
      RETURN false;
    END IF;
    IF p_new_status = 'cancelled' THEN
      RETURN true;
    END IF;
    RETURN v_is_valid_transition;
  END IF;

  -- Accountant can only close
  IF v_is_accountant THEN
    IF p_old_status = 'checked_in' AND p_new_status = 'closed' THEN
      RETURN true;
    END IF;
    RETURN false;
  END IF;

  -- Employee: forward movement only, no cancel after checked_out
  IF v_is_employee THEN
    IF p_new_status = 'cancelled' AND p_old_status IN ('checked_out', 'overdue', 'checked_in') THEN
      RETURN false;
    END IF;
    RETURN v_is_valid_transition;
  END IF;

  RETURN false;
END;
$$;

-- Create checkout_rental function
CREATE OR REPLACE FUNCTION public.checkout_rental(
  p_rental_id uuid,
  p_odometer_out integer,
  p_fuel_level_out integer,
  p_has_damage_out boolean DEFAULT false,
  p_deposit_amount numeric DEFAULT 0,
  p_deposit_method text DEFAULT 'cash',
  p_deposit_reference text DEFAULT NULL,
  p_user_id uuid DEFAULT auth.uid()
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rental record;
  v_vehicle record;
  v_result jsonb;
BEGIN
  -- 1) Get rental and validate status
  SELECT * INTO v_rental FROM rentals WHERE id = p_rental_id FOR UPDATE;
  
  IF v_rental IS NULL THEN
    RAISE EXCEPTION 'Rental not found';
  END IF;
  
  IF v_rental.status NOT IN ('reserved', 'quote') THEN
    RAISE EXCEPTION 'Rental must be in reserved or quote status to checkout. Current: %', v_rental.status;
  END IF;

  -- 2) Get vehicle and validate branch
  SELECT * INTO v_vehicle FROM vehicles WHERE id = v_rental.vehicle_id FOR UPDATE;
  
  IF v_vehicle IS NULL THEN
    RAISE EXCEPTION 'Vehicle not found';
  END IF;
  
  IF v_vehicle.status NOT IN ('available', 'reserved') THEN
    RAISE EXCEPTION 'Vehicle is not available for checkout. Status: %', v_vehicle.status;
  END IF;
  
  -- Validate vehicle is at pickup branch
  IF v_rental.pickup_branch_id IS NOT NULL AND v_vehicle.branch_id IS DISTINCT FROM v_rental.pickup_branch_id THEN
    RAISE EXCEPTION 'Vehicle is not at the pickup branch';
  END IF;

  -- 3) Validate fuel level
  IF p_fuel_level_out < 0 OR p_fuel_level_out > 100 THEN
    RAISE EXCEPTION 'Fuel level must be between 0 and 100';
  END IF;

  -- 4) Update rental with checkout data
  UPDATE rentals SET
    odometer_out = p_odometer_out,
    fuel_level_out = p_fuel_level_out,
    pickup_datetime_actual = now(),
    has_damage_out = p_has_damage_out,
    status = 'checked_out'
  WHERE id = p_rental_id;

  -- 5) Update vehicle status to rented
  UPDATE vehicles SET
    status = 'rented',
    odometer = p_odometer_out,
    updated_at = now()
  WHERE id = v_rental.vehicle_id;

  -- 6) Record deposit transaction if provided
  IF p_deposit_amount > 0 THEN
    INSERT INTO rental_deposit_transactions (
      rental_id,
      customer_id,
      amount,
      method,
      direction,
      reference,
      created_by_user_id
    ) VALUES (
      p_rental_id,
      v_rental.customer_id,
      p_deposit_amount,
      p_deposit_method,
      'in',
      p_deposit_reference,
      p_user_id::text
    );
  END IF;

  -- 7) Return success with updated data
  SELECT jsonb_build_object(
    'success', true,
    'rental_id', p_rental_id,
    'rental_number', v_rental.rental_number,
    'status', 'checked_out',
    'vehicle_id', v_rental.vehicle_id,
    'pickup_datetime_actual', now(),
    'odometer_out', p_odometer_out,
    'fuel_level_out', p_fuel_level_out,
    'deposit_taken', p_deposit_amount
  ) INTO v_result;

  RETURN v_result;
END;
$$;