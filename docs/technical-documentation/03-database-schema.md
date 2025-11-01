# Brain Sync - Database Schema Documentation

## Overview

Brain Sync uses Supabase (PostgreSQL) as its backend database with the pgvector extension for vector similarity search. The schema is designed to support collaborative AI brainstorming with knowledge management, multi-agent conversations, and real-time collaboration.

## Database Platform

- **Platform**: Supabase (PostgreSQL)
- **Extensions**:
  - `pgvector`: Vector similarity search
  - `uuid-ossp`: UUID generation
- **Row Level Security (RLS)**: Enabled on all tables for data access control

## Core Tables

### 1. profiles

User profile information linked to Supabase Auth.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key, references `auth.users.id` |
| username | TEXT | Unique username |
| full_name | TEXT | User's full name |
| avatar_url | TEXT | Profile picture URL |
| created_at | TIMESTAMPTZ | Account creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

**Relationships**:
- One-to-many with `projects` (via owner_id)
- One-to-many with `project_members` (via user_id)

**RLS**: Enabled - Users can view their own profile and profiles of users in their projects

### 2. projects

Core project entities for organizing work.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| name | TEXT | Project name |
| description | TEXT | Project description |
| owner_id | UUID | References `profiles.id` |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

**Relationships**:
- One-to-many with `project_members`
- One-to-many with `ai_specialists`
- One-to-many with `conversations`
- One-to-many with `knowledge_files`

**RLS**: Enabled - Users can access projects they own or are members of

### 3. project_members

Project membership and role management.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` |
| user_id | UUID | References `profiles.id` |
| role | TEXT | Role: `owner`, `team_member`, `viewer` |
| status | TEXT | Status: `active`, `pending`, `suspended` |
| invited_by | UUID | References `profiles.id` (who invited) |
| joined_at | TIMESTAMPTZ | Join timestamp |

**Relationships**:
- Many-to-one with `projects`
- Many-to-one with `profiles`

**RLS**: Currently disabled (may need review)

**Indexes**:
- `idx_project_members_status` on `status`
- Composite index on `(project_id, user_id)`

## AI Agent System

### 4. ai_specialists

AI agent definitions and configurations.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` |
| name | TEXT | Agent name (e.g., "Strategic Advisor") |
| description | TEXT | Agent description and purpose |
| provider | TEXT | AI provider: `gemini`, `openai`, `anthropic`, `custom` |
| model | TEXT | Model identifier (e.g., "gemini-2.5-flash") |
| api_key_encrypted | TEXT | Encrypted API key (optional, per-agent) |
| system_prompt | TEXT | System prompt defining agent behavior |
| is_active | BOOLEAN | Whether agent is active |
| is_default | BOOLEAN | Whether this is a default agent |
| avatar_url | TEXT | Agent avatar image URL |
| capabilities | TEXT[] | Array of agent capabilities |
| created_by | UUID | References `profiles.id` |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

**Relationships**:
- Many-to-one with `projects`
- One-to-many with `conversations`

**Default Agents**:
1. Strategic Advisor
2. Design Specialist
3. Technical Architect
4. Research Analyst

**RLS**: Enabled - Users can access agents for their projects

### 5. conversations

