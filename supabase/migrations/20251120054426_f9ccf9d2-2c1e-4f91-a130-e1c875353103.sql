-- Add new columns to customer_blacklist table for enhanced features
ALTER TABLE customer_blacklist 
ADD COLUMN IF NOT EXISTS passport_number TEXT,
ADD COLUMN IF NOT EXISTS driving_license TEXT,
ADD COLUMN IF NOT EXISTS risk_level TEXT DEFAULT 'medium' CHECK (risk_level IN ('low', 'medium', 'high')),
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'solved'));

-- Create indexes for faster searching
CREATE INDEX IF NOT EXISTS idx_blacklist_passport ON customer_blacklist(passport_number) WHERE passport_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_blacklist_license ON customer_blacklist(driving_license) WHERE driving_license IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_blacklist_risk_level ON customer_blacklist(risk_level);
CREATE INDEX IF NOT EXISTS idx_blacklist_status ON customer_blacklist(status);

-- Add comment explaining the risk levels
COMMENT ON COLUMN customer_blacklist.risk_level IS 'AI-analyzed risk level: low (minor issues), medium (payment delays), high (fraud/dangerous behavior)';
COMMENT ON COLUMN customer_blacklist.status IS 'Resolution status: pending (not addressed), in_progress (being resolved), solved (resolved)';