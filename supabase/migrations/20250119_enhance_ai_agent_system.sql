-- Enhanced AI Agent System Migration
-- This migration adds support for advanced RAG, cross-agent knowledge sharing, and conversation management

-- 1. Update knowledge_files table for better RAG support
ALTER TABLE knowledge_files
ADD COLUMN IF NOT EXISTS file_path TEXT,
ADD COLUMN IF NOT EXISTS file_hash TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS processing_status TEXT DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
ADD COLUMN IF NOT EXISTS chunk_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS embedding_model TEXT DEFAULT 'gemini-embedding-001',
ADD COLUMN IF NOT EXISTS embedding_dimensions INTEGER DEFAULT 1536,
ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS summary TEXT,
ADD COLUMN IF NOT EXISTS last_accessed_at TIMESTAMPTZ;

-- 2. Create knowledge_chunks table for better RAG granularity
CREATE TABLE IF NOT EXISTS knowledge_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    knowledge_file_id UUID NOT NULL REFERENCES knowledge_files(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    content TEXT NOT NULL,
    embedding VECTOR(1536), -- Using 1536 dimensions for gemini-embedding-001
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create conversation_contexts table for cross-agent knowledge sharing
CREATE TABLE IF NOT EXISTS conversation_contexts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    context_type TEXT NOT NULL CHECK (context_type IN ('knowledge', 'cross_agent', 'project', 'user_preference')),
    source_agent_id UUID REFERENCES ai_specialists(id) ON DELETE SET NULL,
    source_conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,
    content TEXT NOT NULL,
    relevance_score FLOAT DEFAULT 0.0,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Create agent_knowledge_access table for tracking which agents access which knowledge
CREATE TABLE IF NOT EXISTS agent_knowledge_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id UUID NOT NULL REFERENCES ai_specialists(id) ON DELETE CASCADE,
    knowledge_file_id UUID NOT NULL REFERENCES knowledge_files(id) ON DELETE CASCADE,
    access_count INTEGER DEFAULT 0,
    last_accessed_at TIMESTAMPTZ DEFAULT NOW(),
    relevance_score FLOAT DEFAULT 0.0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(agent_id, knowledge_file_id)
);

-- 5. Create conversation_summaries table for context window management
CREATE TABLE IF NOT EXISTS conversation_summaries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    summary_type TEXT NOT NULL CHECK (summary_type IN ('recent', 'key_insights', 'decisions', 'action_items')),
    content TEXT NOT NULL,
    message_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Create cross_agent_references table for tracking agent-to-agent knowledge sharing
