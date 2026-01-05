-- Make vehicle_id nullable in vehicle_maintenance_log to allow imports without resolved UUIDs
ALTER TABLE public.vehicle_maintenance_log ALTER COLUMN vehicle_id DROP NOT NULL;