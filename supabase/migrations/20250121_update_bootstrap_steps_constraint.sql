-- Update current_step constraint to allow 1-8 steps
ALTER TABLE project_bootstrap_sessions
DROP CONSTRAINT IF EXISTS project_bootstrap_sessions_current_step_check;

ALTER TABLE project_bootstrap_sessions
ADD CONSTRAINT project_bootstrap_sessions_current_step_check
CHECK (current_step >= 1 AND current_step <= 8);
