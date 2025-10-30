# Supabase Project Current State

## Project Overview
- **Project URL**: https://sawgfyqiibabenishnve.supabase.co
- **Status**: Active with 1 project and 2 users
- **Extensions**: pgvector (for embeddings), uuid-ossp

## Database Schema

### Core Tables

#### 1. **profiles** (2 rows)
- **Purpose**: User profile information
- **Columns**: id (uuid), username (text), full_name (text), avatar_url (text), created_at, updated_at
- **RLS**: Enabled
- **Foreign Keys**: id → auth.users.id

#### 2. **projects** (1 row)
- **Purpose**: Project management
- **Columns**: id (uuid), name (text), description (text), owner_id (uuid), created_at, updated_at
- **RLS**: Enabled
- **Foreign Keys**: owner_id → profiles.id

#### 3. **project_members** (2 rows)
- **Purpose**: Project membership and roles
- **Columns**: id, project_id, user_id, role (owner/team_member/viewer), joined_at, status (active/pending/suspended), invited_by
- **RLS**: Disabled
- **Foreign Keys**: project_id → projects.id, user_id → profiles.id, invited_by → profiles.id

### AI Agent System

#### 4. **ai_specialists** (4 rows)
- **Purpose**: AI agent definitions and configurations
- **Columns**: id, project_id, name, description, provider (gemini/openai/anthropic/custom), model, api_key_encrypted, system_prompt, is_active, is_default, avatar_url, capabilities (text[]), created_by, created_at, updated_at
- **RLS**: Enabled
- **Default Agents**: Strategic Advisor, Design Specialist, Technical Architect, Research Analyst

#### 5. **conversations** (2 rows)
- **Purpose**: AI agent conversation management
- **Columns**: id, project_id, specialist_id, title, is_active, created_by, created_at, updated_at, context_window_size, total_messages, last_activity_at, conversation_metadata (jsonb)
- **RLS**: Enabled

#### 6. **messages** (4 rows)
- **Purpose**: Individual messages in conversations
- **Columns**: id, conversation_id, sender_id, specialist_id, content, message_type (user/ai/system), metadata (jsonb), created_at, token_count, context_sources (jsonb), cross_agent_references (jsonb), knowledge_references (jsonb)
- **RLS**: Enabled

### Knowledge Management System

#### 7. **knowledge_files** (0 rows)
- **Purpose**: Project knowledge base files
- **Columns**: id, project_id, title, content, file_type, file_size, embedding (vector), metadata (jsonb), created_by, created_at, updated_at, file_path, file_hash, processing_status, chunk_count, embedding_model, embedding_dimensions, tags (text[]), summary, last_accessed_at
- **RLS**: Enabled
- **Vector Support**: pgvector for semantic search

#### 8. **knowledge_chunks** (0 rows)
- **Purpose**: Chunked content from knowledge files for better search
- **Columns**: id, knowledge_file_id, chunk_index, content, embedding (vector), metadata (jsonb), created_at, updated_at
- **RLS**: Enabled

### Cross-Agent Communication

#### 9. **cross_agent_requests** (0 rows)
- **Purpose**: Agent-to-agent communication requests
- **Columns**: id, source_conversation_id, target_agent_id, request_content, response_content, status (pending/processing/completed/failed), created_at, completed_at
- **RLS**: Enabled

#### 10. **cross_agent_references** (0 rows)
- **Purpose**: References between agent conversations
- **Columns**: id, source_conversation_id, target_conversation_id, reference_type (insight/constraint/requirement/decision), content, relevance_score, created_at
- **RLS**: Enabled

### Context and Analysis

#### 11. **conversation_contexts** (0 rows)
- **Purpose**: Context assembly for AI agents
- **Columns**: id, conversation_id, context_type (knowledge/cross_agent/project/user_preference), source_agent_id, source_conversation_id, content, relevance_score, metadata (jsonb), created_at
- **RLS**: Enabled

