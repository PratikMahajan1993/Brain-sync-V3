-- Create tables for enhanced member management system

-- Project invitations table
CREATE TABLE IF NOT EXISTS project_invitations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'team_member', 'viewer')),
  invited_by UUID NOT NULL REFERENCES profiles(id),
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Project settings table
CREATE TABLE IF NOT EXISTS project_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  allow_member_invites BOOLEAN NOT NULL DEFAULT true,
  require_approval_for_joins BOOLEAN NOT NULL DEFAULT false,
  allow_google_integration BOOLEAN NOT NULL DEFAULT true,
  canvas_snapshot_public BOOLEAN NOT NULL DEFAULT false,
  max_team_members INTEGER NOT NULL DEFAULT 50,
  max_viewers INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Google integrations table
CREATE TABLE IF NOT EXISTS google_integrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'google',
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  scope TEXT[] NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add status column to project_members if it doesn't exist
ALTER TABLE project_members
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active' CHECK (status IN ('active', 'pending', 'suspended'));

-- Add invited_by column to project_members if it doesn't exist
ALTER TABLE project_members
ADD COLUMN IF NOT EXISTS invited_by UUID REFERENCES profiles(id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_project_invitations_project_id ON project_invitations(project_id);
CREATE INDEX IF NOT EXISTS idx_project_invitations_email ON project_invitations(email);
CREATE INDEX IF NOT EXISTS idx_project_invitations_token ON project_invitations(token);
CREATE INDEX IF NOT EXISTS idx_project_invitations_status ON project_invitations(status);

CREATE INDEX IF NOT EXISTS idx_project_settings_project_id ON project_settings(project_id);

CREATE INDEX IF NOT EXISTS idx_google_integrations_user_id ON google_integrations(user_id);
CREATE INDEX IF NOT EXISTS idx_google_integrations_project_id ON google_integrations(project_id);

CREATE INDEX IF NOT EXISTS idx_project_members_status ON project_members(status);

-- Create RLS policies for new tables

-- Project invitations policies
ALTER TABLE project_invitations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view invitations for their projects" ON project_invitations
FOR SELECT
USING (
  auth.uid() IN (
    SELECT p.owner_id FROM projects p WHERE p.id = project_invitations.project_id
  )
  OR
  auth.uid() IN (
    SELECT pm.user_id FROM project_members pm
    WHERE pm.project_id = project_invitations.project_id
  )
);

CREATE POLICY "Project owners can manage invitations" ON project_invitations
FOR ALL
USING (
  auth.uid() IN (
    SELECT p.owner_id FROM projects p WHERE p.id = project_invitations.project_id
  )
);

-- Project settings policies
ALTER TABLE project_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view settings for their projects" ON project_settings
FOR SELECT
USING (
  auth.uid() IN (
    SELECT p.owner_id FROM projects p WHERE p.id = project_settings.project_id
  )
  OR
  auth.uid() IN (
    SELECT pm.user_id FROM project_members pm
    WHERE pm.project_id = project_settings.project_id
  )
);

CREATE POLICY "Project owners can manage settings" ON project_settings
FOR ALL
USING (
  auth.uid() IN (
    SELECT p.owner_id FROM projects p WHERE p.id = project_settings.project_id
  )
);

-- Google integrations policies
ALTER TABLE google_integrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own integrations" ON google_integrations
FOR ALL
USING (auth.uid() = user_id);

-- Grant permissions
GRANT ALL ON project_invitations TO authenticated;
GRANT ALL ON project_settings TO authenticated;
GRANT ALL ON google_integrations TO authenticated;