AI agent conversation threads.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` |
| specialist_id | UUID | References `ai_specialists.id` |
| title | TEXT | Conversation title |
| is_active | BOOLEAN | Whether conversation is active |
| created_by | UUID | References `profiles.id` |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |
| context_window_size | INTEGER | Max tokens for context (default: 4000) |
| total_messages | INTEGER | Total message count |
| last_activity_at | TIMESTAMPTZ | Last activity timestamp |
| conversation_metadata | JSONB | Additional conversation metadata |

**Relationships**:
- Many-to-one with `projects`
- Many-to-one with `ai_specialists`
- One-to-many with `messages`

**Indexes**:
- `idx_conversations_agent_project` on `(specialist_id, project_id)`
- `idx_conversations_last_activity` on `last_activity_at DESC`

**RLS**: Enabled - Users can access conversations for their projects

### 6. messages

Individual messages within conversations.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| conversation_id | UUID | References `conversations.id` |
| sender_id | UUID | References `profiles.id` (user) |
| specialist_id | UUID | References `ai_specialists.id` (AI agent) |
| content | TEXT | Message content |
| message_type | TEXT | Type: `user`, `ai`, `system` |
| metadata | JSONB | Additional message metadata |
| created_at | TIMESTAMPTZ | Creation timestamp |
| token_count | INTEGER | Estimated token count |
| context_sources | JSONB | RAG context sources used |
| cross_agent_references | JSONB | References to other agents |
| knowledge_references | JSONB | References to knowledge files/chunks |

**Relationships**:
- Many-to-one with `conversations`
- Many-to-one with `profiles` (sender)
- Many-to-one with `ai_specialists` (AI agent)

**Indexes**:
- `idx_messages_conversation_created` on `(conversation_id, created_at DESC)`
- `idx_messages_specialist` on `specialist_id`

**RLS**: Enabled - Users can access messages in their project conversations

## Knowledge Management System

### 7. knowledge_files

Project knowledge base files.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` |
| title | TEXT | File title |
| content | TEXT | Full file content |
| file_type | TEXT | File type (e.g., "markdown", "text") |
| file_size | INTEGER | File size in bytes |
| embedding | VECTOR(3072) | File-level embedding vector |
| embedding_model | TEXT | Embedding model used (default: "gemini-embedding-001") |
| embedding_dimensions | INTEGER | Embedding dimensions (default: 3072) |
| metadata | JSONB | Additional file metadata |
| created_by | UUID | References `profiles.id` |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |
| file_path | TEXT | Original file path |
| file_hash | TEXT | File hash for deduplication |
| processing_status | TEXT | Status: `pending`, `processing`, `completed`, `failed` |
| chunk_count | INTEGER | Number of chunks created |
| tags | TEXT[] | File tags for categorization |
| summary | TEXT | AI-generated file summary |
| last_accessed_at | TIMESTAMPTZ | Last access timestamp |
| simhash | BIGINT | SimHash for near-duplicate detection |
| duplicate_of | UUID | References `knowledge_files.id` (if duplicate) |
| version | INTEGER | File version number |
| version_parent | UUID | References `knowledge_files.id` (parent version) |

**Relationships**:
- Many-to-one with `projects`
- One-to-many with `knowledge_chunks`

**Indexes**:
- `idx_knowledge_files_simhash` on `simhash`
- `idx_knowledge_files_file_hash` on `file_hash`
- Vector index on `embedding` (IVFFlat)

**RLS**: Enabled - Users can access knowledge files for their projects

### 8. knowledge_chunks

Chunked content from knowledge files for granular search.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| knowledge_file_id | UUID | References `knowledge_files.id` |
| chunk_index | INTEGER | Chunk order within file |
| content | TEXT | Chunk content |
| embedding | VECTOR(3072) | Full embedding vector (3072 dimensions) |
| embedding_small | VECTOR(1024) | Small embedding for fast ANN search (1024 dimensions) |
| metadata | JSONB | Chunk metadata (title, section, etc.) |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

**Relationships**:
- Many-to-one with `knowledge_files`

**Indexes**:
- `idx_knowledge_chunks_embedding` on `embedding` (IVFFlat vector index)
- `idx_knowledge_chunks_file_id` on `knowledge_file_id`
- `idx_knowledge_chunks_created_at` on `created_at DESC`

**RLS**: Enabled - Users can access chunks for their project files

### 9. knowledge_file_dedup_history

Deduplication history tracking.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| original_file_id | UUID | References `knowledge_files.id` |
| duplicate_file_id | UUID | References `knowledge_files.id` |
| similarity_score | FLOAT | Similarity score (0-1) |
| dedup_method | TEXT | Method: `exact_hash`, `simhash`, `semantic` |
| action_taken | TEXT | Action: `merged`, `marked_duplicate`, `version_created` |
| merged_content | TEXT | Merged content (if applicable) |
| created_at | TIMESTAMPTZ | Creation timestamp |

**Relationships**:
- Many-to-one with `knowledge_files` (original)
- Many-to-one with `knowledge_files` (duplicate)

## Cross-Agent Communication

### 10. cross_agent_references

References between agent conversations for knowledge sharing.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| source_conversation_id | UUID | References `conversations.id` (source) |
| target_conversation_id | UUID | References `conversations.id` (target) |
| reference_type | TEXT | Type: `insight`, `constraint`, `requirement`, `decision` |
| content | TEXT | Reference content |
| relevance_score | FLOAT | Relevance score (0-1) |
| created_at | TIMESTAMPTZ | Creation timestamp |

**Relationships**:
- Many-to-one with `conversations` (source)
- Many-to-one with `conversations` (target)

**Indexes**:
- `idx_cross_agent_references_source` on `source_conversation_id`
- `idx_cross_agent_references_target` on `target_conversation_id`
- `idx_cross_agent_references_relevance` on `relevance_score DESC`

