-- Add Content Deduplication Support
-- This migration adds columns and functions for multi-level content deduplication

-- Add deduplication tracking columns
ALTER TABLE knowledge_files
ADD COLUMN IF NOT EXISTS simhash BIGINT,
ADD COLUMN IF NOT EXISTS duplicate_of UUID REFERENCES knowledge_files(id),
ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS version_parent UUID REFERENCES knowledge_files(id);

-- Create index for fast duplicate detection
CREATE INDEX IF NOT EXISTS idx_knowledge_files_simhash ON knowledge_files(simhash);
CREATE INDEX IF NOT EXISTS idx_knowledge_files_file_hash ON knowledge_files(file_hash);

-- Create deduplication history table
CREATE TABLE IF NOT EXISTS knowledge_file_dedup_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_file_id UUID REFERENCES knowledge_files(id) ON DELETE CASCADE,
    duplicate_file_id UUID REFERENCES knowledge_files(id) ON DELETE CASCADE,
    similarity_score FLOAT NOT NULL,
    dedup_method TEXT CHECK (dedup_method IN ('exact_hash', 'simhash', 'semantic')),
    action_taken TEXT CHECK (action_taken IN ('merged', 'marked_duplicate', 'version_created')),
    merged_content TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create semantic duplicate detection function
CREATE OR REPLACE FUNCTION find_similar_files_semantic(
    query_embedding VECTOR(3072),
    project_id_param UUID,
    similarity_threshold FLOAT DEFAULT 0.95,
    max_results INTEGER DEFAULT 10
)
RETURNS TABLE (
    id UUID,
    title TEXT,
    similarity FLOAT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        kf.id,
        kf.title,
        1 - (kf.embedding <=> query_embedding) as similarity
    FROM knowledge_files kf
    WHERE kf.project_id = project_id_param
        AND 1 - (kf.embedding <=> query_embedding) > similarity_threshold
    ORDER BY kf.embedding <=> query_embedding
    LIMIT max_results;
END;
$$ LANGUAGE plpgsql;
