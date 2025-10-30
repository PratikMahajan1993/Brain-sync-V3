-- Create RPC function to get projects for a user
-- This function returns all projects where the user is either the owner or a member

CREATE OR REPLACE FUNCTION get_projects_for_user(p_user_id UUID)
RETURNS TABLE (
  id UUID,
  name TEXT,
  description TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  owner_id UUID
)
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT DISTINCT
    p.id,
    p.name,
    p.description,
    p.created_at,
    p.updated_at,
    p.owner_id
  FROM projects p
  LEFT JOIN project_members pm ON p.id = pm.project_id
  WHERE p.owner_id = p_user_id
     OR pm.user_id = p_user_id
  ORDER BY p.created_at DESC;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_projects_for_user(UUID) TO authenticated;
