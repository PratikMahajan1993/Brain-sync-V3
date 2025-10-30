# Classic Bootstrap 8-Step Flow

## Overview

The **Classic Bootstrap** uses `SynapseBootstrapService` and `GeminiBootstrapClient` to guide users through an 8-step wizard for creating a new project with AI assistance.

## 8-Step Wizard Flow

### **Step 1: Initial Prompt Analysis**
**Service**: `GeminiBootstrapClient.analyzeInitialPrompt()`

**User Input**:
- Enters project idea (free text)

**AI Processing**:
- Gemini analyzes prompt and extracts:
  - `projectType` (e.g., "web app", "mobile app")
  - `domain` (e.g., "healthcare", "e-commerce")
  - `complexity` ("low", "medium", "high")
  - `suggestedProjectName`
  - `keyObjectives[]`
  - `identifiedConstraints[]`
  - `recommendedKnowledgeAreas[]`
  - `summary`

**Database**: Saves `gemini_initial_analysis` to session

**Next**: Auto-advance to Step 2

---

### **Step 2: Project Settings**
**Service**: `GeminiBootstrapClient.generateProjectSettings()`

**AI Processing**:
- Based on Step 1 analysis, generates:
  - `suggestedName`
  - `suggestedDescription`
  - `missionStatement`
  - `highLevelGoals[]`

**User Input**:
- Reviews AI suggestions
- Edits project name, description, mission, goals
- Saves settings

**Database**: Saves:
- `project_name`
- `project_description`
- `mission_statement`
- `high_level_goals[]`
- `project_settings_gemini_suggestions`
- `project_settings_saved_at`

**Next**: User clicks "Next" to Step 3

---

### **Step 3: Knowledge File Templates (Metadata Only)**
**Service**: `GeminiBootstrapClient.generateKnowledgeFileTemplates()`

**AI Processing**:
- Generates 3-5 knowledge file templates with **metadata only**:
  - `slug` (URL-friendly ID)
  - `title`
  - `category` ("charter", "architecture", "research", "decision", "spec", "process", "other")
  - `description`
  - `frontmatter` (metadata object)
  - `sections[]` (empty - will be filled in Step 4)

**User Input**:
- Reviews suggested templates
- Can add/remove/edit templates
- No content generated yet (just titles and descriptions)

**Database**: Saves `knowledge_files_data[]` (with empty `currentContent`)

**Next**: User clicks "Next" to Step 4

---

### **Step 4: Knowledge File Content Generation**
**Service**: `GeminiBootstrapClient.generateKnowledgeFileContent()`

**AI Processing**:
- **For each file template** from Step 3:
  - Generates comprehensive markdown content (800-1500 words)
  - Creates 4-6 H2 sections with actionable content
  - Optimized for semantic chunking
  - Streams content in real-time

**User Input**:
- Watches AI generate content for each file (streaming)
- Can refine content via chat:
  - `refineKnowledgeFileContent()` - targeted edits
  - `regenerateKnowledgeFile()` - full regeneration
- Chat history saved per file

**Database**: Updates `knowledge_files_data[]` with:
- `currentContent` (full markdown)
- `chatHistory[]` (conversation log)
- `sections[]` (parsed sections)

**Next**: User clicks "Next" to Step 5

---

### **Step 5: Save Files & Generate Chunks**
**Service**: `SynapseBootstrapService.bootstrapProjectFromSession()` (partial)

**Processing**:
- Creates temporary project (or uses existing)
- Saves each knowledge file to database:
  - Inserts into `knowledge_files` table
  - Status: `pending`
- Triggers chunk generation via Edge Function:
  - Calls `generate-chunks-stream` for each file
  - Chunks are created asynchronously
- Generates embeddings

**User Input**:
- Watches progress bar
- Files are saved one by one

**Database**:
- `knowledge_files` table populated
- `project_metadata.tempProjectId` stored in session

**Next**: Auto-advance to Step 6

---

### **Step 6: Chunk Review (Optional)**
**Component**: `ChunkReviewBootstrapScreen`

**Display**:
- Shows generated chunks for each file
- User can review chunk boundaries
- Option to confirm or regenerate

**User Input**:
- Reviews chunks
- Can request chunk regeneration
- Confirms chunks are acceptable

**Next**: User clicks "Continue to AI Agents" → Step 7

---

### **Step 7: AI Agent Roster**
**Service**: `GeminiBootstrapClient.generateAIAgentRoster()`

**AI Processing** (3 sub-steps):

#### **Step 7a: Generate Agent Roster**
- `generateAIAgentRoster()` suggests 3-5 agents:
  - `id`, `name`, `description`
  - `capabilities[]`
  - `priority` (1-5)

#### **Step 7b: Generate System Prompts**
- For each agent, `generateAgentSystemPrompt()`:
  - Creates detailed system prompt (200-400 words)
  - Includes project context and capabilities

#### **Step 7c: Generate Usage Guidelines**
- For each agent, `generateAgentUsageGuidelines()`:
  - Markdown documentation
  - When to use, best practices, examples

**User Input**:
- Reviews suggested agents
- Can add/remove/edit agents
- Can regenerate prompts/guidelines
- Saves agent roster

