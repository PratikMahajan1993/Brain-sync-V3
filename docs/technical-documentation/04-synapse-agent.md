# Brain Sync - Synapse Agent Documentation

## Overview

Synapse is a meta-agent in Brain Sync that provides proactive intelligence, knowledge management, and project insights. Unlike standard AI agents that respond to user queries, Synapse monitors project activity, analyzes knowledge gaps, suggests improvements, and helps maintain knowledge base quality.

## Key Characteristics

### Design Philosophy

1. **Proactive Intelligence**: Synapse actively analyzes the project state rather than waiting for queries
2. **File-Level Analysis**: Uses document-level context for high-level insights (vs. chunk-level for precise retrieval)
3. **Knowledge Management**: Focuses on knowledge gaps, content quality, and optimization opportunities
4. **Action-Oriented**: Generates actionable suggestions rather than just answering questions

### Differences from Standard Agents

| Aspect | Standard AI Agents | Synapse Agent |
|--------|-------------------|--------------|
| **Trigger** | User-initiated queries | Proactive analysis |
| **Search Strategy** | Chunk-level optimized | File-level hybrid |
| **Context** | Full conversation history + cross-agent | Project context only |
| **Focus** | Answer specific questions | Identify patterns and gaps |
| **Output** | Direct answers | Actionable insights and suggestions |

## Core Services

### 1. SynapseService

**Location**: `src/services/SynapseService.ts`

Primary orchestration service for Synapse agent operations.

#### Key Methods

**`performAnalysis(request: SynapseAnalysisRequest)`**
- Main entry point for Synapse analysis
- Assembles context using file-level knowledge search
- Routes to specific analysis types based on request

**Parameters**:
```typescript
interface SynapseAnalysisRequest {
  projectId: string;
  query: string;
  analysisType: 'actions' | 'suggestions' | 'insights';
  context?: any;
}
```

**Process**:
1. Assembles context using `ContextAssemblyService` with `agentType: 'synapse'`
2. Uses file-level hybrid search for document overview
3. Formats context for AI consumption
4. Routes to specific analysis handler

#### Analysis Types

**Actions Analysis** (`analyzeActions`)
- Identifies actionable items to improve the project
- Focus areas:
  - Knowledge gaps needing documentation
  - Content that could be merged or linked
  - Missing documentation or processes
  - Optimization opportunities
  - Pattern recognition across documents

**Output Format**:
```json
{
  "actions": [
    {
      "type": "merge|create|update|link|insight",
      "title": "Action title",
      "description": "Detailed description",
      "confidence": 0.85,
      "action_data": {
        "files_involved": ["file1", "file2"],
        "priority": "high|medium|low",
        "estimated_effort": "hours|days|weeks"
      }
    }
  ]
}
```

**Suggestions Analysis** (`analyzeSuggestions`)
- Generates suggestions for knowledge improvements
- Currently placeholder implementation
- Future: Pattern-based suggestions for content organization

**Insights Analysis** (`analyzeInsights`)
- Generates high-level insights from project state
- Currently placeholder implementation
- Future: Trend analysis, relationship mapping, knowledge graph insights

#### Data Retrieval Methods

**`getActions(projectId: string)`**
- Retrieves all Synapse actions for a project
- Returns actions ordered by creation date (newest first)
- Sources from `synapse_actions` table

**`getSuggestions(projectId: string)`**
- Retrieves all Synapse suggestions for a project
- Returns suggestions ordered by creation date (newest first)
- Sources from `synapse_suggestions` table

**`getInsights(projectId: string)`**
- Retrieves all Synapse insights for a project
- Returns insights ordered by creation date (newest first)
- Sources from `synapse_insights` table

### 2. SynapseKnowledgeChatService

**Location**: `src/services/SynapseKnowledgeChatService.ts`

Handles knowledge-grounded chat functionality for Synapse during project bootstrap.

#### Key Methods

**`initializeSession(bootstrapSessionId: string)`**
- Initializes a Synapse knowledge chat session
- Creates session state structure
- Used during project bootstrap flow

**`sendMessage(sessionId, message, conversationHistory)`**
- Sends message to Synapse with conversation history
- Uses `SynapseGeminiClient` for AI generation
- Supports function calling
- Returns assistant response with optional function calls

**`processFileUpload(sessionId, filename, content, conversationHistory)`**
- Processes file uploads during bootstrap
- Stores raw file content in `bootstrap_raw_uploads` table
- Extracts template using Gemini AI
- Returns extracted template and raw file ID

