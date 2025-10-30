# Supabase Functions Reference

## RPC Functions

### User Management Functions

#### `get_projects_for_user(p_user_id UUID)`
- **Purpose**: Get all projects for a specific user
- **Returns**: Project records with id, name, description, created_at, updated_at, owner_id
- **Usage**: Project selection screen, user dashboard
- **RLS**: Respects project membership

#### `get_current_user_email()`
- **Purpose**: Get current authenticated user's email
- **Returns**: Email as text
- **Usage**: User profile display, member management
- **Security**: Uses auth.uid() for user identification

#### `get_user_email_by_id(user_id UUID)`
- **Purpose**: Get user email by user ID
- **Returns**: Email as text
- **Usage**: Member management, invitations
- **Security**: No RLS (admin function)

#### `get_user_emails(user_ids UUID[])`
- **Purpose**: Get multiple user emails by IDs
- **Returns**: Array of user_id, email pairs
- **Usage**: Bulk member operations
- **Security**: No RLS (admin function)

### AI Agent Functions

#### `create_default_agents_for_project(project_id_param UUID, created_by_param UUID)`
- **Purpose**: Create 4 default AI agents for a new project
- **Creates**: Strategic Advisor, Design Specialist, Technical Architect, Research Analyst
- **Usage**: Project initialization
- **Features**:
  - Uses gemini-2.5-flash model
  - Includes system prompts and capabilities
  - Sets default avatar URLs (base64 SVG)
  - Marks as default agents

#### `get_agent_conversation_history(agent_id_param UUID, project_id_param UUID, limit_count INTEGER)`
- **Purpose**: Get conversation history for a specific agent
- **Returns**: conversation_id, title, last_message_at, message_count
- **Usage**: Agent dashboard, conversation management
- **RLS**: Respects project membership

#### `increment_conversation_message_count(conversation_id_param UUID)`
- **Purpose**: Update message count and last activity for a conversation
- **Usage**: After each message sent
- **Performance**: Optimized for frequent updates

### Context Assembly Functions

#### `get_conversation_context(conversation_id_param UUID)`
- **Purpose**: Assemble context for AI agent conversations
- **Returns**: context_type, context_content, priority
- **Current Implementation**:
  - Recent messages (last 10)
  - Simplified approach to avoid GROUP BY issues
- **Future Enhancement**: Will include knowledge files, cross-agent insights
- **Usage**: AI agent context assembly

#### `assemble_conversation_context(conversation_id_param UUID)` (Multiple Versions)
- **Status**: Multiple versions exist, some with issues
- **Purpose**: More comprehensive context assembly
- **Issues**: GROUP BY clause problems, column ambiguity
- **Recommendation**: Use `get_conversation_context` instead

#### `get_cross_agent_insights(project_id_param UUID, context_types TEXT[], current_agent_id UUID, max_results INTEGER)`
- **Purpose**: Get insights from other agents in the project
- **Returns**: reference_id, content, relevance_score, source_agent_name, reference_type, created_at
- **Usage**: Cross-agent communication, @mention system
- **RLS**: Respects project membership

### Knowledge Management Functions

#### `match_knowledge_files(query_embedding VECTOR, project_uuid UUID, match_threshold FLOAT, match_count INTEGER)`
- **Purpose**: Semantic search in knowledge files
- **Returns**: id, title, content, similarity score
- **Usage**: RAG (Retrieval-Augmented Generation)
- **Performance**: Uses vector similarity search with pgvector
- **RLS**: Respects project membership

#### `search_knowledge_chunks(query_embedding VECTOR, project_id_param UUID, similarity_threshold FLOAT, max_results INTEGER)`
- **Purpose**: Search within knowledge file chunks
- **Returns**: chunk_id, similarity score
- **Usage**: More granular knowledge search
- **Performance**: Optimized for chunked content
- **RLS**: Respects project membership

### Utility Functions

#### `exec(sql TEXT)`
- **Purpose**: Execute arbitrary SQL (debugging)
- **Returns**: Query results as JSON
- **Security**: Use with caution
- **Usage**: Development and debugging

