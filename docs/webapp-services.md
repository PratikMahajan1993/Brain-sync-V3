# Original Web App - Services Index

Below is an index of services under `src/services/` with brief responsibilities and notable public methods/classes. This focuses on exported classes (one per file in most cases).

> Source directory listing captured from the repo.

```
AgentService.ts
AICallService.ts
AIConversationStrategyService.ts
AIProcessingService.ts
AISpecialistGenerationService.ts
ApiKeyService.ts
auth.ts
BootstrapSessionService.ts
ChunkGenerationService.ts
ChunkStreamService.ts
ContentDeduplicationService.ts
ContextAssemblyService.ts
ConversationalAIService.ts
ConversationService.ts
ConversationStrategyService.ts
DataConfirmationService.ts
DefaultAgentService.ts
EmbeddingConsistencyService.ts
EmbeddingGenerationService.ts
EmbeddingService.ts
EncryptionService.ts
FileContentGenerationService.ts
FunctionCallingAIService.ts
GeminiBootstrapClient.ts
GeminiClient.ts
KnowledgeFileChangeManager.ts
KnowledgeGraphService.ts
KnowledgeProcessingService.ts
MessageService.ts
PerformanceMonitoringService.ts
PerformanceTrackingService.ts
project.ts
ProjectMemberService.ts
QnABootstrapService.ts
QueryBotService.ts
RAGComparisonAIService.ts
RAGQueryLibraryService.ts
RAGTestService.ts
SearchCacheService.ts
SemanticChunkingService.ts
SimpleFileSearchService.ts
StreamingAIService.ts
supabase.ts
SynapseBootstrapService.ts
SynapseGeminiClient.ts
SynapseKnowledgeChatService.ts
SynapseService.ts
TemplateLibraryService.ts
TestingStrategyEvaluationService.ts
```

## Authentication and Supabase
- `auth.ts` → `AuthService`
  - login, register, logout, updateProfile, resetPassword (via Supabase)
- `supabase.ts`
  - Supabase client creation and configuration

## Projects and Members
- `project.ts` → `ProjectService`
  - getProjectsForUser(userId) with RPC fallback
  - getProject(projectId)
  - createProject(userId, data)
  - updateProject(projectId, data)
  - deleteProject(projectId)
  - inviteMember, updateMemberRole, removeMember
- `ProjectMemberService.ts` → `ProjectMemberService`
  - getProjectMembers(projectId)
  - getCurrentUserMemberInfo(projectId, userId)

## Knowledge and Chunking
- `KnowledgeProcessingService.ts` → Orchestrates knowledge file processing (ingestion → chunking → embeddings)
- `SemanticChunkingService.ts` → Semantic chunk generation logic
- `ChunkGenerationService.ts` / `ChunkStreamService.ts` → Streaming chunk generation
- `ContentDeduplicationService.ts` → Dedup content blocks
- `EmbeddingGenerationService.ts` / `EmbeddingService.ts` → Generate/insert embeddings
- `KnowledgeFileChangeManager.ts` → Track versions/changes and reprocessing needs
- `SimpleFileSearchService.ts` → Simple file search implementation

## Synapse / Chat
- `SynapseService.ts` → Core orchestration for Synapse features
- `SynapseKnowledgeChatService.ts` → Knowledge-grounded chat
- `SynapseGeminiClient.ts` → Client adapter for Gemini within Synapse
- `MessageService.ts` → Persist and retrieve messages
- `ConversationService.ts` → Manage conversations (threads)
- `StreamingAIService.ts` → Streamed generation integration
- `FunctionCallingAIService.ts` → Tool/function calling support
- `ConversationalAIService.ts` / `ConversationStrategyService.ts` / `AIConversationStrategyService.ts`
  - Strategies for how the AI converses, routes, and plans during chat

## Bootstrap / Project Setup
- `QnABootstrapService.ts` → Q&A bootstrap session lifecycle
- `SynapseBootstrapService.ts` → Synapse-specific bootstrap steps
- `GeminiBootstrapClient.ts` → Gemini helpers during bootstrap
- UI counterparts (not services) under `components/bootstrap/*` use these services

## Agents
- `AgentService.ts` → CRUD/read for AI specialists and their configs
- `AISpecialistGenerationService.ts` → Generate agent blueprints/templates
- `DefaultAgentService.ts` → Create default agents for new projects

## RAG Testing and Evaluation
- `RAGTestService.ts` → Run test queries, capture metrics
- `RAGQueryLibraryService.ts` → Store and retrieve predefined test queries
- `RAGComparisonAIService.ts` → Compare outputs across strategies
- `TestingStrategyEvaluationService.ts` → Evaluate testing strategies
- `PerformanceTrackingService.ts` / `PerformanceMonitoringService.ts` → Track performance metrics

## Context / Retrieval
- `ContextAssemblyService.ts` → Build retrieval contexts (RAG) from knowledge and prompts
- `SearchCacheService.ts` → Cache search results to accelerate repeated queries

## Content Generation
- `FileContentGenerationService.ts` → Generate file content (used by bootstrap or codegen)
- `AICallService.ts` / `AIProcessingService.ts` / `GeminiClient.ts` → Core AI calls and processing
- `TemplateLibraryService.ts` → Manage/generate templates for AI prompts/content

## Security / Utilities
- `ApiKeyService.ts` → Manage API keys (stored via Supabase secrets)
- `EncryptionService.ts` → Encryption helpers (if used for secrets)

## Notable Implementation Detail: `ProjectService.getProjectsForUser`
```1:86:src/services/project.ts
export class ProjectService {
  static async getProjectsForUser(userId: string): Promise<ProjectWithMembers[]> {
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_projects_for_user', { p_user_id: userId });
    if (rpcError) {
      const { data: projects } = await supabase
        .from('projects')
        .select(`*`)
        .or(`owner_id.eq.${userId},id.in.(select project_id from project_members where user_id.eq.${userId})`);
      const projectsWithMembers = await Promise.all(projects.map(async (project) => { /* load members, compute flags */ }));
      return projectsWithMembers;
    }
    // rpcData case: load members, compute ownership and role flags
  }
}
```

## How to Use This Inventory for app-v2
- Import services via `@shared/services/*` to avoid duplicating logic.
- Start with read-only flows (lists, detail views) then enable mutations.
- Keep auth/session via shared `supabase.ts` and mirror `AuthContext` patterns locally in app-v2.
