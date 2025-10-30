-- Update conversation_state constraint to include all new states
-- Drop the old constraint
ALTER TABLE qna_bootstrap_sessions
DROP CONSTRAINT IF EXISTS qna_bootstrap_sessions_conversation_state_check;

-- Add new constraint with expanded states
ALTER TABLE qna_bootstrap_sessions
ADD CONSTRAINT qna_bootstrap_sessions_conversation_state_check
CHECK (conversation_state IN (
  'greeting',
  'exploring_idea',
  'gathering_basics',
  'defining_features',
  'identifying_audience',
  'technical_discussion',
  'suggesting_structure',
  'confirming_completeness',
  'ready_for_blueprint',
  -- Legacy states for backward compatibility
  'general_chat',
  'information_gathering',
  'ready_to_proceed'
));

-- Update existing sessions with old states to new states
UPDATE qna_bootstrap_sessions
SET conversation_state = 'greeting'
WHERE conversation_state = 'general_chat';

UPDATE qna_bootstrap_sessions
SET conversation_state = 'gathering_basics'
WHERE conversation_state = 'information_gathering';

UPDATE qna_bootstrap_sessions
SET conversation_state = 'ready_for_blueprint'
WHERE conversation_state = 'ready_to_proceed';


