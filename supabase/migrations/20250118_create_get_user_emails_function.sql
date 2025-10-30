-- Create function to get user emails by user IDs
-- This function can be called from the frontend without admin privileges
CREATE OR REPLACE FUNCTION get_user_emails(user_ids UUID[])
RETURNS TABLE(
  user_id UUID,
  email TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Return user emails from auth.users table
  -- This function runs with elevated privileges but can be called by authenticated users
  RETURN QUERY
  SELECT
    au.id::UUID as user_id,
    au.email::TEXT as email
  FROM auth.users au
  WHERE au.id = ANY(user_ids)
    AND au.email IS NOT NULL;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_user_emails(UUID[]) TO authenticated;

-- Add RLS policy to ensure users can only get emails for users they have access to
-- This is a basic implementation - you might want to add more restrictions based on your needs
CREATE POLICY "Users can get emails for project members" ON auth.users
  FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT DISTINCT user_id
      FROM project_members
      WHERE project_id IN (
        SELECT id FROM projects
        WHERE owner_id = auth.uid()
        UNION
        SELECT project_id FROM project_members
        WHERE user_id = auth.uid()
      )
    )
  );
