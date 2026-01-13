-- Update pricing resolution function with branch-based cascade priority
CREATE OR REPLACE FUNCTION public.resolve_rental_pricing(
  p_vehicle_id uuid,
  p_branch_id uuid,
  p_customer_type text,
  p_rental_days integer,
  p_rental_date date DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  rule_id uuid,
  rule_name text,
  daily_rate numeric,
  weekly_rate numeric,
  monthly_rate numeric,
  free_km_per_day integer,
  extra_km_rate numeric,
  extra_hour_rate numeric,
  one_time_fee numeric
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_car_group text;
  v_day_of_week integer;
  v_is_weekend boolean;
BEGIN
  -- Get vehicle's car group (from categories array, first element)
  SELECT COALESCE(categories[1], 'standard') INTO v_car_group
  FROM vehicles WHERE id = p_vehicle_id;
  
  -- Check if rental date is weekend (Friday=5, Saturday=6, Sunday=0)
  v_day_of_week := EXTRACT(DOW FROM p_rental_date);
  v_is_weekend := v_day_of_week IN (0, 5, 6);

  RETURN QUERY
  SELECT 
    pr.id AS rule_id,
    pr.name AS rule_name,
    COALESCE(pr.base_daily_rate, 0) AS daily_rate,
    pr.base_weekly_rate AS weekly_rate,
    pr.base_monthly_rate AS monthly_rate,
    COALESCE(pr.free_km_per_day, 250) AS free_km_per_day,
    COALESCE(pr.extra_km_rate, 0.50) AS extra_km_rate,
    COALESCE(pr.extra_hour_rate, 0) AS extra_hour_rate,
    COALESCE(pr.one_time_fee, 0) AS one_time_fee
  FROM pricing_rules pr
  WHERE 
    pr.is_active = true
    -- Validity period
    AND (pr.valid_from IS NULL OR pr.valid_from <= p_rental_date)
    AND (pr.valid_to IS NULL OR pr.valid_to >= p_rental_date)
    -- Rental days range
    AND (pr.min_days IS NULL OR pr.min_days <= p_rental_days)
    AND (pr.max_days IS NULL OR pr.max_days >= p_rental_days)
    -- Customer type match (null matches all)
    AND (pr.customer_type IS NULL OR pr.customer_type = p_customer_type)
    -- Weekend/weekday filter
    AND (
      (pr.weekday_only = false AND pr.weekend_only = false)
      OR (pr.weekday_only = true AND NOT v_is_weekend)
      OR (pr.weekend_only = true AND v_is_weekend)
    )
  ORDER BY
    -- Priority 1: Exact vehicle + branch match
    CASE WHEN pr.vehicle_id = p_vehicle_id AND pr.branch_id = p_branch_id THEN 0
    -- Priority 2: Exact vehicle, any branch
         WHEN pr.vehicle_id = p_vehicle_id AND pr.branch_id IS NULL THEN 1
    -- Priority 3: Car group + branch match  
         WHEN pr.vehicle_id IS NULL AND pr.car_group = v_car_group AND pr.branch_id = p_branch_id THEN 2
    -- Priority 4: Car group only, any branch
         WHEN pr.vehicle_id IS NULL AND pr.car_group = v_car_group AND pr.branch_id IS NULL THEN 3
    -- Priority 5: Branch only (no vehicle/group)
         WHEN pr.vehicle_id IS NULL AND pr.car_group IS NULL AND pr.branch_id = p_branch_id THEN 4
    -- Priority 6: Global fallback (null vehicle, null group, null branch)
         WHEN pr.vehicle_id IS NULL AND pr.car_group IS NULL AND pr.branch_id IS NULL THEN 5
    -- Everything else
         ELSE 6 END,
    -- Then by explicit priority field (lower = higher priority)
    pr.priority ASC,
    -- Customer type specificity
    CASE WHEN pr.customer_type = p_customer_type THEN 0 ELSE 1 END
  LIMIT 1;
END;
$$;