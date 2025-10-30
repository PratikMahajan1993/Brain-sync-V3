-- Enable RLS on Q&A Bootstrap tables
ALTER TABLE qna_bootstrap_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chunk_review_sessions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own sessions" ON qna_bootstrap_sessions;
DROP POLICY IF EXISTS "Users can create own sessions" ON qna_bootstrap_sessions;
DROP POLICY IF EXISTS "Users can update own sessions" ON qna_bootstrap_sessions;
DROP POLICY IF EXISTS "Users can delete own sessions" ON qna_bootstrap_sessions;

-- Create RLS policies for qna_bootstrap_sessions
CREATE POLICY "Users can view own sessions"
  ON qna_bootstrap_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own sessions"
  ON qna_bootstrap_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sessions"
  ON qna_bootstrap_sessions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own sessions"
  ON qna_bootstrap_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- Create RLS policies for chunk_review_sessions
CREATE POLICY "Users can view own chunk review sessions"
  ON chunk_review_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own chunk review sessions"
  ON chunk_review_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own chunk review sessions"
  ON chunk_review_sessions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own chunk review sessions"
  ON chunk_review_sessions FOR DELETE
  USING (auth.uid() = user_id);






