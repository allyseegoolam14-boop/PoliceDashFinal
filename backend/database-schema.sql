-- Supabase SQL Schema for Police Accountability System

-- Users table (officers and admins)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('officer', 'admin')), -- 'officer' or 'admin'
  badge_number VARCHAR(50),
  department VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Incidents table (recorded footage events)
CREATE TABLE IF NOT EXISTS public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  officer_id UUID REFERENCES users(id),
  location VARCHAR(255),
  description TEXT,
  footage_url VARCHAR(500),
  incident_date TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  is_flagged BOOLEAN DEFAULT FALSE,
  flagged_reason TEXT,
  flagged_at TIMESTAMP WITH TIME ZONE
);

-- Complaints table (citizen complaints about incidents)
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  citizen_name VARCHAR(255) NOT NULL,
  citizen_email VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  incident_date TIMESTAMP WITH TIME ZONE,
  officer_id UUID REFERENCES users(id),
  location VARCHAR(255),
  evidence_urls TEXT[] DEFAULT ARRAY[]::TEXT[],
  evidence_paths TEXT[] DEFAULT ARRAY[]::TEXT[],
  evidence_file_names TEXT[] DEFAULT ARRAY[]::TEXT[],
  evidence_mime_types TEXT[] DEFAULT ARRAY[]::TEXT[],
  evidence_sizes INTEGER[] DEFAULT ARRAY[]::INTEGER[],
  evidence_uploaded_at TIMESTAMP WITH TIME ZONE[] DEFAULT ARRAY[]::TIMESTAMPTZ[],
  evidence_authenticity_status TEXT[] DEFAULT ARRAY[]::TEXT[],
  evidence_authenticity_confidence NUMERIC[] DEFAULT ARRAY[]::NUMERIC[],
  evidence_analysis_results JSONB[] DEFAULT ARRAY[]::JSONB[],
  evidence_flagged_at TIMESTAMP WITH TIME ZONE[] DEFAULT ARRAY[]::TIMESTAMPTZ[],
  evidence_verification_log JSONB[] DEFAULT ARRAY[]::JSONB[],
  status VARCHAR(50) NOT NULL CHECK (status IN ('submitted', 'under_review', 'resolved', 'closed')) DEFAULT 'submitted',
  findings TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Dashcam recordings table (officer-uploaded recordings)
CREATE TABLE IF NOT EXISTS public.dashcam_recordings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  officer_id UUID NOT NULL REFERENCES users(id),
  incident_id UUID REFERENCES incidents(id),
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

-- Live streams table (near-live Raspberry Pi bodycam sessions)
CREATE TABLE IF NOT EXISTS public.live_streams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  officer_id UUID NOT NULL REFERENCES users(id),
  incident_id UUID REFERENCES incidents(id),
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

-- Stream segments table (ordered chunks uploaded by Raspberry Pi)
CREATE TABLE IF NOT EXISTS public.stream_segments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stream_id UUID NOT NULL REFERENCES live_streams(id) ON DELETE CASCADE,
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

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_incidents_officer_id ON incidents(officer_id);
CREATE INDEX IF NOT EXISTS idx_incidents_incident_date ON incidents(incident_date);
CREATE INDEX IF NOT EXISTS idx_incidents_is_flagged ON incidents(is_flagged);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_officer_id ON complaints(officer_id);
CREATE INDEX IF NOT EXISTS idx_complaints_incident_date ON complaints(incident_date);
CREATE INDEX IF NOT EXISTS idx_dashcam_recordings_officer_created ON dashcam_recordings(officer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dashcam_recordings_status ON dashcam_recordings(status);
CREATE INDEX IF NOT EXISTS idx_dashcam_recordings_recorded_at ON dashcam_recordings(recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_live_streams_status_started ON live_streams(status, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_live_streams_officer_started ON live_streams(officer_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_stream_segments_stream_sequence ON stream_segments(stream_id, sequence_index ASC);

-- Enable RLS (Row Level Security)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dashcam_recordings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_streams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stream_segments ENABLE ROW LEVEL SECURITY;

-- Create policies
-- Users can view their own profile
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'users_select_own'
  ) THEN
    CREATE POLICY "users_select_own" ON public.users
      FOR SELECT
      USING (auth.uid()::text = id::text);
  END IF;
END
$$;

-- Admins can view all users
-- Note: This requires proper auth setup - adjust based on your auth implementation

-- Officers can view incidents they created
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'incidents' AND policyname = 'incidents_select_own'
  ) THEN
    CREATE POLICY "incidents_select_own" ON public.incidents
      FOR SELECT
      USING (auth.uid()::text = officer_id::text);
  END IF;
END
$$;

-- Public can view complaints (limited fields)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'complaints' AND policyname = 'complaints_public_view'
  ) THEN
    CREATE POLICY "complaints_public_view" ON public.complaints
      FOR SELECT
      USING (true);
  END IF;
END
$$;
