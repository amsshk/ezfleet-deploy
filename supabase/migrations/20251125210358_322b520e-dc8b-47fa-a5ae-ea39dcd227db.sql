-- Create storage bucket for imports
INSERT INTO storage.buckets (id, name, public)
VALUES ('imports', 'imports', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for imports bucket
CREATE POLICY "Authenticated users can upload imports"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'imports' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own imports"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'imports' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own imports"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'imports' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create import_logs table to track all imports
CREATE TABLE IF NOT EXISTS public.import_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  user_id uuid REFERENCES auth.users(id),
  entity_type text NOT NULL,
  file_name text NOT NULL,
  file_path text NOT NULL,
  status text DEFAULT 'processing',
  total_rows integer DEFAULT 0,
  successful_rows integer DEFAULT 0,
  failed_rows integer DEFAULT 0,
  errors jsonb DEFAULT '[]'::jsonb,
  completed_at timestamp with time zone
);

-- Enable RLS
ALTER TABLE public.import_logs ENABLE ROW LEVEL SECURITY;

-- Policies for import_logs
CREATE POLICY "Users can view their own import logs"
ON public.import_logs
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own import logs"
ON public.import_logs
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own import logs"
ON public.import_logs
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- Create indexes
CREATE INDEX idx_import_logs_user_id ON public.import_logs(user_id);
CREATE INDEX idx_import_logs_entity_type ON public.import_logs(entity_type);
CREATE INDEX idx_import_logs_status ON public.import_logs(status);