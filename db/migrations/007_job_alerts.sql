-- Layer 8: CV-Matched Job Alerts, Matched Jobs & In-Tool Notifications

CREATE TABLE IF NOT EXISTS job_alert_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  in_app_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  active_cv_id UUID NULL REFERENCES cvs(id) ON DELETE SET NULL,
  frequency TEXT NOT NULL DEFAULT 'daily' CHECK (frequency IN ('instant', 'daily')),
  preferred_location TEXT NULL,
  preferred_role TEXT NULL,
  remote_only BOOLEAN NOT NULL DEFAULT FALSE,
  last_fetched_at TIMESTAMPTZ NULL,
  last_emailed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS matched_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cv_id UUID NULL REFERENCES cvs(id) ON DELETE SET NULL,
  external_id TEXT NOT NULL,
  source TEXT NOT NULL,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  location TEXT NOT NULL,
  is_remote BOOLEAN NOT NULL DEFAULT FALSE,
  job_type TEXT NULL,
  salary TEXT NULL,
  description TEXT NOT NULL,
  apply_url TEXT NOT NULL,
  company_logo TEXT NULL,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  matched_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  match_score INT NOT NULL DEFAULT 0,
  match_reason TEXT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  is_saved BOOLEAN NOT NULL DEFAULT FALSE,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  posted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  emailed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, external_id)
);

CREATE INDEX IF NOT EXISTS idx_matched_jobs_user_active
  ON matched_jobs (user_id, is_deleted, match_score DESC, posted_at DESC);

CREATE INDEX IF NOT EXISTS idx_matched_jobs_user_latest
  ON matched_jobs (user_id, is_deleted, posted_at DESC);

CREATE TABLE IF NOT EXISTS user_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'job_match',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  action_url TEXT NULL,
  job_id UUID NULL REFERENCES matched_jobs(id) ON DELETE CASCADE,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_notifications_unread
  ON user_notifications (user_id, is_read, created_at DESC);

