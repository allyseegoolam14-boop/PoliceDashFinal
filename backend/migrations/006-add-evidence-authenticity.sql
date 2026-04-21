-- Add evidence authenticity analysis fields to complaints table
-- Tracks: status (pending/genuine/suspicious/likely_fabricated), confidence scores, detailed results, and verification audit log

ALTER TABLE IF EXISTS public.complaints
ADD COLUMN IF NOT EXISTS evidence_authenticity_status TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN IF NOT EXISTS evidence_authenticity_confidence NUMERIC[] DEFAULT ARRAY[]::NUMERIC[],
ADD COLUMN IF NOT EXISTS evidence_analysis_results JSONB[] DEFAULT ARRAY[]::JSONB[],
ADD COLUMN IF NOT EXISTS evidence_flagged_at TIMESTAMP WITH TIME ZONE[] DEFAULT ARRAY[]::TIMESTAMPTZ[],
ADD COLUMN IF NOT EXISTS evidence_verification_log JSONB[] DEFAULT ARRAY[]::JSONB[];

-- Create index for querying pending analyses
CREATE INDEX IF NOT EXISTS idx_complaints_authenticity_status 
  ON complaints USING GIN (evidence_authenticity_status);

-- Create index for filtering suspicious evidence
CREATE INDEX IF NOT EXISTS idx_complaints_suspicious_evidence 
  ON complaints USING GIN (evidence_authenticity_status)
  WHERE evidence_authenticity_status @> ARRAY['suspicious', 'likely_fabricated'];
