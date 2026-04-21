CREATE TABLE IF NOT EXISTS public.dashcam_recordings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  officer_id UUID NOT NULL REFERENCES public.users(id),
  incident_id UUID REFERENCES public.incidents(id),
  recording_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  recorded_at TIMESTAMP WITH TIME ZONE NOT NULL,
  notes TEXT,
  status VARCHAR(50) NOT NULL DEFAULT 'uploaded'
    CHECK (status IN ('uploaded', 'under_review', 'approved', 'rejected', 'archived')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dashcam_recordings_officer_created
  ON public.dashcam_recordings(officer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_dashcam_recordings_status
  ON public.dashcam_recordings(status);

CREATE INDEX IF NOT EXISTS idx_dashcam_recordings_recorded_at
  ON public.dashcam_recordings(recorded_at DESC);
