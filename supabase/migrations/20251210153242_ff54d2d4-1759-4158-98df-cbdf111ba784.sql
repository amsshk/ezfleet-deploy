-- Create rental_status enum type
DO $$ BEGIN
  CREATE TYPE public.rental_status AS ENUM (
    'draft',
    'quote', 
    'reserved',
    'checked_out',
    'in_rental',
    'overdue',
    'checked_in',
    'closed',
    'cancelled'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Migrate existing status values to new enum values
UPDATE public.rentals 
SET status = CASE 
  WHEN status = 'pending' THEN 'draft'
  WHEN status = 'active' THEN 'checked_out'
  WHEN status = 'completed' THEN 'closed'
  WHEN status = 'late' THEN 'overdue'
  WHEN status = 'cancelled' THEN 'cancelled'
  ELSE 'draft'
END
WHERE status NOT IN ('draft', 'quote', 'reserved', 'checked_out', 'in_rental', 'overdue', 'checked_in', 'closed', 'cancelled');

-- Add comment for documentation
COMMENT ON TYPE public.rental_status IS 'Rental lifecycle statuses with strict state machine transitions';