#### 12. **conversation_summaries** (0 rows)
- **Purpose**: Conversation summaries and insights
- **Columns**: id, conversation_id, summary_type (recent/key_insights/decisions/action_items), content, message_count, created_at, updated_at
- **RLS**: Enabled

#### 13. **agent_knowledge_access** (0 rows)
- **Purpose**: Track agent access to knowledge files
- **Columns**: id, agent_id, knowledge_file_id, access_count, last_accessed_at, relevance_score, created_at
- **RLS**: Enabled

### Synapse System (Partially Implemented)

#### 14. **synapse_suggestions** (0 rows)
- **Purpose**: Synapse AI suggestions and actions
- **Columns**: id, project_id, conversation_id, suggestion_type, title, description, action_data (jsonb), is_applied, created_at
- **RLS**: Enabled

#### 15. **synapse_insights** (0 rows)
- **Purpose**: Insights from conversation analysis
- **Columns**: id, project_id, insight_type (knowledge_gap/conflict/suggestion/pattern), source_conversations (uuid[]), content, priority, status (pending/reviewed/implemented/dismissed), suggested_action (jsonb), created_at
- **RLS**: Enabled

### Project Management

#### 16. **project_settings** (1 row)
- **Purpose**: Project configuration and settings
- **Columns**: id, project_id (unique), allow_member_invites, require_approval_for_joins, allow_google_integration, canvas_snapshot_public, max_team_members, max_viewers, mission_statement, high_level_goals (text[]), created_at, updated_at
- **RLS**: Enabled

#### 17. **project_invitations** (0 rows)
- **Purpose**: Project invitation system
- **Columns**: id, project_id, email, role, invited_by, token (unique), expires_at, status (pending/accepted/declined/expired), message, created_at, updated_at
- **RLS**: Enabled

#### 18. **google_integrations** (0 rows)
- **Purpose**: Google account integrations
- **Columns**: id, user_id, project_id, provider, access_token, refresh_token, scope (text[]), expires_at, created_at, updated_at
- **RLS**: Enabled

### Canvas System

#### 19. **canvas_elements** (0 rows)
- **Purpose**: Canvas elements for visual collaboration
- **Columns**: id, project_id, element_type (text/image/shape/note/diagram), position_x, position_y, width, height, content, style (jsonb), metadata (jsonb), created_by, created_at, updated_at
- **RLS**: Enabled

## RPC Functions

### Core Functions
- `get_projects_for_user(user_id)` - Get user's projects
- `get_current_user_email()` - Get current user's email
- `get_user_email_by_id(user_id)` - Get user email by ID
- `get_user_emails(user_ids[])` - Get multiple user emails

### AI Agent Functions
- `create_default_agents_for_project(project_id, created_by)` - Create default AI agents
- `get_agent_conversation_history(agent_id, project_id, limit)` - Get agent conversation history
- `increment_conversation_message_count(conversation_id)` - Update message count

### Context Assembly Functions
- `assemble_conversation_context(conversation_id)` - Assemble conversation context (multiple versions exist)
- `get_conversation_context(conversation_id)` - Get conversation context (current working version)
- `get_cross_agent_insights(project_id, context_types[], current_agent_id, max_results)` - Get cross-agent insights

### Knowledge Functions
- `match_knowledge_files(query_embedding, project_uuid, match_threshold, match_count)` - Semantic search knowledge files
- `search_knowledge_chunks(query_embedding, project_id, similarity_threshold, max_results)` - Search knowledge chunks

### Utility Functions
- `exec(sql)` - Execute arbitrary SQL (for debugging)
- `exec_sql(sql)` - Execute SQL and return JSON result

## Edge Functions

### 1. **get-api-key** (Version 3, Active)
- **Purpose**: Securely retrieve API keys from Supabase secrets
- **Supports**: Gemini, OpenAI, Anthropic providers
- **CORS**: Enabled with proper headers
- **Authentication**: JWT verification enabled

### 2. **list-secrets** (Version 1, Active)
- **Purpose**: List available secrets (for debugging)
- **Authentication**: JWT verification enabled

