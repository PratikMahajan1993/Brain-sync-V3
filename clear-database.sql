-- Clear Database Script - Clean Slate
-- This script will delete all data from project-related tables
-- Run this in Supabase SQL Editor

-- Disable foreign key checks temporarily
SET session_replication_role = replica;

-- Delete in order to respect foreign key constraints

-- 1. Delete knowledge chunks first (references knowledge_files)
DELETE FROM knowledge_chunks;

-- 2. Delete knowledge files (references projects)
DELETE FROM knowledge_files;

-- 3. Delete AI specialists (references projects)
DELETE FROM ai_specialists;

-- 4. Delete project members (references projects)
DELETE FROM project_members;

-- 5. Delete project settings (references projects)
DELETE FROM project_settings;

-- 6. Delete projects
DELETE FROM projects;

-- 7. Delete bootstrap sessions
DELETE FROM project_bootstrap_sessions;

-- 8. Delete bootstrap session errors
DELETE FROM bootstrap_session_errors;

-- 9. Delete any other related tables that might exist
-- (Add more tables as needed based on your schema)

-- Re-enable foreign key checks
SET session_replication_role = DEFAULT;

-- Verify tables are empty
SELECT 'knowledge_chunks' as table_name, COUNT(*) as count FROM knowledge_chunks
UNION ALL
SELECT 'knowledge_files', COUNT(*) FROM knowledge_files
UNION ALL
SELECT 'ai_specialists', COUNT(*) FROM ai_specialists
UNION ALL
SELECT 'project_members', COUNT(*) FROM project_members
UNION ALL
SELECT 'project_settings', COUNT(*) FROM project_settings
UNION ALL
SELECT 'projects', COUNT(*) FROM projects
UNION ALL
SELECT 'project_bootstrap_sessions', COUNT(*) FROM project_bootstrap_sessions
UNION ALL
SELECT 'bootstrap_session_errors', COUNT(*) FROM bootstrap_session_errors;

-- Success message
SELECT 'Database cleared successfully! All project data has been removed.' as status;

