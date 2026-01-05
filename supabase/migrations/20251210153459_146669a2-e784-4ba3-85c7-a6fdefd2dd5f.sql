-- Add missing columns to rentals table for comprehensive rental management

-- Branch references
ALTER TABLE public.rentals 
ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.branches(id),
ADD COLUMN IF NOT EXISTS pickup_branch_id uuid REFERENCES public.branches(id),
ADD COLUMN IF NOT EXISTS return_branch_id uuid REFERENCES public.branches(id);

-- Staff reference (using text to match staff.id type)
ALTER TABLE public.rentals 
ADD COLUMN IF NOT EXISTS created_by_user_id text;

-- Rename existing date columns and add new ones
ALTER TABLE public.rentals 
RENAME COLUMN pickup_date TO pickup_datetime_planned;

ALTER TABLE public.rentals 
RENAME COLUMN expected_return TO return_datetime_planned;

ALTER TABLE public.rentals 
RENAME COLUMN return_date TO return_datetime_actual;

ALTER TABLE public.rentals 
ADD COLUMN IF NOT EXISTS pickup_datetime_actual timestamptz;

-- Pricing columns
ALTER TABLE public.rentals 
ADD COLUMN IF NOT EXISTS weekly_rate numeric,
ADD COLUMN IF NOT EXISTS monthly_rate numeric,
ADD COLUMN IF NOT EXISTS extra_km_rate numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS extra_hour_rate numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS free_km_per_day integer DEFAULT 250,
ADD COLUMN IF NOT EXISTS currency text DEFAULT 'AED';

-- Deposit tracking (rename deposit to deposit_amount)
ALTER TABLE public.rentals 
RENAME COLUMN deposit TO deposit_amount;

ALTER TABLE public.rentals 
ADD COLUMN IF NOT EXISTS deposit_taken numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS deposit_refunded numeric DEFAULT 0;

-- Odometer tracking
ALTER TABLE public.rentals 
ADD COLUMN IF NOT EXISTS odometer_out integer,
ADD COLUMN IF NOT EXISTS odometer_in integer;

-- Fuel level tracking (0-100%)
ALTER TABLE public.rentals 
ADD COLUMN IF NOT EXISTS fuel_level_out integer,
ADD COLUMN IF NOT EXISTS fuel_level_in integer;

-- Damage tracking
ALTER TABLE public.rentals 
ADD COLUMN IF NOT EXISTS has_damage_out boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS has_damage_in boolean DEFAULT false;

-- Notes (rename notes to notes_internal, add notes_customer)
ALTER TABLE public.rentals 
RENAME COLUMN notes TO notes_internal;

ALTER TABLE public.rentals 
ADD COLUMN IF NOT EXISTS notes_customer text;

-- Add check constraints for fuel levels
ALTER TABLE public.rentals 
ADD CONSTRAINT fuel_level_out_range CHECK (fuel_level_out IS NULL OR (fuel_level_out >= 0 AND fuel_level_out <= 100)),
ADD CONSTRAINT fuel_level_in_range CHECK (fuel_level_in IS NULL OR (fuel_level_in >= 0 AND fuel_level_in <= 100));

-- Add comments for documentation
COMMENT ON COLUMN public.rentals.pickup_datetime_planned IS 'Planned pickup date/time';
COMMENT ON COLUMN public.rentals.return_datetime_planned IS 'Planned return date/time';
COMMENT ON COLUMN public.rentals.pickup_datetime_actual IS 'Actual pickup date/time (when vehicle was checked out)';
COMMENT ON COLUMN public.rentals.return_datetime_actual IS 'Actual return date/time (when vehicle was checked in)';
COMMENT ON COLUMN public.rentals.extra_km_rate IS 'Rate charged per extra kilometer beyond free allowance';
COMMENT ON COLUMN public.rentals.extra_hour_rate IS 'Rate charged per extra hour beyond planned return';
COMMENT ON COLUMN public.rentals.free_km_per_day IS 'Free kilometers included per day';
COMMENT ON COLUMN public.rentals.fuel_level_out IS 'Fuel level at pickup (0-100%)';
COMMENT ON COLUMN public.rentals.fuel_level_in IS 'Fuel level at return (0-100%)';