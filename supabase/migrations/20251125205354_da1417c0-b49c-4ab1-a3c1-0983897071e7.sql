-- Create customer_settings table
CREATE TABLE IF NOT EXISTS public.customer_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  
  -- Field visibility settings
  show_id_number boolean DEFAULT true,
  show_passport_number boolean DEFAULT true,
  show_nationality boolean DEFAULT true,
  show_gender boolean DEFAULT true,
  show_date_of_birth boolean DEFAULT true,
  show_address boolean DEFAULT true,
  show_city boolean DEFAULT true,
  show_country boolean DEFAULT true,
  show_name_arabic boolean DEFAULT true,
  show_profile_category boolean DEFAULT true,
  show_photo boolean DEFAULT true,
  
  -- Required fields settings
  require_id_number boolean DEFAULT true,
  require_passport_number boolean DEFAULT false,
  require_nationality boolean DEFAULT true,
  require_gender boolean DEFAULT false,
  require_date_of_birth boolean DEFAULT false,
  require_address boolean DEFAULT false,
  require_city boolean DEFAULT false,
  require_country boolean DEFAULT true,
  require_name_arabic boolean DEFAULT false,
  require_phone boolean DEFAULT true,
  require_photo boolean DEFAULT false,
  
  -- Default values
  default_country text DEFAULT 'United Arab Emirates',
  default_profile_category text DEFAULT 'Individual',
  
  -- Document types (JSON array)
  document_types jsonb DEFAULT '[
    {"id": "national_id", "name": "National ID", "name_ar": "الهوية الوطنية", "requires_expiry": true, "is_active": true},
    {"id": "passport", "name": "Passport", "name_ar": "جواز السفر", "requires_expiry": true, "is_active": true},
    {"id": "driving_license", "name": "Driving License", "name_ar": "رخصة القيادة", "requires_expiry": true, "is_active": true},
    {"id": "residence_visa", "name": "Residence Visa", "name_ar": "تأشيرة الإقامة", "requires_expiry": true, "is_active": true}
  ]'::jsonb
);

-- Enable RLS
ALTER TABLE public.customer_settings ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Admins can manage customer settings"
ON public.customer_settings
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "All authenticated users can view customer settings"
ON public.customer_settings
FOR SELECT
TO authenticated
USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_customer_settings_updated_at
BEFORE UPDATE ON public.customer_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();