**`refineUserKnowledgeContent(rawContent, template, projectContext)`**
- Refines raw content into structured markdown
- Uses Gemini to improve content quality
- Incorporates project context (name, mission, goals)

**`saveToBootstrapSession(sessionId, template, refinedContent)`**
- Saves refined knowledge file to bootstrap session
- Updates `knowledge_files_data` in `project_bootstrap_sessions`
- Handles deduplication by slug
- Marks files as Synapse-generated

**`storeRawUpload(sessionId, filename, content)`**
- Stores raw file uploads temporarily
- Used during bootstrap before project creation
- Stores in `bootstrap_raw_uploads` table

### 3. SynapseGeminiClient

**Location**: `src/services/SynapseGeminiClient.ts`

Client adapter for Gemini API calls within Synapse context.

#### Key Methods

**`generateContentWithFunctions(history, temperature)`**
- Generates content using Gemini with function calling support
- Supports structured function responses
- Used for Synapse chat interactions

**`extractTemplateFromFile(filename, content, projectContext)`**
- Extracts knowledge file template from uploaded content
- Analyzes file structure and content
- Generates structured template with metadata

**`refineRawContentToMarkdown(rawContent, template, projectContext)`**
- Refines raw content into well-structured markdown
- Improves formatting and organization
- Incorporates project context for relevance

### 4. SynapseBootstrapService

**Location**: `src/services/SynapseBootstrapService.ts`

Handles Synapse-specific bootstrap workflow steps.

#### Responsibilities

- Orchestrates Synapse-guided project setup
- Manages knowledge file creation during bootstrap
- Coordinates with Q&A bootstrap flow
- Handles file upload and refinement process

## Context Assembly Strategy

### File-Level Search

Synapse uses **file-level hybrid search** instead of chunk-level search used by standard agents.

**Rationale**:
- Needs document-level overview for analysis
- Focuses on document relationships and patterns
- Not concerned with precise content retrieval

**Implementation**:
```typescript
await ContextAssemblyService.assembleContext(
  query,
  projectId,
  'synapse-agent',
  'synapse-conversation',
  {
    maxTokens: 4000,
    includeKnowledge: true,
    includeConversation: false,  // No conversation history
    includeCrossAgent: false,     // No cross-agent context
    includeProject: true,
    agentType: 'synapse'         // Triggers file-level search
  }
);
```

**Search Function**: `search_knowledge_files_hybrid`
- Uses ANN search on file embeddings (1024-dim small)
- Combines with keyword matching (BM25)
- Applies recency factor
- Returns complete file summaries

### Context Sources

Synapse context includes:
1. **Knowledge Files**: File-level summaries and metadata
2. **Project Context**: Project name, description, mission, goals
3. **No Conversation History**: Synapse doesn't use conversation context
4. **No Cross-Agent Context**: Synapse operates independently

## Database Tables

### synapse_actions

Stores actionable items identified by Synapse.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` |
| action_type | TEXT | Type: `merge`, `create`, `update`, `link`, `insight` |
| title | TEXT | Action title |
| description | TEXT | Detailed description |
| confidence_score | FLOAT | Confidence (0-1) |
| status | TEXT | Status: `pending`, `approved`, `rejected`, `completed` |
| action_data | JSONB | Action-specific metadata |
| created_at | TIMESTAMPTZ | Creation timestamp |

### synapse_suggestions

Stores suggestions and recommendations.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` |
| conversation_id | UUID | References `conversations.id` (optional) |
| suggestion_type | TEXT | Suggestion type |
| title | TEXT | Suggestion title |
| description | TEXT | Detailed description |
| action_data | JSONB | Suggestion-specific data |
| is_applied | BOOLEAN | Whether suggestion was applied |
| created_at | TIMESTAMPTZ | Creation timestamp |

### synapse_insights

Stores high-level insights from analysis.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| project_id | UUID | References `projects.id` |
| insight_type | TEXT | Type: `knowledge_gap`, `conflict`, `suggestion`, `pattern` |
| source_conversations | UUID[] | Related conversation IDs |
| content | TEXT | Insight content |
| priority | TEXT | Priority level |
| status | TEXT | Status: `pending`, `reviewed`, `implemented`, `dismissed` |
| suggested_action | JSONB | Suggested action data |
| created_at | TIMESTAMPTZ | Creation timestamp |

### bootstrap_raw_uploads

Temporary storage for raw file uploads during bootstrap.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| session_id | UUID | References `project_bootstrap_sessions.id` |
| filename | TEXT | Original filename |
| raw_content | TEXT | Raw file content |
| created_at | TIMESTAMPTZ | Creation timestamp |

## Integration Points

### With RAG System

