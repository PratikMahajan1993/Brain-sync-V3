-- Add BM25 Full-Text Search Support
-- This migration adds tsvector columns and GIN indexes for fast full-text search

-- Add tsvector column for full-text search on chunks
ALTER TABLE knowledge_chunks
ADD COLUMN IF NOT EXISTS content_tsvector tsvector
GENERATED ALWAYS AS (to_tsvector('english', content)) STORED;

-- Create GIN index for fast full-text search
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_content_tsvector
ON knowledge_chunks USING GIN(content_tsvector);

-- Add tsvector for knowledge files
ALTER TABLE knowledge_files
ADD COLUMN IF NOT EXISTS content_tsvector tsvector
GENERATED ALWAYS AS (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(content, ''))) STORED;

-- Create GIN index for files
CREATE INDEX IF NOT EXISTS idx_knowledge_files_content_tsvector
ON knowledge_files USING GIN(content_tsvector);