## Migrations Applied

### Recent Migrations (2025-01-19)
1. `add_conversation_delete_policy` - Added RLS DELETE policy for conversations
2. `add_messages_delete_policy` - Added RLS DELETE policy for messages
3. `recreate_context_function` - Fixed conversation context function
4. `fix_ambiguous_columns` - Fixed column reference issues
5. `fix_group_by_issue` - Resolved GROUP BY clause problems
6. `create_new_context_function` - Created new context assembly function

### AI Agent System Migrations
- `enhance_ai_agent_system` - Core AI agent table structure
- `enhance_ai_agent_indexes_policies` - Performance indexes and RLS policies
- `enhance_ai_agent_rls_policies` - Row Level Security policies
- `enhance_ai_agent_functions` - RPC functions for AI agents
- `update_default_agents_model` - Updated to gemini-2.5-flash

## Current Data

### Projects
- **Factory Pulse** (ID: bce296fd-7bc7-468b-a7ea-fd15cab2308e)
  - Description: "Taking Manufacturing to the next level"
  - Owner: pgeneration.mech@gmail.com
  - Created: 2025-10-18

### AI Agents (4 default agents created)
1. **Strategic Advisor** - High-level strategic thinking
2. **Design Specialist** - UI/UX design and visual thinking
3. **Technical Architect** - Technical implementation and architecture
4. **Research Analyst** - Information gathering and data analysis

### Conversations
- 2 active conversations with AI agents
- 4 messages total across conversations

## Security Configuration

### Row Level Security (RLS)
- **Enabled on**: profiles, projects, ai_specialists, conversations, messages, knowledge_files, knowledge_chunks, canvas_elements, project_settings, project_invitations, google_integrations, synapse_suggestions, synapse_insights, conversation_contexts, agent_knowledge_access, conversation_summaries, cross_agent_references, cross_agent_requests
- **Disabled on**: project_members (needs review)

### API Keys
- **Gemini API Key**: Stored in Supabase secrets as `GEMINI_API_KEY`
- **Supabase Keys**: `SUPABASE_URL` and `SUPABASE_ANON_KEY` in secrets
- **Encryption**: API keys encrypted client-side using project-specific keys

## Extensions and Features

### pgvector
- **Status**: Installed and active
- **Purpose**: Vector similarity search for embeddings
- **Models**: gemini-embedding-001 (1536 dimensions)
- **Indexes**: HNSW and IVFFlat indexes for performance

### Custom Types
- `ai_provider` - Enum for AI providers (gemini, openai, anthropic, custom)
- `message_type` - Enum for message types (user, ai, system)
- `canvas_element_type` - Enum for canvas elements (text, image, shape, note, diagram)

## Current Issues and Notes

### Known Issues
1. **Context Assembly**: Multiple versions of `assemble_conversation_context` function exist
2. **RLS on project_members**: Currently disabled, may need review
3. **Empty Tables**: Most advanced features (knowledge files, cross-agent communication) have no data yet

### Recent Fixes
1. **CORS Issues**: Fixed in get-api-key Edge Function
2. **SQL Errors**: Resolved GROUP BY and column ambiguity issues
3. **Delete Policies**: Added proper RLS DELETE policies for conversations and messages

## Next Steps for Synapse Implementation

### Required Database Changes
1. **Create synapse_actions table** - For tracking Synapse activities
2. **Enhance synapse_suggestions** - Add more detailed suggestion data
3. **Add synapse_insights table** - For conversation analysis insights
4. **Create file processing tables** - For knowledge file processing pipeline

### Required Functions
1. **File processing functions** - For analyzing uploaded files
2. **Synapse monitoring functions** - For tracking conversations and suggesting actions
3. **Knowledge merging functions** - For smart content deduplication
4. **Agent communication functions** - For @mention system

### Required Edge Functions
1. **File processing function** - For handling file uploads and analysis
2. **Synapse analysis function** - For conversation monitoring and insight generation
