-- Enhance vehicles table with comprehensive tracking fields
ALTER TABLE public.vehicles 
ADD COLUMN IF NOT EXISTS chassis_number TEXT,
ADD COLUMN IF NOT EXISTS odometer INTEGER,
ADD COLUMN IF NOT EXISTS license_expiry_date DATE,
ADD COLUMN IF NOT EXISTS insurance_expiry_date DATE,
ADD COLUMN IF NOT EXISTS current_location TEXT DEFAULT 'Main Parking',
ADD COLUMN IF NOT EXISTS expected_return_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS latest_return_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS categories TEXT[], -- Array for multiple categories like 'Luxury', 'SUV'
ADD COLUMN IF NOT EXISTS reference_number TEXT; -- Like 'HO#252/245'

-- Create vehicle maintenance log table
CREATE TABLE IF NOT EXISTS public.vehicle_maintenance_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  log_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  status_change TEXT,
  note TEXT NOT NULL,
  created_by TEXT,
  odometer_reading INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on maintenance log
ALTER TABLE public.vehicle_maintenance_log ENABLE ROW LEVEL SECURITY;

-- RLS policies for maintenance log
CREATE POLICY "Staff can view maintenance logs"
ON public.vehicle_maintenance_log
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
);

CREATE POLICY "Staff can insert maintenance logs"
ON public.vehicle_maintenance_log
FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
);

CREATE POLICY "Admins and managers can manage maintenance logs"
ON public.vehicle_maintenance_log
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_vehicles_chassis_number ON public.vehicles(chassis_number);
CREATE INDEX IF NOT EXISTS idx_vehicles_license_expiry ON public.vehicles(license_expiry_date);
CREATE INDEX IF NOT EXISTS idx_vehicles_insurance_expiry ON public.vehicles(insurance_expiry_date);
CREATE INDEX IF NOT EXISTS idx_maintenance_log_vehicle ON public.vehicle_maintenance_log(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_log_date ON public.vehicle_maintenance_log(log_date);

-- Create view for vehicles with upcoming expirations
CREATE OR REPLACE VIEW public.vehicle_expiry_alerts AS
SELECT 
  v.id,
  v.plate_number,
  v.make,
  v.model,
  v.license_expiry_date,
  v.insurance_expiry_date,
  CASE 
    WHEN v.license_expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'License expiring soon'
    WHEN v.insurance_expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'Insurance expiring soon'
  END as alert_type,
  CASE 
    WHEN v.license_expiry_date <= CURRENT_DATE THEN 'expired'
    WHEN v.license_expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'critical'
    WHEN v.license_expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'warning'
    WHEN v.insurance_expiry_date <= CURRENT_DATE THEN 'expired'
    WHEN v.insurance_expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'critical'
    WHEN v.insurance_expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'warning'
  END as severity
FROM public.vehicles v
WHERE 
  v.is_active = true AND
  (v.license_expiry_date <= CURRENT_DATE + INTERVAL '30 days' OR
   v.insurance_expiry_date <= CURRENT_DATE + INTERVAL '30 days');

COMMENT ON TABLE public.vehicle_maintenance_log IS 'Tracks all maintenance activities and status changes for vehicles';
COMMENT ON VIEW public.vehicle_expiry_alerts IS 'Shows vehicles with upcoming or expired license/insurance';