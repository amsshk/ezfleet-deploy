-- Add 'sold' status to vehicle_status enum
ALTER TYPE vehicle_status ADD VALUE IF NOT EXISTS 'sold';

-- Create mileage_history table for tracking odometer readings over time
CREATE TABLE IF NOT EXISTS public.mileage_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  odometer_reading INTEGER NOT NULL,
  recorded_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  recorded_by UUID,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on mileage_history
ALTER TABLE public.mileage_history ENABLE ROW LEVEL SECURITY;

-- Staff can view mileage history
CREATE POLICY "Staff can view mileage history"
ON public.mileage_history
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR
  has_role(auth.uid(), 'manager'::app_role) OR
  has_role(auth.uid(), 'employee'::app_role)
);

-- Staff can insert mileage history
CREATE POLICY "Staff can insert mileage history"
ON public.mileage_history
FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR
  has_role(auth.uid(), 'manager'::app_role) OR
  has_role(auth.uid(), 'employee'::app_role)
);

-- Admins and managers can manage mileage history
CREATE POLICY "Admins and managers can manage mileage history"
ON public.mileage_history
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role) OR
  has_role(auth.uid(), 'manager'::app_role)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_mileage_history_vehicle_id ON public.mileage_history(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_mileage_history_recorded_date ON public.mileage_history(recorded_date DESC);

-- Add sale_date and sale_price to vehicles table
ALTER TABLE public.vehicles 
ADD COLUMN IF NOT EXISTS sale_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS sale_price NUMERIC,
ADD COLUMN IF NOT EXISTS sold_to TEXT,
ADD COLUMN IF NOT EXISTS sale_notes TEXT;