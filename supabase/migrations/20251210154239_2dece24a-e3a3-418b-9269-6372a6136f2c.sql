-- Enhance pricing_rules table to be the single source of truth for rental pricing

-- Add new columns for comprehensive pricing engine
ALTER TABLE public.pricing_rules
ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS car_group text, -- small, medium, suv, luxury, sports, van, etc.
ADD COLUMN IF NOT EXISTS customer_type text, -- normal, corporate, vip, aggregator

ADD COLUMN IF NOT EXISTS valid_from date,
ADD COLUMN IF NOT EXISTS valid_to date,

ADD COLUMN IF NOT EXISTS weekday_only boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS weekend_only boolean DEFAULT false,

ADD COLUMN IF NOT EXISTS base_daily_rate numeric,
ADD COLUMN IF NOT EXISTS base_weekly_rate numeric,
ADD COLUMN IF NOT EXISTS base_monthly_rate numeric,

ADD COLUMN IF NOT EXISTS free_km_per_day integer DEFAULT 250,
ADD COLUMN IF NOT EXISTS extra_km_rate numeric DEFAULT 0.50,
ADD COLUMN IF NOT EXISTS extra_hour_rate numeric DEFAULT 0,

ADD COLUMN IF NOT EXISTS one_time_fee numeric DEFAULT 0, -- airport fee, delivery fee, etc.
ADD COLUMN IF NOT EXISTS name text, -- "Standard", "Summer Promo", "Corporate Rate"
ADD COLUMN IF NOT EXISTS priority integer DEFAULT 100; -- lower = more specific/stronger

-- Create indexes for efficient rule resolution
CREATE INDEX IF NOT EXISTS idx_pricing_rules_branch_id ON public.pricing_rules(branch_id);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_vehicle_id ON public.pricing_rules(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_car_group ON public.pricing_rules(car_group);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_customer_type ON public.pricing_rules(customer_type);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_validity ON public.pricing_rules(valid_from, valid_to);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_priority ON public.pricing_rules(priority);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_is_active ON public.pricing_rules(is_active) WHERE is_active = true;

-- Function to resolve pricing for a rental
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
    -- Branch match (specific or null for all)
    AND (pr.branch_id IS NULL OR pr.branch_id = p_branch_id)
    -- Vehicle/car group match (vehicle_id > car_group > null)
    AND (
      pr.vehicle_id = p_vehicle_id
      OR (pr.vehicle_id IS NULL AND (pr.car_group = v_car_group OR pr.car_group IS NULL))
    )
    -- Customer type match
    AND (pr.customer_type IS NULL OR pr.customer_type = p_customer_type)
    -- Weekend/weekday filter
    AND (
      (pr.weekday_only = false AND pr.weekend_only = false)
      OR (pr.weekday_only = true AND NOT v_is_weekend)
      OR (pr.weekend_only = true AND v_is_weekend)
    )
  ORDER BY
    -- Most specific first: vehicle_id match > car_group match > null
    CASE WHEN pr.vehicle_id = p_vehicle_id THEN 0 
         WHEN pr.vehicle_id IS NULL AND pr.car_group = v_car_group THEN 1 
         ELSE 2 END,
    -- Branch match > null
    CASE WHEN pr.branch_id = p_branch_id THEN 0 ELSE 1 END,
    -- Customer type match > null
    CASE WHEN pr.customer_type = p_customer_type THEN 0 ELSE 1 END,
    -- Lower priority number = stronger rule
    pr.priority ASC
  LIMIT 1;
END;
$$;

-- Comments
COMMENT ON TABLE public.pricing_rules IS 'Single source of truth for rental pricing. Rules are resolved by specificity and priority.';
COMMENT ON COLUMN public.pricing_rules.priority IS 'Lower number = higher priority. Used when multiple rules match.';
COMMENT ON COLUMN public.pricing_rules.car_group IS 'Vehicle category: small, medium, suv, luxury, sports, van, etc.';
COMMENT ON COLUMN public.pricing_rules.customer_type IS 'Customer category: normal, corporate, vip, aggregator';
COMMENT ON COLUMN public.pricing_rules.one_time_fee IS 'One-time fees like airport pickup, delivery, etc.';
COMMENT ON FUNCTION public.resolve_rental_pricing IS 'Resolves the best matching pricing rule for a rental based on vehicle, branch, customer type, and rental duration.';