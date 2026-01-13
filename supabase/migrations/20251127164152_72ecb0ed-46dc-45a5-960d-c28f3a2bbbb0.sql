-- Create eztrack_sync_logs table to track sync history
CREATE TABLE public.eztrack_sync_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL CHECK (status IN ('running', 'completed', 'failed')),
  vehicles_found INTEGER DEFAULT 0,
  vehicles_added INTEGER DEFAULT 0,
  vehicles_updated INTEGER DEFAULT 0,
  vehicles_errored INTEGER DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.eztrack_sync_logs ENABLE ROW LEVEL SECURITY;

-- Create policy for admins to manage sync logs
CREATE POLICY "Admins can manage eztrack sync logs"
ON public.eztrack_sync_logs
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create policy for admins to view sync logs
CREATE POLICY "Admins can view eztrack sync logs"
ON public.eztrack_sync_logs
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create index for faster queries
CREATE INDEX idx_eztrack_sync_logs_started_at ON public.eztrack_sync_logs(started_at DESC);