-- Add branch_id to fines table
ALTER TABLE public.fines
ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL;

-- Create index for fines branch filtering
CREATE INDEX IF NOT EXISTS idx_fines_branch_id ON public.fines(branch_id);

-- Insert the 4 branches (using ON CONFLICT to avoid duplicates if they exist)
INSERT INTO public.branches (id, name, name_ar, location, is_active, subscription_status)
VALUES 
  (gen_random_uuid(), 'Head Office', 'المكتب الرئيسي', 'Al Ain', true, 'active'),
  (gen_random_uuid(), 'Al Ain Sarouj', 'العين صاروج', 'Al Ain - Sarouj', true, 'active'),
  (gen_random_uuid(), 'Abu Dhabi Branch', 'فرع أبوظبي', 'Abu Dhabi', true, 'active'),
  (gen_random_uuid(), 'Dubai Branch', 'فرع دبي', 'Dubai', true, 'active')
ON CONFLICT DO NOTHING;