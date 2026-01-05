-- Add weekly and monthly rate columns to vehicles table
ALTER TABLE public.vehicles 
ADD COLUMN IF NOT EXISTS weekly_rate numeric,
ADD COLUMN IF NOT EXISTS monthly_rate numeric;