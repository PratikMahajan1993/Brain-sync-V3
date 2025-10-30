-- Setup cascade deletes for Q&A Bootstrap related tables

-- If qna_bootstrap_sessions is deleted, delete chunk_review_sessions
ALTER TABLE chunk_review_sessions
  DROP CONSTRAINT IF EXISTS chunk_review_sessions_qna_session_id_fkey,
  ADD CONSTRAINT chunk_review_sessions_qna_session_id_fkey
    FOREIGN KEY (qna_session_id)
    REFERENCES qna_bootstrap_sessions(id)
    ON DELETE CASCADE;

-- If projects are deleted, clean up related Q&A sessions
-- Note: This assumes projects table exists and has proper RLS
-- Add cascade delete for any project-related Q&A sessions
-- (This would need to be adjusted based on actual project table structure)






