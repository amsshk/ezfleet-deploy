-- Add summary charge columns to rentals
ALTER TABLE public.rentals 
ADD COLUMN IF NOT EXISTS summary_base_rent numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS summary_extra_km numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS summary_late_fee numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS summary_fuel_charge numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS summary_damage_charge numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS summary_other_charges numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS summary_total numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS km_driven integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS extra_km integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS days_actual integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS extra_days integer DEFAULT 0;

-- Create check-in function
CREATE OR REPLACE FUNCTION public.checkin_rental(
  p_rental_id uuid,
  p_return_branch_id uuid,
  p_odometer_in integer,
  p_fuel_level_in integer,
  p_has_damage_in boolean DEFAULT false,
  p_fuel_rate_per_percent numeric DEFAULT 5.0, -- AED per 1% fuel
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
  
  -- Calculated values
  v_days_planned integer;
  v_days_actual integer;
  v_extra_days integer;
  v_km_driven integer;
  v_included_km integer;
  v_extra_km integer;
  v_fuel_diff integer;
  
  -- Charges
  v_base_rent numeric;
  v_extra_km_charge numeric;
  v_late_fee numeric;
  v_fuel_charge numeric;
  v_total_charges numeric;
BEGIN
  -- 1) Get rental and validate status
  SELECT * INTO v_rental FROM rentals WHERE id = p_rental_id FOR UPDATE;
  
  IF v_rental IS NULL THEN
    RAISE EXCEPTION 'Rental not found';
  END IF;
  
  IF v_rental.status NOT IN ('checked_out', 'overdue') THEN
    RAISE EXCEPTION 'Rental must be checked_out or overdue to check in. Current: %', v_rental.status;
  END IF;

  -- 2) Get vehicle
  SELECT * INTO v_vehicle FROM vehicles WHERE id = v_rental.vehicle_id FOR UPDATE;
  
  IF v_vehicle IS NULL THEN
    RAISE EXCEPTION 'Vehicle not found';
  END IF;

  -- 3) Validate fuel level
  IF p_fuel_level_in < 0 OR p_fuel_level_in > 100 THEN
    RAISE EXCEPTION 'Fuel level must be between 0 and 100';
  END IF;

  -- 4) Calculate days
  v_days_planned := GREATEST(1, CEIL(
    EXTRACT(EPOCH FROM (v_rental.return_datetime_planned::timestamp - v_rental.pickup_datetime_planned::timestamp)) / 86400
  ));
  
  v_days_actual := GREATEST(1, CEIL(
    EXTRACT(EPOCH FROM (now() - COALESCE(v_rental.pickup_datetime_actual, v_rental.pickup_datetime_planned)::timestamp)) / 86400
  ));
  
  v_extra_days := GREATEST(0, v_days_actual - v_days_planned);

  -- 5) Calculate kilometers
  v_km_driven := GREATEST(0, p_odometer_in - COALESCE(v_rental.odometer_out, 0));
  v_included_km := COALESCE(v_rental.free_km_per_day, 250) * v_days_actual;
  v_extra_km := GREATEST(0, v_km_driven - v_included_km);

  -- 6) Calculate fuel difference (positive = customer used fuel)
  v_fuel_diff := GREATEST(0, COALESCE(v_rental.fuel_level_out, 100) - p_fuel_level_in);

  -- 7) Calculate charges
  v_base_rent := COALESCE(v_rental.daily_rate, 0) * v_days_actual;
  v_extra_km_charge := v_extra_km * COALESCE(v_rental.extra_km_rate, 0.50);
  v_late_fee := v_extra_days * COALESCE(v_rental.daily_rate, 0);
  v_fuel_charge := CASE WHEN v_fuel_diff > 0 THEN v_fuel_diff * p_fuel_rate_per_percent ELSE 0 END;
  v_total_charges := v_base_rent + v_extra_km_charge + v_late_fee + v_fuel_charge;

  -- 8) Update rental with check-in data and charges
  UPDATE rentals SET
    return_branch_id = p_return_branch_id,
    return_datetime_actual = now(),
    odometer_in = p_odometer_in,
    fuel_level_in = p_fuel_level_in,
    has_damage_in = p_has_damage_in,
    status = 'checked_in',
    -- Usage stats
    km_driven = v_km_driven,
    extra_km = v_extra_km,
    days_actual = v_days_actual,
    extra_days = v_extra_days,
    -- Charges summary
    summary_base_rent = v_base_rent,
    summary_extra_km = v_extra_km_charge,
    summary_late_fee = v_late_fee,
    summary_fuel_charge = v_fuel_charge,
    summary_total = v_total_charges,
    -- Update total_amount if it increased
    total_amount = GREATEST(COALESCE(total_amount, 0), v_total_charges)
  WHERE id = p_rental_id;

  -- 9) Update vehicle: set new branch and mark available
  UPDATE vehicles SET
    branch_id = COALESCE(p_return_branch_id, branch_id),
    status = 'available',
    odometer = p_odometer_in,
    latest_return_date = now(),
    expected_return_date = NULL,
    updated_at = now()
  WHERE id = v_rental.vehicle_id;

  -- 10) Return success with calculated values
  SELECT jsonb_build_object(
    'success', true,
    'rental_id', p_rental_id,
    'rental_number', v_rental.rental_number,
    'status', 'checked_in',
    'usage', jsonb_build_object(
      'days_planned', v_days_planned,
      'days_actual', v_days_actual,
      'extra_days', v_extra_days,
      'km_driven', v_km_driven,
      'included_km', v_included_km,
      'extra_km', v_extra_km,
      'fuel_out', v_rental.fuel_level_out,
      'fuel_in', p_fuel_level_in,
      'fuel_diff', v_fuel_diff
    ),
    'charges', jsonb_build_object(
      'base_rent', v_base_rent,
      'extra_km_charge', v_extra_km_charge,
      'late_fee', v_late_fee,
      'fuel_charge', v_fuel_charge,
      'total', v_total_charges
    ),
    'vehicle_moved_to_branch', p_return_branch_id
  ) INTO v_result;

  RETURN v_result;
END;
$$;