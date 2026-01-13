-- Create feature_toggles table for system-wide feature flags
CREATE TABLE public.feature_toggles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_key text NOT NULL UNIQUE,
  feature_name text NOT NULL,
  description text,
  is_enabled boolean DEFAULT true,
  category text DEFAULT 'general',
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.feature_toggles ENABLE ROW LEVEL SECURITY;

-- Admins can manage feature toggles
CREATE POLICY "Admins can manage feature toggles"
ON public.feature_toggles
FOR ALL
USING (has_role(auth.uid(), 'admin'));

-- All authenticated users can view feature toggles
CREATE POLICY "All authenticated can view feature toggles"
ON public.feature_toggles
FOR SELECT
USING (true);

-- Insert default feature toggles
INSERT INTO public.feature_toggles (feature_key, feature_name, description, is_enabled, category) VALUES
  ('ai_assistant', 'AI Assistant', 'Enable the AI chat assistant for smart queries and recommendations', true, 'ai'),
  ('smart_import', 'Smart Import', 'Enable intelligent CSV import with auto-detection and field mapping', true, 'import'),
  ('customer_portal', 'Customer Portal', 'Allow customers to login and view their rental history', true, 'customers'),
  ('blacklist_sync', 'Blacklist Sync', 'Sync blacklist data from external NOD sources', false, 'security'),
  ('fine_sync', 'Fine Sync', 'Automatically sync traffic fines from UAE authorities', false, 'fines'),
  ('email_notifications', 'Email Notifications', 'Send email notifications for rentals and payments', true, 'notifications'),
  ('sms_notifications', 'SMS Notifications', 'Send SMS notifications for contract events', false, 'notifications'),
  ('auto_pricing', 'Smart Pricing', 'Enable AI-powered dynamic pricing based on demand', false, 'pricing'),
  ('multi_branch', 'Multi-Branch Support', 'Enable multi-branch filtering and management', true, 'branches'),
  ('document_verification', 'Document Verification', 'Require document uploads for customer verification', true, 'customers'),
  ('payment_processing', 'Payment Processing', 'Enable integrated payment processing', true, 'payments'),
  ('audit_logging', 'Audit Logging', 'Log all user actions for audit trail', true, 'security');

-- Create trigger for updated_at
CREATE TRIGGER update_feature_toggles_updated_at
BEFORE UPDATE ON public.feature_toggles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();