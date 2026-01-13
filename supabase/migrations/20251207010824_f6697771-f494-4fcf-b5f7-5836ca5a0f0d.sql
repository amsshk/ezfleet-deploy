-- Create system_logs table for activity logging
CREATE TABLE public.system_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  module text NOT NULL,
  entity_type text,
  entity_id text,
  details jsonb DEFAULT '{}'::jsonb,
  ip_address text,
  user_agent text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create system_errors table for centralized error handling
CREATE TABLE public.system_errors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  error_code text,
  error_message text NOT NULL,
  error_stack text,
  module text NOT NULL,
  action text,
  severity text NOT NULL DEFAULT 'error',
  context jsonb DEFAULT '{}'::jsonb,
  is_resolved boolean DEFAULT false,
  resolved_at timestamp with time zone,
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  retry_count integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX idx_system_logs_user_id ON public.system_logs(user_id);
CREATE INDEX idx_system_logs_module ON public.system_logs(module);
CREATE INDEX idx_system_logs_action ON public.system_logs(action);
CREATE INDEX idx_system_logs_created_at ON public.system_logs(created_at DESC);

CREATE INDEX idx_system_errors_user_id ON public.system_errors(user_id);
CREATE INDEX idx_system_errors_module ON public.system_errors(module);
CREATE INDEX idx_system_errors_severity ON public.system_errors(severity);
CREATE INDEX idx_system_errors_is_resolved ON public.system_errors(is_resolved);
CREATE INDEX idx_system_errors_created_at ON public.system_errors(created_at DESC);

-- Enable RLS
ALTER TABLE public.system_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_errors ENABLE ROW LEVEL SECURITY;

-- RLS policies for system_logs
CREATE POLICY "Admins can manage all logs"
  ON public.system_logs FOR ALL
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can insert their own logs"
  ON public.system_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can view their own logs"
  ON public.system_logs FOR SELECT
  USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

-- RLS policies for system_errors
CREATE POLICY "Admins can manage all errors"
  ON public.system_errors FOR ALL
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can insert errors"
  ON public.system_errors FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can view their own errors"
  ON public.system_errors FOR SELECT
  USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));