-- Create RAG Testing Tables
-- Tables for storing test results and query library

-- Table for storing RAG test execution results
CREATE TABLE IF NOT EXISTS rag_test_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,
  query_category TEXT NOT NULL,
  query_subcategory TEXT,
  test_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  strategy_results JSONB NOT NULL,
  ai_comparison_analysis JSONB NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table for storing user-customizable query library
CREATE TABLE IF NOT EXISTS rag_query_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT,
  is_predefined BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_rag_test_results_project_id ON rag_test_results(project_id);
CREATE INDEX IF NOT EXISTS idx_rag_test_results_test_timestamp ON rag_test_results(test_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_rag_test_results_query_category ON rag_test_results(query_category);

CREATE INDEX IF NOT EXISTS idx_rag_query_library_project_id ON rag_query_library(project_id);
CREATE INDEX IF NOT EXISTS idx_rag_query_library_category ON rag_query_library(category);
CREATE INDEX IF NOT EXISTS idx_rag_query_library_is_predefined ON rag_query_library(is_predefined);

-- Enable Row Level Security
ALTER TABLE rag_test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE rag_query_library ENABLE ROW LEVEL SECURITY;

-- RLS Policies for rag_test_results
-- Users can view their own project's test results
CREATE POLICY "Users can view rag_test_results for their projects"
  ON rag_test_results
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = rag_test_results.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Users can insert test results for their own projects
CREATE POLICY "Users can insert rag_test_results for their projects"
  ON rag_test_results
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = rag_test_results.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Users can delete their own test results
CREATE POLICY "Users can delete rag_test_results for their projects"
  ON rag_test_results
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = rag_test_results.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- RLS Policies for rag_query_library
-- Users can view queries for their projects
CREATE POLICY "Users can view rag_query_library for their projects"
  ON rag_query_library
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = rag_query_library.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Users can insert queries for their projects
CREATE POLICY "Users can insert rag_query_library for their projects"
  ON rag_query_library
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = rag_query_library.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Users can update queries for their projects
CREATE POLICY "Users can update rag_query_library for their projects"
  ON rag_query_library
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = rag_query_library.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Users can delete their custom queries (but not predefined ones)
CREATE POLICY "Users can delete custom queries from their projects"
  ON rag_query_library
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = rag_query_library.project_id
      AND projects.user_id = auth.uid()
    )
    AND is_predefined = FALSE
  );

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_rag_query_library_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
CREATE TRIGGER trigger_update_rag_query_library_updated_at
BEFORE UPDATE ON rag_query_library
FOR EACH ROW
EXECUTE FUNCTION update_rag_query_library_updated_at();

