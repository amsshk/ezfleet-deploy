-- Create enum for fine types
CREATE TYPE public.fine_type AS ENUM ('traffic', 'salik', 'darb', 'parking', 'other');

-- Create enum for fine status
CREATE TYPE public.fine_status AS ENUM ('pending', 'paid', 'disputed', 'waived', 'overdue');

-- Create enum for UAE emirates
CREATE TYPE public.uae_emirate AS ENUM ('dubai', 'abu_dhabi', 'sharjah', 'ajman', 'ras_al_khaimah', 'fujairah', 'umm_al_quwain');

-- Create fines table
CREATE TABLE public.fines (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id TEXT NOT NULL,
  plate_number TEXT NOT NULL,
  fine_type fine_type NOT NULL,
  emirate uae_emirate NOT NULL,
  authority TEXT NOT NULL,
  fine_number TEXT,
  amount DECIMAL(10,2) NOT NULL,
  status fine_status NOT NULL DEFAULT 'pending',
  violation_date TIMESTAMP WITH TIME ZONE,
  due_date TIMESTAMP WITH TIME ZONE,
  location TEXT,
  description TEXT,
  speed_limit INTEGER,
  actual_speed INTEGER,
  assigned_to_customer TEXT,
  customer_notified BOOLEAN DEFAULT FALSE,
  payment_date TIMESTAMP WITH TIME ZONE,
  payment_reference TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  synced_at TIMESTAMP WITH TIME ZONE
);

-- Create index for faster queries
CREATE INDEX idx_fines_vehicle_id ON public.fines(vehicle_id);
CREATE INDEX idx_fines_plate_number ON public.fines(plate_number);
CREATE INDEX idx_fines_status ON public.fines(status);
CREATE INDEX idx_fines_fine_type ON public.fines(fine_type);
CREATE INDEX idx_fines_emirate ON public.fines(emirate);
CREATE INDEX idx_fines_violation_date ON public.fines(violation_date);

-- Create sync log table to track API syncs
CREATE TABLE public.fines_sync_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sync_type TEXT NOT NULL,
  emirate uae_emirate,
  authority TEXT,
  status TEXT NOT NULL,
  fines_found INTEGER DEFAULT 0,
  fines_added INTEGER DEFAULT 0,
  fines_updated INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Enable Row Level Security
ALTER TABLE public.fines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fines_sync_log ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (adjust based on your auth requirements)
CREATE POLICY "Allow all access to fines" 
ON public.fines 
FOR ALL 
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all access to fines_sync_log" 
ON public.fines_sync_log 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_fines_updated_at
BEFORE UPDATE ON public.fines
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();