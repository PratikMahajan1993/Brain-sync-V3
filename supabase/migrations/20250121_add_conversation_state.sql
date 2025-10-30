-- Add conversation_state column to qna_bootstrap_sessions
ALTER TABLE qna_bootstrap_sessions
ADD COLUMN conversation_state TEXT DEFAULT 'general_chat'
CHECK (conversation_state IN ('general_chat', 'information_gathering', 'ready_to_proceed'));

-- Update existing sessions to have general_chat state
UPDATE qna_bootstrap_sessions
SET conversation_state = 'general_chat'
WHERE conversation_state IS NULL;






