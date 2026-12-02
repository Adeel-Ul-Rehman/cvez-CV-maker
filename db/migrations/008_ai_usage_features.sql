-- Layer 9: Expand ai_usage_logs feature check constraint for newer AI endpoints

ALTER TABLE ai_usage_logs DROP CONSTRAINT IF EXISTS ai_usage_logs_feature_check;

ALTER TABLE ai_usage_logs ADD CONSTRAINT ai_usage_logs_feature_check CHECK (
  feature IN (
    'template_recommend',
    'improve_summary',
    'improve_bullets',
    'improve_skills',
    'suggest_strengths',
    'job_match',
    'bullet_library',
    'ats_check',
    'template_search',
    'parse_resume'
  )
);

