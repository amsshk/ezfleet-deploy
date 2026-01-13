-- Create staging table for vehicle maintenance log imports
CREATE TABLE IF NOT EXISTS csv_staging.vehicle_maintenance_log_staging (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id text,
  odometer_reading integer,
  note text,
  status_change text,
  log_date timestamp with time zone DEFAULT now(),
  created_by text,
  created_at timestamp with time zone DEFAULT now()
);

-- Grant access to the staging table
GRANT ALL ON csv_staging.vehicle_maintenance_log_staging TO service_role;