**RLS**: Enabled - Users can access references in their project conversations

### 11. conversation_contexts

Context assembly for AI agents.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| conversation_id | UUID | References `conversations.id` |
| context_type | TEXT | Type: `knowledge`, `cross_agent`, `project`, `user_preference` |
| source_agent_id | UUID | References `ai_specialists.id` (optional) |
| source_conversation_id | UUID | References `conversations.id` (optional) |
| content | TEXT | Context content |
| relevance_score | FLOAT | Relevance score (0-1) |
| metadata | JSONB | Additional context metadata |
| created_at | TIMESTAMPTZ | Creation timestamp |

**Relationships**:
- Many-to-one with `conversations`
- Many-to-one with `ai_specialists` (optional)

**Indexes**:
- `idx_conversation_contexts_conversation` on `conversation_id`
- `idx_conversation_contexts_type` on `context_type`
- `idx_conversation_contexts_relevance` on `relevance_score DESC`

**RLS**: Enabled - Users can access contexts for their conversations

### 12. conversation_summaries

Conversation summaries for context window management.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| conversation_id | UUID | References `conversations.id` |
| summary_type | TEXT | Type: `recent`, `key_insights`, `decisions`, `action_items` |
| content | TEXT | Summary content |
| message_count | INTEGER | Number of messages summarized |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

**Relationships**:
- Many-to-one with `conversations`

**Indexes**:
- `idx_conversation_summaries_conversation` on `conversation_id`
- `idx_conversation_summaries_type` on `summary_type`

**RLS**: Enabled - Users can access summaries for their conversations

### 13. agent_knowledge_access

Track which agents access which knowledge files.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| agent_id | UUID | References `ai_specialists.id` |
| knowledge_file_id | UUID | References `knowledge_files.id` |
| access_count | INTEGER | Number of accesses |
| last_accessed_at | TIMESTAMPTZ | Last access timestamp |
| relevance_score | FLOAT | Relevance score (0-1) |
| created_at | TIMESTAMPTZ | Creation timestamp |

**Relationships**:
- Many-to-one with `ai_specialists`
- Many-to-one with `knowledge_files`

**Unique Constraint**: `(agent_id, knowledge_file_id)`

**Indexes**:
- `idx_agent_knowledge_access_agent` on `agent_id`
- `idx_agent_knowledge_access_knowledge` on `knowledge_file_id`
- `idx_agent_knowledge_access_relevance` on `relevance_score DESC`

**RLS**: Enabled - Users can access agent knowledge access for their projects

## Synapse System

### 14. synapse_actions

Synapse agent actions and suggestions.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` |
| action_type | TEXT | Type: `merge`, `create`, `update`, `link`, `insight` |
| title | TEXT | Action title |
| description | TEXT | Action description |
| confidence_score | FLOAT | Confidence score (0-1) |
| status | TEXT | Status: `pending`, `approved`, `rejected`, `completed` |
| action_data | JSONB | Action-specific data |
| created_at | TIMESTAMPTZ | Creation timestamp |

**Relationships**:
- Many-to-one with `projects`

**RLS**: Enabled - Users can access actions for their projects

### 15. synapse_suggestions

Synapse suggestions and recommendations.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` |
| conversation_id | UUID | References `conversations.id` (optional) |
| suggestion_type | TEXT | Suggestion type |
| title | TEXT | Suggestion title |
| description | TEXT | Suggestion description |
| action_data | JSONB | Suggestion-specific data |
| is_applied | BOOLEAN | Whether suggestion was applied |
| created_at | TIMESTAMPTZ | Creation timestamp |

**Relationships**:
- Many-to-one with `projects`
- Many-to-one with `conversations` (optional)

**RLS**: Enabled - Users can access suggestions for their projects

### 16. synapse_insights

Insights from conversation analysis.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` |
| insight_type | TEXT | Type: `knowledge_gap`, `conflict`, `suggestion`, `pattern` |
| source_conversations | UUID[] | Array of conversation IDs |
| content | TEXT | Insight content |
| priority | TEXT | Priority level |
| status | TEXT | Status: `pending`, `reviewed`, `implemented`, `dismissed` |
| suggested_action | JSONB | Suggested action data |
| created_at | TIMESTAMPTZ | Creation timestamp |

**Relationships**:
- Many-to-one with `projects`

**RLS**: Enabled - Users can access insights for their projects

## Project Management

### 17. project_settings

Project configuration and settings.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` (unique) |
| allow_member_invites | BOOLEAN | Allow member invitations |
| require_approval_for_joins | BOOLEAN | Require approval for joins |
| allow_google_integration | BOOLEAN | Allow Google integrations |
| canvas_snapshot_public | BOOLEAN | Public canvas snapshots |
| max_team_members | INTEGER | Max team members (default: 50) |
| max_viewers | INTEGER | Max viewers (default: 100) |
| mission_statement | TEXT | Project mission statement |
| high_level_goals | TEXT[] | Array of high-level goals |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