#### `exec_sql(sql TEXT)`
- **Purpose**: Execute SQL and return JSON result
- **Returns**: JSON result or error
- **Security**: Use with caution
- **Usage**: Development and debugging

## Edge Functions

### `get-api-key` (Version 3)

#### Purpose
Securely retrieve API keys from Supabase secrets

#### Endpoint
```
POST /functions/v1/get-api-key
```

#### Request Body
```json
{
  "provider": "gemini" | "openai" | "anthropic"
}
```

#### Response
```json
{
  "apiKey": "string",
  "provider": "string"
}
```

#### Error Response
```json
{
  "error": "string"
}
```

#### Features
- **CORS Support**: Full CORS headers for browser requests
- **Provider Support**: Gemini, OpenAI, Anthropic
- **Security**: JWT verification required
- **Error Handling**: Graceful error responses
- **Preflight Support**: Handles OPTIONS requests

#### Usage
```typescript
const response = await supabase.functions.invoke('get-api-key', {
  body: { provider: 'gemini' }
});
```

### `list-secrets` (Version 1)

#### Purpose
List available secrets (debugging)

#### Endpoint
```
GET /functions/v1/list-secrets
```

#### Response
```json
{
  "secrets": ["string"]
}
```

#### Features
- **Security**: JWT verification required
- **Usage**: Development and debugging only

## Function Usage Patterns

### Context Assembly Flow
1. User sends message to AI agent
2. `get_conversation_context()` called to assemble context
3. Context includes recent messages and knowledge references
4. AI agent processes message with full context
5. Response generated and stored

### Knowledge Search Flow
1. User uploads knowledge file
2. File processed and chunked
3. Embeddings generated for each chunk
4. `search_knowledge_chunks()` used for semantic search
5. Relevant chunks retrieved for AI context

### Cross-Agent Communication Flow
1. User mentions another agent (@Tech Agent)
2. `get_cross_agent_insights()` called
3. Relevant insights from target agent retrieved
4. Current agent incorporates insights into response
5. Cross-agent reference stored

### Project Initialization Flow
1. User creates new project
2. `create_default_agents_for_project()` called
3. 4 default AI agents created
4. Project settings initialized
5. User becomes project owner

## Error Handling

### Common Error Patterns
- **Permission Denied**: RLS policy violations
- **Function Not Found**: Incorrect function name
- **Invalid Parameters**: Wrong parameter types or missing required params
- **SQL Errors**: Database constraint violations
- **Network Errors**: Supabase connection issues

### Error Response Format
```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": "Additional details"
}
```

## Performance Considerations

### Function Optimization
- **Vector Search**: Uses HNSW indexes for fast similarity search
- **Context Assembly**: Limits to recent messages to avoid large datasets
- **Batch Operations**: Functions support batch operations where possible
- **Caching**: Consider implementing caching for frequently accessed data

### Database Optimization
- **Indexes**: Proper indexes on frequently queried columns
- **RLS**: Efficient RLS policies to minimize data scanning
- **Vector Operations**: Optimized vector similarity calculations
- **Connection Pooling**: Supabase handles connection pooling automatically

## Security Considerations

### Authentication
- All functions require valid JWT token
- User context available via `auth.uid()`
- RLS policies enforce data access control

### Data Privacy
- No direct access to raw user data
- All operations scoped to user's projects
- API keys encrypted and stored securely

### Input Validation
- Parameter type checking
- SQL injection prevention
- Input sanitization where needed

## Future Enhancements

### Planned Functions
1. **File Processing Functions**: For knowledge file upload and analysis
2. **Synapse Monitoring Functions**: For conversation analysis and suggestions
3. **Knowledge Merging Functions**: For smart content deduplication
4. **Agent Communication Functions**: For @mention system implementation
5. **Project Setup Functions**: For natural language project initialization

### Performance Improvements
1. **Function Caching**: Cache frequently accessed data
2. **Batch Processing**: Process multiple operations in single function call
3. **Async Processing**: Background processing for heavy operations
4. **Real-time Updates**: WebSocket integration for live updates
