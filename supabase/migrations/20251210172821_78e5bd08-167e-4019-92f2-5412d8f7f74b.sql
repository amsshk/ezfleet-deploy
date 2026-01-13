-- Add stage column and update rental_damages for proper checkout/checkin workflow
ALTER TABLE public.rental_damages 
ADD COLUMN IF NOT EXISTS stage text DEFAULT 'checkin' CHECK (stage IN ('checkout', 'checkin')),
ADD COLUMN IF NOT EXISTS is_settled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS settled_at timestamp with time zone;

-- Add comment for clarity
COMMENT ON COLUMN public.rental_damages.stage IS 'checkout = existing damage at pickup, checkin = new damage at return';
COMMENT ON COLUMN public.rental_damages.carried_forward IS 'true if damage existed before this rental (pre-existing)';

-- Create function to record damage at checkout or checkin
CREATE OR REPLACE FUNCTION public.record_rental_damage(
  p_rental_id uuid,
  p_vehicle_id uuid,
  p_stage text,
  p_type text,
  p_location text,
  p_severity text DEFAULT 'minor',
  p_description text DEFAULT NULL,
  p_estimated_cost numeric DEFAULT 0,
  p_carried_forward boolean DEFAULT false,
  p_user_id uuid DEFAULT auth.uid()
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_damage_id uuid;
BEGIN
  -- Validate stage
  IF p_stage NOT IN ('checkout', 'checkin') THEN
    RAISE EXCEPTION 'Stage must be checkout or checkin';
  END IF;

  -- Validate severity
  IF p_severity NOT IN ('minor', 'medium', 'major') THEN
    RAISE EXCEPTION 'Severity must be minor, medium, or major';
  END IF;

  -- Insert damage record
  INSERT INTO rental_damages (
    rental_id,
    vehicle_id,
    stage,
    type,
    location,
    severity,
    description,
    estimated_cost,
    carried_forward,
    reported_by_user_id,
    reported_at
  ) VALUES (
    p_rental_id,
    p_vehicle_id,
    p_stage,
    p_type,
    p_location,
    p_severity,
    p_description,
    COALESCE(p_estimated_cost, 0),
    COALESCE(p_carried_forward, p_stage = 'checkout'), -- Auto-set carried_forward for checkout
    p_user_id::text,
    now()
  )
  RETURNING id INTO v_damage_id;

  -- Update rental has_damage flags
  IF p_stage = 'checkout' THEN
    UPDATE rentals SET has_damage_out = true WHERE id = p_rental_id;
  ELSE
    UPDATE rentals SET has_damage_in = true WHERE id = p_rental_id;
  END IF;

  RETURN v_damage_id;
END;
$$;

-- Create function to settle damage (finalize cost and mark paid)
CREATE OR REPLACE FUNCTION public.settle_rental_damage(
  p_damage_id uuid,
  p_final_cost numeric,
  p_charged_to_customer numeric,
  p_user_id uuid DEFAULT auth.uid()
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_damage record;
  v_rental_id uuid;
BEGIN
  -- Get damage record
  SELECT * INTO v_damage FROM rental_damages WHERE id = p_damage_id FOR UPDATE;
  
  IF v_damage IS NULL THEN
    RAISE EXCEPTION 'Damage record not found';
  END IF;

  IF v_damage.is_settled THEN
    RAISE EXCEPTION 'Damage already settled';
  END IF;

  -- Update damage with settlement
  UPDATE rental_damages SET
    final_cost = p_final_cost,
    charged_to_customer = p_charged_to_customer,
    is_settled = true,
    settled_at = now(),
    resolved_at = now(),
    is_paid = (p_charged_to_customer > 0)
  WHERE id = p_damage_id;

  -- Update rental summary_damage_charge
  UPDATE rentals SET
    summary_damage_charge = COALESCE(summary_damage_charge, 0) + p_charged_to_customer
  WHERE id = v_damage.rental_id;

  RETURN jsonb_build_object(
    'success', true,
    'damage_id', p_damage_id,
    'final_cost', p_final_cost,
    'charged_to_customer', p_charged_to_customer
  );
END;
$$;

-- Create function to get damages for a rental
CREATE OR REPLACE FUNCTION public.get_rental_damages(p_rental_id uuid)
RETURNS TABLE (
  id uuid,
  stage text,
  type text,
  location text,
  severity text,
  description text,
  estimated_cost numeric,
  final_cost numeric,
  charged_to_customer numeric,
  is_settled boolean,
  carried_forward boolean,
  reported_at timestamptz,
  photos jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rd.id,
    rd.stage,
    rd.type,
    rd.location,
    rd.severity,
    rd.description,
    rd.estimated_cost,
    rd.final_cost,
    rd.charged_to_customer,
    rd.is_settled,
    rd.carried_forward,
    rd.reported_at,
    COALESCE(
      (SELECT jsonb_agg(jsonb_build_object(
        'id', m.id,
        'file_name', m.file_name,
        'file_path', m.file_path,
        'mime_type', m.mime_type
      ))
      FROM media m 
      WHERE m.entity_type = 'rental_damage' AND m.entity_id = rd.id::text),
      '[]'::jsonb
    ) as photos
  FROM rental_damages rd
  WHERE rd.rental_id = p_rental_id
  ORDER BY rd.reported_at DESC;
END;
$$;