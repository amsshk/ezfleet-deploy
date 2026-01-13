-- Create rental_damages table for damage tracking
CREATE TABLE public.rental_damages (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  rental_id uuid REFERENCES public.rentals(id) ON DELETE CASCADE,
  vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE SET NULL,
  reported_at timestamptz NOT NULL DEFAULT now(),
  reported_by_user_id text, -- matches staff.id type
  
  -- Damage details
  type text NOT NULL, -- scratch, dent, glass, interior, tyre, mechanical, other
  location text NOT NULL, -- front left door, rear bumper, windshield, etc.
  severity text NOT NULL DEFAULT 'minor', -- minor, medium, major
  description text,
  
  -- Cost tracking
  estimated_cost numeric DEFAULT 0,
  final_cost numeric,
  charged_to_customer numeric DEFAULT 0,
  
  -- Status
  is_paid boolean DEFAULT false,
  resolved_at timestamptz,
  
  -- Flag for existing damage vs new damage
  carried_forward boolean DEFAULT false, -- true = existed before rental, false = new damage
  
  -- Timestamps
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for common queries
CREATE INDEX idx_rental_damages_rental_id ON public.rental_damages(rental_id);
CREATE INDEX idx_rental_damages_vehicle_id ON public.rental_damages(vehicle_id);
CREATE INDEX idx_rental_damages_type ON public.rental_damages(type);
CREATE INDEX idx_rental_damages_severity ON public.rental_damages(severity);
CREATE INDEX idx_rental_damages_is_paid ON public.rental_damages(is_paid) WHERE is_paid = false;

-- Enable RLS
ALTER TABLE public.rental_damages ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Staff can view rental damages"
ON public.rental_damages
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
);

CREATE POLICY "Staff can manage rental damages"
ON public.rental_damages
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role)
);

CREATE POLICY "Employees can insert rental damages"
ON public.rental_damages
FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
);

-- Add trigger for updated_at
CREATE TRIGGER update_rental_damages_updated_at
BEFORE UPDATE ON public.rental_damages
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add comments
COMMENT ON TABLE public.rental_damages IS 'Tracks vehicle damage reported during rentals';
COMMENT ON COLUMN public.rental_damages.carried_forward IS 'True if damage existed before this rental (check-out), false if new damage (check-in)';
COMMENT ON COLUMN public.rental_damages.type IS 'Damage type: scratch, dent, glass, interior, tyre, mechanical, other';
COMMENT ON COLUMN public.rental_damages.severity IS 'Damage severity: minor, medium, major';
COMMENT ON COLUMN public.rental_damages.location IS 'Physical location on vehicle: front left door, rear bumper, windshield, etc.';