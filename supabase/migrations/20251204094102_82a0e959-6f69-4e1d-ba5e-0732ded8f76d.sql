-- Add unique constraint on rental_number for better import deduplication
CREATE UNIQUE INDEX IF NOT EXISTS rentals_rental_number_unique ON public.rentals(rental_number);