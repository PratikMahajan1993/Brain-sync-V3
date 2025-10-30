-- Add usage_guidelines column to ai_specialists table
ALTER TABLE ai_specialists
ADD COLUMN IF NOT EXISTS usage_guidelines TEXT;

COMMENT ON COLUMN ai_specialists.usage_guidelines IS 'Detailed guidelines on how to use this AI specialist effectively';