**Database**: Saves `ai_agents_data[]` with:
- `name`, `description`, `provider`, `model`
- `system_prompt`
- `capabilities[]`
- `avatar_url`

**Next**: User clicks "Next" to Step 8

---

### **Step 8: Final Review & Create Project**
**Service**: `SynapseBootstrapService.bootstrapProjectFromSession()`

**Display**:
- Summary of all choices:
  - Project name, description, mission, goals
  - List of knowledge files (titles, categories)
  - List of AI agents (names, capabilities)
- Final confirmation

**User Input**:
- Reviews everything
- Clicks "Create Project"

**Processing** (Atomic Transaction):
1. Creates project in `projects` table
2. Creates project settings in `project_settings` table
3. Adds user as owner in `project_members` table
4. Saves all knowledge files (already done in Step 5)
5. Creates all AI agents in `ai_specialists` table
6. Marks session as `completed`
7. Sets `created_project_id`

**Database**:
- `session_status` = `completed`
- `created_project_id` = new project ID
- `confirmed_at` = timestamp

**Next**: Navigate to new project dashboard

---

## Database Schema (Bootstrap Session)

```typescript
interface BootstrapSession {
  // Step 1
  initial_prompt: string;
  gemini_initial_analysis: InitialAnalysis;

  // Step 2
  project_name: string;
  project_description: string;
  mission_statement: string;
  high_level_goals: string[];
  project_settings_gemini_suggestions: ProjectSettingsSuggestions;
  project_settings_saved_at: string;

  // Steps 3-4
  knowledge_files_data: BootstrapKnowledgeFile[];
  knowledge_files_saved_at: string;

  // Step 7
  ai_agents_data: BootstrapAIAgent[];
  ai_agents_gemini_suggestions: AIAgentSuggestions;
  ai_agents_saved_at: string;

  // Step 8
  final_review_data: FinalReviewData;
  confirmed_at: string;
  created_project_id: string;

  // Metadata
  session_status: 'in_progress' | 'completed' | 'abandoned';
  current_step: number; // 1-8
  gemini_interaction_log: GeminiInteraction[];
  project_metadata: { tempProjectId?: string };
}
```

## Key Differences from Original Implementation

### What We're Keeping:
- ✅ All 8 steps with same flow
- ✅ AI analysis and suggestions at each step
- ✅ Streaming content generation
- ✅ Chat-based refinement for knowledge files
- ✅ Chunk review workflow
- ✅ Agent roster generation with prompts
- ✅ Final review before creation

### What We're Improving:
- 🎨 Single modal wizard instead of full-page screens
- 🔄 Better progress visualization
- 💾 Auto-save at each step
- ⏸️ Resume from any step
- 🎭 Modern UI with BrainSync design system

## Implementation Plan

### Components to Build:

1. **`BootstrapWizardModal.tsx`** ✅ (already started)
   - Step navigation
   - Progress indicator
   - Footer with Previous/Next buttons

2. **`InitialPromptStep.tsx`** ✅ (already started)
   - Textarea for project idea
   - "Analyze" button
   - Display AI analysis results

3. **`ProjectSettingsStep.tsx`** ✅ (already started)
   - AI suggestions display
   - Editable fields (name, description, mission, goals)
   - "Generate Suggestions" button

4. **`KnowledgeTemplatesStep.tsx`** (NEW - Step 3)
   - Display AI-suggested templates
   - Add/remove/edit template metadata
   - List view with title, category, description

5. **`KnowledgeContentStep.tsx`** (NEW - Step 4)
   - Per-file content generation with streaming
   - Chat interface for refinement
   - Markdown preview
   - Navigation between files

6. **`SaveFilesStep.tsx`** (NEW - Step 5)
   - Progress bar for file saving
   - Chunk generation status
   - "Saving to database..." indicator

7. **`ChunkReviewStep.tsx`** (NEW - Step 6)
   - Display chunks for each file
   - Confirm/regenerate options
   - Visual chunk boundaries

8. **`AgentRosterStep.tsx`** (NEW - Step 7)
   - Display suggested agents
   - Show system prompts and guidelines
   - Add/remove/edit agents
   - Regenerate prompts

9. **`FinalReviewStep.tsx`** (NEW - Step 8)
   - Summary cards for all choices
   - Project overview
   - Files list
   - Agents list
   - "Create Project" button

### Store Updates:

`useBootstrapStore.ts` needs:
- State for all 8 steps
- Actions for each step's AI calls
- Session persistence
- File-specific chat history
- Agent roster management

### Service Wiring:

All services already exist in `@shared/services`:
- ✅ `GeminiBootstrapClient` (all methods)
- ✅ `BootstrapSessionService` (CRUD + completion)
- ✅ `SynapseBootstrapService` (project creation)
- ✅ Edge Functions (chunk generation)

---

## Next Steps

1. **Complete Step 3-8 Components** (Steps 1-2 already done)
2. **Wire all GeminiBootstrapClient methods** to store
3. **Implement streaming UI** for content generation
4. **Add chat refinement** interface for Step 4
5. **Wire final project creation** in Step 8
6. **Test end-to-end flow** with real AI calls

Shall I proceed with building Steps 3-8?