**Relationships**:
- One-to-one with `projects`

**Indexes**:
- `idx_project_settings_project_id` on `project_id`

**RLS**: Enabled - Users can view settings for their projects, owners can manage

### 18. project_invitations

Project invitation system.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` |
| email | TEXT | Invitee email |
| role | TEXT | Role: `owner`, `team_member`, `viewer` |
| invited_by | UUID | References `profiles.id` |
| token | TEXT | Unique invitation token |
| expires_at | TIMESTAMPTZ | Expiration timestamp |
| status | TEXT | Status: `pending`, `accepted`, `declined`, `expired` |
| message | TEXT | Invitation message |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

**Relationships**:
- Many-to-one with `projects`
- Many-to-one with `profiles` (invited_by)

**Indexes**:
- `idx_project_invitations_project_id` on `project_id`
- `idx_project_invitations_email` on `email`
- `idx_project_invitations_token` on `token` (unique)
- `idx_project_invitations_status` on `status`

**RLS**: Enabled - Users can view invitations for their projects, owners can manage

### 19. google_integrations

Google account integrations.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | References `profiles.id` |
| project_id | UUID | References `projects.id` (optional) |
| provider | TEXT | Provider (default: "google") |
| access_token | TEXT | OAuth access token |
| refresh_token | TEXT | OAuth refresh token |
| scope | TEXT[] | OAuth scopes |
| expires_at | TIMESTAMPTZ | Token expiration |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

**Relationships**:
- Many-to-one with `profiles`
- Many-to-one with `projects` (optional)

**Indexes**:
- `idx_google_integrations_user_id` on `user_id`
- `idx_google_integrations_project_id` on `project_id`

**RLS**: Enabled - Users can manage their own integrations

## Knowledge Graph (Advanced)

### 20. knowledge_entities

Entities extracted from knowledge chunks.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` |
| name | TEXT | Entity name |
| normalized_name | TEXT | Normalized name (lowercase, no spaces) |
| entity_type | TEXT | Type: `concept`, `person`, `technology`, `process`, `organization`, `tool`, `methodology` |
| description | TEXT | Entity description |
| context | TEXT | Brief context |
| first_seen_in_file_id | UUID | References `knowledge_files.id` |
| occurrence_count | INTEGER | Frequency count |
| importance_score | FLOAT | Importance score (0-1) |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

**Unique Constraint**: `(project_id, normalized_name)`

**RLS**: Enabled - Users can access entities for their projects

### 21. knowledge_relationships

