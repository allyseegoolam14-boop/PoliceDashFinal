ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS division TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active'
    CHECK (status IN ('active', 'training', 'review', 'investigating', 'suspended')),
  ADD COLUMN IF NOT EXISTS join_date DATE,
  ADD COLUMN IF NOT EXISTS region TEXT,
  ADD COLUMN IF NOT EXISTS shift_name TEXT,
  ADD COLUMN IF NOT EXISTS performance_score INTEGER
    CHECK (performance_score BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS bodycam_compliance_pct INTEGER
    CHECK (bodycam_compliance_pct BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS current_assignment TEXT,
  ADD COLUMN IF NOT EXISTS supervisor_notes TEXT,
  ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS public.officer_monthly_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  officer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  metric_month DATE NOT NULL,
  incidents_handled INTEGER NOT NULL DEFAULT 0,
  complaints_received INTEGER NOT NULL DEFAULT 0,
  complaints_resolved INTEGER NOT NULL DEFAULT 0,
  evidence_uploads INTEGER NOT NULL DEFAULT 0,
  bodycam_sessions INTEGER NOT NULL DEFAULT 0,
  average_response_minutes NUMERIC(6,2),
  UNIQUE (officer_id, metric_month)
);

CREATE INDEX IF NOT EXISTS idx_officer_monthly_metrics_officer_month
  ON public.officer_monthly_metrics (officer_id, metric_month DESC);

CREATE OR REPLACE VIEW public.v_officer_command_overview AS
SELECT
  u.id,
  u.name,
  u.email,
  u.role,
  COALESCE(u.badge_number, '') AS badge_number,
  COALESCE(u.division, u.department, '') AS division,
  COALESCE(u.status, 'active') AS status,
  u.join_date,
  u.region,
  u.shift_name,
  COALESCE(u.performance_score, 0) AS performance_score,
  COALESCE(u.bodycam_compliance_pct, 0) AS bodycam_compliance_pct,
  u.current_assignment,
  u.supervisor_notes,
  u.last_seen_at,
  COALESCE(metrics.incidents_handled_90d, 0) AS incidents_handled_90d,
  COALESCE(metrics.complaints_received_90d, 0) AS complaints_received_90d,
  COALESCE(metrics.complaints_resolved_90d, 0) AS complaints_resolved_90d,
  COALESCE(metrics.evidence_uploads_90d, 0) AS evidence_uploads_90d,
  COALESCE(metrics.bodycam_sessions_90d, 0) AS bodycam_sessions_90d
FROM public.users u
LEFT JOIN (
  SELECT
    officer_id,
    SUM(incidents_handled) AS incidents_handled_90d,
    SUM(complaints_received) AS complaints_received_90d,
    SUM(complaints_resolved) AS complaints_resolved_90d,
    SUM(evidence_uploads) AS evidence_uploads_90d,
    SUM(bodycam_sessions) AS bodycam_sessions_90d
  FROM public.officer_monthly_metrics
  WHERE metric_month >= date_trunc('month', CURRENT_DATE) - INTERVAL '2 months'
  GROUP BY officer_id
) metrics ON metrics.officer_id = u.id;

CREATE OR REPLACE VIEW public.v_division_oversight_summary AS
SELECT
  COALESCE(u.division, u.department, 'Unassigned') AS division,
  COUNT(DISTINCT u.id) AS officer_count,
  COUNT(DISTINCT i.id) AS incidents_logged,
  COUNT(DISTINCT c.id) AS complaints_logged,
  COUNT(DISTINCT CASE WHEN c.status IN ('resolved', 'closed') THEN c.id END) AS complaints_closed,
  COUNT(DISTINCT dr.id) AS dashcam_recordings,
  COUNT(DISTINCT ls.id) AS live_stream_sessions
FROM public.users u
LEFT JOIN public.incidents i ON i.officer_id = u.id
LEFT JOIN public.complaints c ON c.officer_id = u.id
LEFT JOIN public.dashcam_recordings dr ON dr.officer_id = u.id
LEFT JOIN public.live_streams ls ON ls.officer_id = u.id
GROUP BY COALESCE(u.division, u.department, 'Unassigned');

INSERT INTO public.officer_monthly_metrics (
  officer_id,
  metric_month,
  incidents_handled,
  complaints_received,
  complaints_resolved,
  evidence_uploads,
  bodycam_sessions,
  average_response_minutes
)
SELECT
  u.id,
  date_trunc('month', CURRENT_DATE)::date,
  0,
  0,
  0,
  0,
  0,
  NULL
FROM public.users u
WHERE u.role IN ('officer', 'admin')
  AND NOT EXISTS (
    SELECT 1
    FROM public.officer_monthly_metrics omm
    WHERE omm.officer_id = u.id
      AND omm.metric_month = date_trunc('month', CURRENT_DATE)::date
  );
