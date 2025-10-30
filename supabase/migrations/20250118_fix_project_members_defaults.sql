-- Fix project_members table to have proper default values
-- This ensures compatibility with the application code

-- Update existing records to have proper default values
UPDATE project_members
SET
  invited_by = owner_id,
  joined_at = COALESCE(joined_at, created_at, now()),
  status = COALESCE(status, 'active')
FROM projects
WHERE project_members.project_id = projects.id
  AND project_members.invited_by IS NULL;

-- Add default values for future inserts
ALTER TABLE project_members
ALTER COLUMN invited_by SET DEFAULT NULL,
ALTER COLUMN joined_at SET DEFAULT now(),
ALTER COLUMN status SET DEFAULT 'active';

-- Update the constraint to ensure status is not null
ALTER TABLE project_members
ALTER COLUMN status SET NOT NULL;

-- Add a check constraint to ensure status is valid
ALTER TABLE project_members
ADD CONSTRAINT project_members_status_check
CHECK (status IN ('active', 'pending', 'suspended'));

