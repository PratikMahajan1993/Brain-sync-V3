-- Create project_bootstrap_sessions table
CREATE TABLE IF NOT EXISTS project_bootstrap_sessions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    session_status TEXT NOT NULL DEFAULT 'in_progress' CHECK (session_status IN ('in_progress', 'completed', 'abandoned')),
    current_step INTEGER NOT NULL DEFAULT 1 CHECK (current_step >= 1 AND current_step <= 6),

    -- Step 1: Initial prompt
    initial_prompt TEXT,
    initial_prompt_timestamp TIMESTAMPTZ,

    -- Step 2: Project settings
    project_name TEXT,
    project_description TEXT,
    mission_statement TEXT,
    high_level_goals TEXT[],
    project_settings_saved_at TIMESTAMPTZ,

    -- Step 3: Knowledge file templates
    knowledge_files_data JSONB,
    knowledge_files_saved_at TIMESTAMPTZ,

    -- Step 4: Knowledge file content
    knowledge_file_content_data JSONB,
    knowledge_file_content_saved_at TIMESTAMPTZ,

    -- Step 5: AI agents
    ai_agents_data JSONB,
    ai_agents_saved_at TIMESTAMPTZ,

    -- Step 6: Final review
    final_review_data JSONB,
    final_review_saved_at TIMESTAMPTZ,

    -- Gemini analysis and interactions
    gemini_initial_analysis JSONB,
    gemini_interaction_log JSONB DEFAULT '[]'::jsonb,

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    abandoned_at TIMESTAMPTZ
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_project_bootstrap_sessions_user_id ON project_bootstrap_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_project_bootstrap_sessions_status ON project_bootstrap_sessions(session_status);
CREATE INDEX IF NOT EXISTS idx_project_bootstrap_sessions_created_at ON project_bootstrap_sessions(created_at);

-- Enable RLS
ALTER TABLE project_bootstrap_sessions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own bootstrap sessions" ON project_bootstrap_sessions
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own bootstrap sessions" ON project_bootstrap_sessions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own bootstrap sessions" ON project_bootstrap_sessions
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own bootstrap sessions" ON project_bootstrap_sessions
    FOR DELETE USING (auth.uid() = user_id);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_project_bootstrap_sessions_updated_at
    BEFORE UPDATE ON project_bootstrap_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
