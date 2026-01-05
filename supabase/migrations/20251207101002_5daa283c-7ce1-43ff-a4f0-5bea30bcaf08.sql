-- Add category column to vehicle_maintenance_log for proper categorization
ALTER TABLE public.vehicle_maintenance_log 
ADD COLUMN category text;

-- Add comment for documentation
COMMENT ON COLUMN public.vehicle_maintenance_log.category IS 'Maintenance category: fuel, oil_change, battery, tyres, brakes, mechanical, electrical, glass, transmission, wheels, other';