Relationships between entities.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` |
| from_entity_id | UUID | References `knowledge_entities.id` |
| to_entity_id | UUID | References `knowledge_entities.id` |
| relationship_type | TEXT | Type: `depends_on`, `relates_to`, `part_of`, `implements`, `uses`, `extends`, `contains`, `requires`, `produces`, `influences` |
| strength | FLOAT | Relationship strength (0-1) |
| context | TEXT | Context where relationship was identified |
| source_chunk_id | UUID | References `knowledge_chunks.id` |
| source_file_id | UUID | References `knowledge_files.id` |
| is_bidirectional | BOOLEAN | Whether relationship is bidirectional |
| created_at | TIMESTAMPTZ | Creation timestamp |

**Unique Constraint**: `(from_entity_id, to_entity_id, relationship_type)`

**RLS**: Enabled - Users can access relationships for their projects

## Bootstrap System

### 22. project_bootstrap_sessions

Project bootstrap/onboarding sessions.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | References `auth.users.id` |
| session_status | TEXT | Status: `in_progress`, `completed`, `abandoned` |
| current_step | INTEGER | Current step (1-6) |
| initial_prompt | TEXT | User's initial prompt |
| project_name | TEXT | Project name (Step 2) |
| project_description | TEXT | Project description (Step 2) |
| mission_statement | TEXT | Mission statement (Step 2) |
| high_level_goals | TEXT[] | High-level goals (Step 2) |
| knowledge_files_data | JSONB | Knowledge file templates (Step 3) |
| knowledge_file_content_data | JSONB | Knowledge file content (Step 4) |
| ai_agents_data | JSONB | AI agents configuration (Step 5) |
| final_review_data | JSONB | Final review data (Step 6) |
| gemini_initial_analysis | JSONB | Gemini analysis results |
| gemini_interaction_log | JSONB | Interaction log |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |
| completed_at | TIMESTAMPTZ | Completion timestamp |
| abandoned_at | TIMESTAMPTZ | Abandonment timestamp |

**Relationships**:
- Many-to-one with `auth.users`

**Indexes**:
- `idx_project_bootstrap_sessions_user_id` on `user_id`
- `idx_project_bootstrap_sessions_status` on `session_status`
- `idx_project_bootstrap_sessions_created_at` on `created_at`

**RLS**: Enabled - Users can access their own bootstrap sessions

## Vector Indexes

### Embedding Indexes

**knowledge_chunks.embedding**:
- Type: IVFFlat
- Dimensions: 3072
- Lists: 100
- Operator Class: `vector_cosine_ops`

**knowledge_chunks.embedding_small**:
- Type: IVFFlat (if indexed)
- Dimensions: 1024
- Purpose: Fast ANN search

**knowledge_files.embedding**:
- Type: IVFFlat
- Dimensions: 3072
- Purpose: File-level semantic search

## Database Functions (RPC)

### Knowledge Search Functions

1. **`search_knowledge_chunks`**
   - Input: query_embedding (VECTOR), project_id, similarity_threshold, max_results
   - Output: chunk_id, knowledge_file_id, content, similarity, metadata
   - Purpose: Vector similarity search on chunks

2. **`search_knowledge_files_hybrid`**
   - Input: query_embedding, query_embedding_small, project_id, thresholds
   - Output: File-level hybrid search results
   - Purpose: File-level semantic + keyword search

3. **`search_knowledge_hybrid_optimized`**
   - Input: query_text, query_embedding_small, project_id, weights, thresholds
   - Output: Chunk-level optimized hybrid results
   - Purpose: Fast chunk-level search with ANN

4. **`search_knowledge_hybrid_advanced`**
   - Input: query_text, full + small embeddings, project_id, weights, thresholds
   - Output: Advanced hybrid search with detailed scoring
   - Purpose: Most accurate chunk-level search

### Context Assembly Functions

1. **`get_conversation_context`**
   - Input: conversation_id
   - Output: Context for AI agents
   - Purpose: Assemble conversation context

2. **`get_cross_agent_insights`**
   - Input: current_agent_id, project_id, context_types, max_results
   - Output: Cross-agent insights
   - Purpose: Retrieve insights from other agents

### Utility Functions

1. **`get_projects_for_user`**
   - Input: user_id
   - Output: User's projects
   - Purpose: Get all projects for a user

2. **`get_user_email_by_id`**
   - Input: user_id
   - Output: User email
   - Purpose: Get user email from auth.users

## Row Level Security (RLS)

### RLS Principles

1. **Project-Based Access**: All data access is scoped to projects
2. **Membership-Based**: Users can only access data for projects they're members of
3. **Owner Privileges**: Project owners have additional management privileges

### RLS Policies Pattern

Most tables follow this pattern:
- **SELECT**: Users can view data for their projects
- **INSERT**: Users can insert data for their projects
- **UPDATE**: Users can update data they created (or owners for project-level data)
- **DELETE**: Users can delete data they created (or owners for project-level data)

## Data Integrity

### Foreign Key Constraints
- All foreign keys use `ON DELETE CASCADE` or `ON DELETE SET NULL` as appropriate
- Referential integrity maintained across all relationships

### Unique Constraints
- `profiles.username`: Unique
- `knowledge_files.file_hash`: Unique (for exact duplicate detection)
- `knowledge_entities(project_id, normalized_name)`: Unique per project
- `agent_knowledge_access(agent_id, knowledge_file_id)`: Unique combination

## Performance Considerations

### Indexes
- Primary indexes on all foreign keys
- Composite indexes for common query patterns
- Vector indexes (IVFFlat) for similarity search
- Text search indexes for keyword matching

### Query Optimization
- Use appropriate search functions for use case
- Leverage vector indexes for semantic search
- Cache frequently accessed data
- Batch operations where possible

## Security

### API Key Storage
- Agent API keys stored encrypted in `ai_specialists.api_key_encrypted`
- Default API keys stored in Supabase secrets
- Encryption handled client-side

### Data Protection
- All tables have RLS enabled
- Sensitive data encrypted at rest
- HTTPS enforced for all connections







