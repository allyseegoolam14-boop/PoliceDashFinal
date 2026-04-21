CREATE TABLE IF NOT EXISTS public.live_streams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  officer_id UUID NOT NULL REFERENCES public.users(id),
  incident_id UUID REFERENCES public.incidents(id),
  device_id VARCHAR(100),
  status VARCHAR(50) NOT NULL DEFAULT 'initializing'
    CHECK (status IN ('initializing', 'active', 'finalizing', 'completed', 'failed')),
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at TIMESTAMP WITH TIME ZONE,
  last_heartbeat_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.stream_segments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stream_id UUID NOT NULL REFERENCES public.live_streams(id) ON DELETE CASCADE,
  sequence_index INTEGER NOT NULL,
  segment_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  duration_ms INTEGER,
  uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(stream_id, sequence_index)
);

CREATE INDEX IF NOT EXISTS idx_live_streams_status_started
  ON public.live_streams(status, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_live_streams_officer_started
  ON public.live_streams(officer_id, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_stream_segments_stream_sequence
  ON public.stream_segments(stream_id, sequence_index ASC);