- Uses `ContextAssemblyService` for knowledge retrieval
- Leverages file-level hybrid search function
- Accesses knowledge files and metadata
- No direct chunk access (works at file level)

### With Bootstrap System

- Integrated into project bootstrap workflow
- Guides knowledge file creation
- Processes user uploads during setup
- Saves refined content to bootstrap sessions

### With Knowledge Management

- Monitors knowledge file quality
- Suggests content improvements
- Identifies knowledge gaps
- Proposes content relationships

### With AI Agents

- Operates independently from other agents
- Doesn't participate in cross-agent communication
- Focuses on meta-level analysis
- Provides insights for human review

## Use Cases

### 1. Knowledge Gap Detection

Synapse analyzes project knowledge base to identify:
- Missing documentation
- Incomplete processes
- Undocumented features
- Knowledge silos

### 2. Content Optimization

Suggestions for:
- Merging duplicate content
- Linking related documents
- Improving content structure
- Enhancing metadata

### 3. Pattern Recognition

Identifies patterns across:
- Multiple knowledge files
- Conversation threads
- Project documentation
- User interactions

### 4. Bootstrap Guidance

During project setup:
- Guides knowledge file creation
- Refines user-uploaded content
- Suggests initial knowledge structure
- Validates content quality

## Workflow Examples

### Action Analysis Workflow

```
1. User triggers Synapse analysis
   ↓
2. SynapseService.performAnalysis() called
   ↓
3. ContextAssemblyService assembles file-level context
   ↓
4. Gemini analyzes context and generates actions
   ↓
5. Actions stored in synapse_actions table
   ↓
6. Actions returned to UI for review
```

### Bootstrap File Processing Workflow

```
1. User uploads file during bootstrap
   ↓
2. SynapseKnowledgeChatService.processFileUpload()
   ↓
3. Raw file stored in bootstrap_raw_uploads
   ↓
4. SynapseGeminiClient.extractTemplateFromFile()
   ↓
5. Template extracted with metadata
   ↓
6. SynapseGeminiClient.refineRawContentToMarkdown()
   ↓
7. Content refined to structured markdown
   ↓
8. SynapseKnowledgeChatService.saveToBootstrapSession()
   ↓
9. Refined content saved to bootstrap session
```

## Configuration

### Context Assembly Options

```typescript
{
  maxTokens: 4000,           // Maximum context tokens
  includeKnowledge: true,    // Include knowledge files
  includeConversation: false, // No conversation history
  includeCrossAgent: false,  // No cross-agent context
  includeProject: true,      // Include project context
  agentType: 'synapse'      // Triggers file-level search
}
```

### Gemini API Settings

- **Model**: `gemini-2.5-flash`
- **Temperature**: 0.3 (for actions analysis, more focused)
- **Max Output Tokens**: 2048
- **Task Type**: RETRIEVAL_DOCUMENT (for embeddings)

## Future Enhancements

### Planned Features

1. **Real-time Monitoring**: Continuous conversation monitoring
2. **Automated Suggestions**: Proactive suggestion generation
3. **Knowledge Graph Integration**: Entity and relationship analysis
4. **Content Quality Scoring**: Automated quality assessment
5. **Merge Detection**: Semantic duplicate identification
6. **Trend Analysis**: Temporal pattern recognition

### Current Limitations

- Actions analysis is the only fully implemented analysis type
- Suggestions and insights are placeholder implementations
- No real-time monitoring yet
- Limited integration with knowledge graph
- Manual trigger required (not fully proactive)

## Best Practices

### When to Use Synapse

1. **Project Review**: Regular project health checks
2. **Knowledge Audit**: Assessing knowledge base completeness
3. **Bootstrap**: During initial project setup
4. **Content Quality**: Before important documentation updates

### Synapse Query Patterns

- "What knowledge gaps exist in this project?"
- "What content should be merged or linked?"
- "What patterns do you see across our documentation?"
- "How can we improve our knowledge base?"

### Action Review Process

1. Review actions by confidence score
2. Prioritize high-confidence actions
3. Validate suggested file relationships
4. Implement approved actions
5. Mark completed actions

## Troubleshooting

### No Actions Generated

- Check if knowledge files exist in project
- Verify embeddings are generated
- Ensure context assembly succeeds
- Check Gemini API key and connectivity

### Low Confidence Scores

- Improve knowledge file quality
- Add more comprehensive documentation
- Ensure file summaries are descriptive
- Check file metadata completeness

### Bootstrap File Processing Failures

- Verify file content is valid
- Check Gemini API availability
- Ensure bootstrap session exists
- Validate project context is complete







