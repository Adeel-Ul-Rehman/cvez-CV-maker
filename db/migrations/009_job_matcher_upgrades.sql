-- Layer 9: Job Matcher Work Scope, Relocation, Relevance Cap, Expiry & Device CV Import

ALTER TABLE job_alert_preferences
  ADD COLUMN IF NOT EXISTS work_scope TEXT NOT NULL DEFAULT 'national'
    CHECK (work_scope IN ('local', 'national', 'international')),
  ADD COLUMN IF NOT EXISTS open_to_relocate BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS open_to_remote BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS min_match_score INT NOT NULL DEFAULT 60,
  ADD COLUMN IF NOT EXISTS daily_cap INT NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS cv_source TEXT NOT NULL DEFAULT 'library'
    CHECK (cv_source IN ('library', 'uploaded')),
  ADD COLUMN IF NOT EXISTS uploaded_cv_name TEXT NULL,
  ADD COLUMN IF NOT EXISTS uploaded_cv_data JSONB NULL;

