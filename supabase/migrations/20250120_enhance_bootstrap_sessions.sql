-- Enhance project_bootstrap_sessions table with new columns
ALTER TABLE project_bootstrap_sessions
ADD COLUMN project_metadata jsonb,
ADD COLUMN goal_priorities jsonb,
ADD COLUMN knowledge_file_templates jsonb,
ADD COLUMN knowledge_file_relationships jsonb,
ADD COLUMN ai_agent_usage_guidelines text[],
ADD COLUMN step_completion_timestamps jsonb,
ADD COLUMN session_name text;

-- Update current_step constraint to allow 1-7 (adding sub-steps)
ALTER TABLE project_bootstrap_sessions
DROP CONSTRAINT IF EXISTS project_bootstrap_sessions_current_step_check;

ALTER TABLE project_bootstrap_sessions
ADD CONSTRAINT project_bootstrap_sessions_current_step_check
CHECK (current_step >= 1 AND current_step <= 7);

-- Create knowledge_file_templates table
CREATE TABLE knowledge_file_templates (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    template_name text NOT NULL,
    industry text NOT NULL,
    category text NOT NULL,
    template_structure jsonb NOT NULL DEFAULT '{}',
    is_default boolean DEFAULT false,
    use_count integer DEFAULT 0,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Add RLS policies for knowledge_file_templates
ALTER TABLE knowledge_file_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read knowledge file templates" ON knowledge_file_templates
    FOR SELECT USING (true);

-- Create bootstrap_session_errors table
CREATE TABLE bootstrap_session_errors (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id uuid NOT NULL REFERENCES project_bootstrap_sessions(id) ON DELETE CASCADE,
    step_number integer NOT NULL,
    error_type text NOT NULL,
    error_message text NOT NULL,
    error_details jsonb DEFAULT '{}',
    retry_count integer DEFAULT 0,
    resolved boolean DEFAULT false,
    created_at timestamptz DEFAULT now()
);

-- Add RLS policies for bootstrap_session_errors
ALTER TABLE bootstrap_session_errors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own session errors" ON bootstrap_session_errors
    FOR ALL USING (
        session_id IN (
            SELECT id FROM project_bootstrap_sessions
            WHERE user_id = auth.uid()
        )
    );

-- Create indexes for better performance
CREATE INDEX idx_knowledge_file_templates_industry ON knowledge_file_templates(industry);
CREATE INDEX idx_knowledge_file_templates_category ON knowledge_file_templates(category);
CREATE INDEX idx_bootstrap_session_errors_session_id ON bootstrap_session_errors(session_id);
CREATE INDEX idx_bootstrap_session_errors_step_number ON bootstrap_session_errors(step_number);

-- Insert default industry templates
INSERT INTO knowledge_file_templates (template_name, industry, category, template_structure, is_default) VALUES
-- Healthcare templates
('Patient Records Management', 'healthcare', 'process', '{"headings": ["Patient Registration", "Medical History", "Treatment Plans", "Follow-up Procedures"], "guidance": "Comprehensive patient data management system"}', true),
('HIPAA Compliance Framework', 'healthcare', 'compliance', '{"headings": ["Data Privacy Policies", "Access Controls", "Audit Procedures", "Breach Response"], "guidance": "Healthcare data protection compliance"}', true),
('Clinical Workflow Documentation', 'healthcare', 'process', '{"headings": ["Patient Intake", "Diagnosis Process", "Treatment Protocols", "Discharge Planning"], "guidance": "Standardized clinical procedures"}', true),

-- Finance templates
('Risk Management Framework', 'finance', 'governance', '{"headings": ["Risk Assessment", "Mitigation Strategies", "Monitoring Procedures", "Reporting Requirements"], "guidance": "Financial risk management system"}', true),
('Regulatory Compliance Guide', 'finance', 'compliance', '{"headings": ["Regulatory Requirements", "Compliance Procedures", "Audit Preparation", "Documentation Standards"], "guidance": "Financial regulatory compliance"}', true),
('Audit Trail Documentation', 'finance', 'process', '{"headings": ["Transaction Logging", "Access Records", "Change Management", "Review Procedures"], "guidance": "Financial audit trail system"}', true),

-- Education templates
('Curriculum Design Framework', 'education', 'academic', '{"headings": ["Learning Objectives", "Course Structure", "Assessment Methods", "Learning Resources"], "guidance": "Educational curriculum development"}', true),
('Assessment Framework', 'education', 'academic', '{"headings": ["Assessment Types", "Grading Criteria", "Feedback Procedures", "Performance Tracking"], "guidance": "Student assessment system"}', true),
('Student Data Management', 'education', 'process', '{"headings": ["Student Records", "Academic Progress", "Behavioral Tracking", "Parent Communication"], "guidance": "Student information management"}', true),

-- SaaS templates
('Product Roadmap', 'saas', 'product', '{"headings": ["Feature Planning", "Release Schedule", "User Feedback Integration", "Technical Requirements"], "guidance": "Product development roadmap"}', true),
('API Documentation', 'saas', 'technical', '{"headings": ["Endpoint Specifications", "Authentication Methods", "Rate Limiting", "Error Handling"], "guidance": "API documentation standards"}', true),
('Security Policy', 'saas', 'security', '{"headings": ["Data Protection", "Access Controls", "Incident Response", "Compliance Requirements"], "guidance": "Application security framework"}', true),

-- Generic templates
('Project Charter', 'generic', 'charter', '{"headings": ["Project Overview", "Objectives", "Scope", "Success Criteria"], "guidance": "Project initiation document"}', true),
('Architecture Overview', 'generic', 'architecture', '{"headings": ["System Design", "Technology Stack", "Integration Points", "Scalability Considerations"], "guidance": "Technical architecture documentation"}', true),
('Decision Log', 'generic', 'decision', '{"headings": ["Decision Context", "Options Considered", "Rationale", "Implementation Plan"], "guidance": "Project decision tracking"}', true);

