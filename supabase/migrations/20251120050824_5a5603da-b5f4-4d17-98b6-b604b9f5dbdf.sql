-- Create customer blacklist table
CREATE TABLE IF NOT EXISTS public.customer_blacklist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  reason TEXT NOT NULL,
  blocked_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  blocked_by UUID REFERENCES auth.users(id),
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.customer_blacklist ENABLE ROW LEVEL SECURITY;

-- Staff can view blacklist
CREATE POLICY "Staff can view blacklist"
ON public.customer_blacklist FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
);

-- Admins and managers can manage blacklist
CREATE POLICY "Admins and managers can manage blacklist"
ON public.customer_blacklist FOR ALL
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role)
);

-- Add trigger for updated_at
CREATE TRIGGER update_blacklist_updated_at
BEFORE UPDATE ON public.customer_blacklist
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create pricing rules table for dynamic pricing
CREATE TABLE IF NOT EXISTS public.pricing_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_type TEXT,
  season TEXT,
  day_of_week TEXT,
  multiplier NUMERIC NOT NULL DEFAULT 1.0,
  min_days INTEGER,
  max_days INTEGER,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on pricing rules
ALTER TABLE public.pricing_rules ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view pricing rules
CREATE POLICY "All authenticated users can view pricing rules"
ON public.pricing_rules FOR SELECT
TO authenticated
USING (true);

-- Admins can manage pricing rules
CREATE POLICY "Admins can manage pricing rules"
ON public.pricing_rules FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create AI chat history table
CREATE TABLE IF NOT EXISTS public.ai_chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  session_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ai_chat_messages ENABLE ROW LEVEL SECURITY;

-- Users can view their own messages
CREATE POLICY "Users can view their own chat messages"
ON public.ai_chat_messages FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR user_id IS NULL);

-- Users can insert their own messages
CREATE POLICY "Users can insert their own chat messages"
ON public.ai_chat_messages FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid() OR user_id IS NULL);