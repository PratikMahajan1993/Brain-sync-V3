-- Fix content_tsvector to be auto-generated
-- This ensures the tsvector is automatically updated when content changes

-- Drop the existing column
ALTER TABLE knowledge_chunks
DROP COLUMN IF EXISTS content_tsvector;

-- Add it back as a generated column
ALTER TABLE knowledge_chunks
ADD COLUMN content_tsvector tsvector
GENERATED ALWAYS AS (to_tsvector('english', coalesce(content, ''))) STORED;

-- Create GIN index for fast full-text search
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_content_tsvector
ON knowledge_chunks USING GIN(content_tsvector);

-- Also fix knowledge_files if needed
ALTER TABLE knowledge_files
DROP COLUMN IF EXISTS content_tsvector;

ALTER TABLE knowledge_files
ADD COLUMN content_tsvector tsvector
GENERATED ALWAYS AS (
  to_tsvector('english',
    coalesce(title, '') || ' ' ||
    coalesce(summary, '') || ' ' ||
    coalesce(content, '')
  )
) STORED;

CREATE INDEX IF NOT EXISTS idx_knowledge_files_content_tsvector
ON knowledge_files USING GIN(content_tsvector);


