-- Add TRN (Tax Registration Number) field to company_settings for UAE VAT
ALTER TABLE public.company_settings
ADD COLUMN trn TEXT,
ADD COLUMN trn_effective_date DATE;