CREATE TABLE IF NOT EXISTS cross_agent_references (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    target_conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    reference_type TEXT NOT NULL CHECK (reference_type IN ('insight', 'constraint', 'requirement', 'decision')),
    content TEXT NOT NULL,
    relevance_score FLOAT DEFAULT 0.0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Update messages table for better conversation tracking
ALTER TABLE messages
ADD COLUMN IF NOT EXISTS token_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS context_sources JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS cross_agent_references JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS knowledge_references JSONB DEFAULT '[]';

-- 8. Update conversations table for better management
ALTER TABLE conversations
ADD COLUMN IF NOT EXISTS context_window_size INTEGER DEFAULT 4000,
ADD COLUMN IF NOT EXISTS total_messages INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS conversation_metadata JSONB DEFAULT '{}';

-- 9. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_embedding ON knowledge_chunks
USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_file_id ON knowledge_chunks (knowledge_file_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_created_at ON knowledge_chunks (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_conversation_contexts_conversation ON conversation_contexts (conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversation_contexts_type ON conversation_contexts (context_type);
CREATE INDEX IF NOT EXISTS idx_conversation_contexts_relevance ON conversation_contexts (relevance_score DESC);

CREATE INDEX IF NOT EXISTS idx_agent_knowledge_access_agent ON agent_knowledge_access (agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_knowledge_access_knowledge ON agent_knowledge_access (knowledge_file_id);
CREATE INDEX IF NOT EXISTS idx_agent_knowledge_access_relevance ON agent_knowledge_access (relevance_score DESC);

CREATE INDEX IF NOT EXISTS idx_conversation_summaries_conversation ON conversation_summaries (conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversation_summaries_type ON conversation_summaries (summary_type);

CREATE INDEX IF NOT EXISTS idx_cross_agent_references_source ON cross_agent_references (source_conversation_id);
CREATE INDEX IF NOT EXISTS idx_cross_agent_references_target ON cross_agent_references (target_conversation_id);
CREATE INDEX IF NOT EXISTS idx_cross_agent_references_relevance ON cross_agent_references (relevance_score DESC);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON messages (conversation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_specialist ON messages (specialist_id);

CREATE INDEX IF NOT EXISTS idx_conversations_agent_project ON conversations (specialist_id, project_id);
CREATE INDEX IF NOT EXISTS idx_conversations_last_activity ON conversations (last_activity_at DESC);

-- 10. Create RLS policies for new tables
ALTER TABLE knowledge_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_contexts ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_knowledge_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE cross_agent_references ENABLE ROW LEVEL SECURITY;

-- Knowledge chunks policies
CREATE POLICY "Users can view knowledge chunks for their project" ON knowledge_chunks
    FOR SELECT USING (
        knowledge_file_id IN (
            SELECT kf.id FROM knowledge_files kf
            JOIN projects p ON kf.project_id = p.id
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert knowledge chunks for their project" ON knowledge_chunks
    FOR INSERT WITH CHECK (
        knowledge_file_id IN (
            SELECT kf.id FROM knowledge_files kf
            JOIN projects p ON kf.project_id = p.id
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

-- Conversation contexts policies
CREATE POLICY "Users can view conversation contexts for their project" ON conversation_contexts
    FOR SELECT USING (
        conversation_id IN (
            SELECT c.id FROM conversations c
            JOIN projects p ON c.project_id = p.id
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert conversation contexts for their project" ON conversation_contexts
    FOR INSERT WITH CHECK (
        conversation_id IN (
            SELECT c.id FROM conversations c
            JOIN projects p ON c.project_id = p.id
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

-- Agent knowledge access policies
CREATE POLICY "Users can view agent knowledge access for their project" ON agent_knowledge_access
    FOR SELECT USING (
        agent_id IN (
            SELECT a.id FROM ai_specialists a
            JOIN projects p ON a.project_id = p.id
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert agent knowledge access for their project" ON agent_knowledge_access
    FOR INSERT WITH CHECK (
        agent_id IN (
            SELECT a.id FROM ai_specialists a
            JOIN projects p ON a.project_id = p.id
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

-- Conversation summaries policies
CREATE POLICY "Users can view conversation summaries for their project" ON conversation_summaries
    FOR SELECT USING (
        conversation_id IN (
            SELECT c.id FROM conversations c
            JOIN projects p ON c.project_id = p.id
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert conversation summaries for their project" ON conversation_summaries
    FOR INSERT WITH CHECK (
        conversation_id IN (
            SELECT c.id FROM conversations c
            JOIN projects p ON c.project_id = p.id
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

-- Cross agent references policies
CREATE POLICY "Users can view cross agent references for their project" ON cross_agent_references
    FOR SELECT USING (
        source_conversation_id IN (
            SELECT c.id FROM conversations c
            JOIN projects p ON c.project_id = p.id
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert cross agent references for their project" ON cross_agent_references
    FOR INSERT WITH CHECK (
        source_conversation_id IN (
            SELECT c.id FROM conversations c
            JOIN projects p ON c.project_id = p.id
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

-- 11. Create functions for RAG operations
CREATE OR REPLACE FUNCTION search_knowledge_chunks(
    query_embedding VECTOR(1536),
    project_id_param UUID,
    similarity_threshold FLOAT DEFAULT 0.7,
    max_results INTEGER DEFAULT 10
)
RETURNS TABLE (
    chunk_id UUID,
    knowledge_file_id UUID,
    content TEXT,
    similarity FLOAT,
    metadata JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        kc.id,
        kc.knowledge_file_id,
        kc.content,
        1 - (kc.embedding <=> query_embedding) as similarity,
        kc.metadata
    FROM knowledge_chunks kc
    JOIN knowledge_files kf ON kc.knowledge_file_id = kf.id
    WHERE kf.project_id = project_id_param
    AND 1 - (kc.embedding <=> query_embedding) > similarity_threshold
    ORDER BY kc.embedding <=> query_embedding
    LIMIT max_results;
END;
$$ LANGUAGE plpgsql;

-- 12. Create function for cross-agent knowledge retrieval
CREATE OR REPLACE FUNCTION get_cross_agent_insights(
    current_agent_id UUID,
    project_id_param UUID,
    context_types TEXT[] DEFAULT ARRAY['insight', 'constraint', 'requirement', 'decision'],
    max_results INTEGER DEFAULT 5
)
RETURNS TABLE (
    reference_id UUID,
    source_agent_name TEXT,
    content TEXT,
    reference_type TEXT,
    relevance_score FLOAT,
    created_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        car.id,
        a.name,
        car.content,
        car.reference_type,
        car.relevance_score,
        car.created_at
    FROM cross_agent_references car
    JOIN conversations c ON car.source_conversation_id = c.id
    JOIN ai_specialists a ON c.specialist_id = a.id
    WHERE c.project_id = project_id_param
    AND a.id != current_agent_id
    AND car.reference_type = ANY(context_types)
    ORDER BY car.relevance_score DESC, car.created_at DESC
    LIMIT max_results;
END;
$$ LANGUAGE plpgsql;

-- 13. Create function for conversation context assembly
CREATE OR REPLACE FUNCTION assemble_conversation_context(
    conversation_id_param UUID,
    max_tokens INTEGER DEFAULT 4000
)
RETURNS TABLE (
    context_type TEXT,
    content TEXT,
    priority INTEGER
) AS $$
BEGIN
    -- Recent messages (highest priority)
    RETURN QUERY
    SELECT
        'recent_messages'::TEXT,
        string_agg(m.content, E'\n' ORDER BY m.created_at DESC),
        1 as priority
    FROM messages m
    WHERE m.conversation_id = conversation_id_param
    ORDER BY m.created_at DESC
    LIMIT 10;

    -- Key insights from summaries
    RETURN QUERY
    SELECT
        'key_insights'::TEXT,
        cs.content,
        2 as priority
    FROM conversation_summaries cs
    WHERE cs.conversation_id = conversation_id_param
    AND cs.summary_type = 'key_insights';

    -- Cross-agent references
    RETURN QUERY
    SELECT
        'cross_agent_insights'::TEXT,
        car.content,
        3 as priority
    FROM cross_agent_references car
    WHERE car.source_conversation_id = conversation_id_param
    ORDER BY car.relevance_score DESC
    LIMIT 3;
END;
$$ LANGUAGE plpgsql;

