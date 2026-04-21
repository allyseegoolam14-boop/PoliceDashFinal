-- Migration: Add complaint evidence metadata fields

ALTER TABLE public.complaints
ADD COLUMN IF NOT EXISTS evidence_paths TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN IF NOT EXISTS evidence_file_names TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN IF NOT EXISTS evidence_mime_types TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN IF NOT EXISTS evidence_sizes INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN IF NOT EXISTS evidence_uploaded_at TIMESTAMP WITH TIME ZONE[] DEFAULT ARRAY[]::TIMESTAMPTZ[];

-- Backfill paths from any existing URLs where possible
UPDATE public.complaints
SET evidence_paths = COALESCE(
  ARRAY(
    SELECT regexp_replace(url, '^.*/object/public/complaint-evidence/', '')
    FROM unnest(evidence_urls) AS url
    WHERE url LIKE '%/object/public/complaint-evidence/%'
  ),
  ARRAY[]::TEXT[]
)
WHERE (evidence_paths IS NULL OR cardinality(evidence_paths) = 0)
  AND evidence_urls IS NOT NULL
  AND cardinality(evidence_urls) > 0;

CREATE INDEX IF NOT EXISTS idx_complaints_evidence_paths_gin ON public.complaints USING GIN (evidence_paths);
