-- Create storage migration jobs table for tracking progress
CREATE TABLE public.storage_migration_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_bucket text NOT NULL,
  target_bucket text NOT NULL,
  source_path text DEFAULT '',
  delete_after_copy boolean DEFAULT false,
  status text NOT NULL DEFAULT 'pending',
  total_files integer DEFAULT 0,
  processed_files integer DEFAULT 0,
  copied_files integer DEFAULT 0,
  skipped_files integer DEFAULT 0,
  error_count integer DEFAULT 0,
  errors jsonb DEFAULT '[]'::jsonb,
  copied jsonb DEFAULT '[]'::jsonb,
  skipped jsonb DEFAULT '[]'::jsonb,
  started_at timestamp with time zone,
  completed_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.storage_migration_jobs ENABLE ROW LEVEL SECURITY;

-- Admins can manage migration jobs
CREATE POLICY "Admins can manage migration jobs"
  ON public.storage_migration_jobs
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Users can view their own jobs
CREATE POLICY "Users can view their own migration jobs"
  ON public.storage_migration_jobs
  FOR SELECT
  USING (auth.uid() = created_by);