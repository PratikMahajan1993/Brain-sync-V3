# Classic Bootstrap 8-Step Flow (Complete)

## Overview

The **Classic Bootstrap** uses `SynapseBootstrapService` and `GeminiBootstrapClient` to guide users through an 8-step wizard for creating a new project with AI assistance. This is the **"Classic"** bootstrap flow (as opposed to Q&A Bootstrap which is conversational).

**Main Component**: `SynapseBootstrapModal` (`src/components/synapse/SynapseBootstrapModal.tsx`)
**Main Service**: `SynapseBootstrapService` (`src/services/SynapseBootstrapService.ts`)

---

## 8-Step Wizard Flow

### **Step 1: Initial Prompt Analysis**
**Component**: `InitialPromptForm` (`src/components/synapse/bootstrap-steps/InitialPromptForm.tsx`)
**Service**: `GeminiBootstrapClient.analyzeInitialPrompt()`

**User Input - TWO MODES**:

#### **Mode A: Freeform** (Default)
- User enters project idea as free text in textarea
- Can use example prompts for inspiration
- Minimum 20 characters, maximum 1000 characters

#### **Mode B: Guided**
- User answers structured questions:
  - **Project Type**: Web Application, Mobile App, Desktop Software, SaaS Platform, API Service, Data Analysis Tool, Other
  - **Industry**: Healthcare, Finance, Education, E-commerce, Manufacturing, Technology, Non-profit, Government, Other
  - **Team Size**: Solo, 2-5 people, 6-10 people, 11-25 people, 25+ people
  - **Timeline**: 1-3 months, 3-6 months, 6-12 months, 1-2 years, 2+ years
  - **Primary Objective**: Free text (textarea)
- System synthesizes answers into a prompt automatically
- Shows preview of generated description

**AI Processing**:
- For **both modes**, Gemini analyzes the final prompt and extracts:
  - `projectType` (e.g., "web app", "mobile app")
  - `domain` (e.g., "healthcare", "e-commerce")
  - `complexity` ("low", "medium", "high")
  - `suggestedProjectName`
  - `keyObjectives[]`
  - `identifiedConstraints[]`
  - `recommendedKnowledgeAreas[]`
  - `summary`

**Database**: Saves `gemini_initial_analysis` to session via `BootstrapSessionService.saveStep1Data()`

**Next**: Auto-advance to Step 2

---

### **Step 2: Project Settings**
**Component**: `ProjectSettingsForm` (`src/components/synapse/bootstrap-steps/ProjectSettingsForm.tsx`)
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

**Database**: Saves via `BootstrapSessionService.saveStep2Data()`:
- `project_name`
- `project_description`
- `mission_statement`
- `high_level_goals[]`
- `project_settings_gemini_suggestions`
- `project_settings_saved_at`

**Next**: User clicks "Next" to Step 3

---

### **Step 3: Knowledge File Templates (Metadata Only)**
**Component**: `KnowledgeFileTemplatesChoiceScreen` → `KnowledgeFileTemplatesForm` OR `SynapseKnowledgeChatModal`
**Service**: `GeminiBootstrapClient.generateKnowledgeFileTemplates()` OR `SynapseKnowledgeChatService`

**User Input - TWO OPTIONS**:

#### **Option A: Quick Setup** (Classic Flow)
**Component**: `KnowledgeFileTemplatesForm` (`src/components/synapse/bootstrap-steps/KnowledgeFileTemplatesForm.tsx`)

**AI Processing**:
- Calls `GeminiBootstrapClient.generateKnowledgeFileTemplates()`
- Generates 3-5 knowledge file templates with **metadata only**:
  - `slug` (URL-friendly ID)
  - `title`
  - `category` ("charter", "architecture", "research", "decision", "spec", "process", "other")
  - `description`
  - `frontmatter` (metadata object)
  - `sections[]` (empty - will be filled in Step 4)

**User Actions**:
- Reviews AI-suggested templates in left column
- Can add templates from library (middle column)
- Can create custom templates (right column)
- Edits template metadata (title, description, category)
- Removes unwanted templates
- Regenerates AI suggestions

**Database**: Saves `knowledge_files_data[]` (with empty `currentContent`) via `BootstrapSessionService.saveStep3Data()`

#### **Option B: Synapse Chat** (Q&A Flow)
**Component**: `SynapseKnowledgeChatModal` (`src/components/synapse/SynapseKnowledgeChatModal.tsx`)
**Service**: `SynapseKnowledgeChatService` (`src/services/SynapseKnowledgeChatService.ts`)

**User Actions**:
- Opens chat interface with Synapse AI
- **Uploads files** (.txt, .md) - AI extracts templates from content
- **Chats with AI** about project knowledge - AI suggests templates based on conversation
- Reviews extracted templates in conversation view
- Can proceed to refinement screen to review/edit templates

**Processing**:
- AI analyzes uploaded files and/or conversation history
- Extracts knowledge file templates automatically
- User can refine templates before accepting

**On Complete**:
- Templates are merged with any existing templates from Quick Setup
- Saved to session via `BootstrapSessionService.saveStep3Data()`
- User returns to Quick Setup view to add more templates or proceed

**Database**: Saves `knowledge_files_data[]` with templates extracted from chat/files

**Next**: User clicks "Next" to Step 4

---

### **Step 4: Knowledge File Content Generation**
**Component**: `KnowledgeFileContentForm` (`src/components/synapse/bootstrap-steps/KnowledgeFileContentForm.tsx`)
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
  - `refineKnowledgeFileContent()` - targeted edits (user specifies section or general request)
  - `regenerateKnowledgeFile()` - full regeneration
- Chat history saved per file
- Can navigate between files
- Can skip files (mark as "skip")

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
- Generates embeddings for each file

**User Input**:
- Watches progress bar
- Files are saved one by one
- Shows status for each file (saving → chunking → complete)

**Database**:
- `knowledge_files` table populated
- `project_metadata.tempProjectId` stored in session

**Next**: Auto-advance to Step 6

---

### **Step 6: Chunk Review (Optional)**
**Component**: `ChunkReviewBootstrapScreen` (existing component)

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

### **Step 7: AI Agent Roster** (3 Sub-Steps)
**Components**:
- `AIAgentRosterForm` (Step 7a)
- `AIAgentSystemPromptForm` (Step 7b)
- `AIAgentUsageGuidelinesForm` (Step 7c)

**Service**: `GeminiBootstrapClient` (multiple methods)

#### **Step 7a: Generate Agent Roster**
**Service**: `GeminiBootstrapClient.generateAIAgentRoster()`

**AI Processing**:
- Suggests 3-5 agents based on project:
  - `id`, `name`, `description`
  - `capabilities[]`
  - `priority` (1-5)

**User Input**:
- Reviews suggested agents
- Can add/remove agents
- Can edit agent names/descriptions
- Regenerates roster

**Database**: Saves `ai_agents_data[]` with basic info

#### **Step 7b: Generate System Prompts**
**Service**: `GeminiBootstrapClient.generateAgentSystemPrompt()`

**AI Processing**:
- For each agent, generates detailed system prompt (200-400 words)
- Includes project context and capabilities
- Customized per agent

**User Input**:
- Reviews system prompts
- Can edit prompts manually
- Can regenerate prompts

**Database**: Updates `ai_agents_data[]` with `system_prompt`

#### **Step 7c: Generate Usage Guidelines**
**Service**: `GeminiBootstrapClient.generateAgentUsageGuidelines()`

**AI Processing**:
- For each agent, generates markdown documentation:
  - When to use this agent
  - Capabilities overview
  - Example conversations
  - Best practices
  - Limitations
  - Recommended knowledge files

**User Input**:
- Reviews usage guidelines
- Can edit guidelines
- Can regenerate guidelines

**Database**: Updates `ai_agents_data[]` with `usage_guidelines`

**Next**: User clicks "Next" to Step 8

---

### **Step 8: Final Review & Create Project**
**Component**: `FinalReviewForm` (`src/components/synapse/bootstrap-steps/FinalReviewForm.tsx`)
**Service**: `SynapseBootstrapService.bootstrapProjectFromSession()`

**Display**:
- Summary of all choices:
  - Project name, description, mission, goals
  - List of knowledge files (titles, categories, preview)
  - List of AI agents (names, capabilities, preview)
- Final confirmation

**User Input**:
- Reviews everything
- Can go back to edit any step
- Clicks "Create Project"

**Processing** (Atomic Transaction via `SynapseBootstrapService.bootstrapProjectFromSession()`):
1. Creates project in `projects` table
2. Creates project settings in `project_settings` table
3. Adds user as owner in `project_members` table
4. Saves all knowledge files (already done in Step 5, but confirms)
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

---

## Key Service Integration Points

### **Services Used**:

1. **`BootstrapSessionService`** (`src/services/BootstrapSessionService.ts`)
   - `createSession()` - Create new session
   - `getSession()` - Load session
   - `updateSession()` - Update session data
   - `saveStep1Data()` - Save initial analysis
   - `saveStep2Data()` - Save project settings
   - `saveStep3Data()` - Save knowledge file templates
   - `completeSession()` - Mark session complete

2. **`GeminiBootstrapClient`** (`src/services/GeminiBootstrapClient.ts`)
   - `analyzeInitialPrompt()` - Step 1
   - `generateProjectSettings()` - Step 2
   - `generateKnowledgeFileTemplates()` - Step 3 (Quick Setup)
   - `generateKnowledgeFileContent()` - Step 4
   - `refineKnowledgeFileContent()` - Step 4 refinement
   - `regenerateKnowledgeFile()` - Step 4 regeneration
   - `generateAIAgentRoster()` - Step 7a
   - `generateAgentSystemPrompt()` - Step 7b
   - `generateAgentUsageGuidelines()` - Step 7c

3. **`SynapseBootstrapService`** (`src/services/SynapseBootstrapService.ts`)
   - `bootstrapProjectFromSession()` - Step 8 (final project creation)

4. **`SynapseKnowledgeChatService`** (`src/services/SynapseKnowledgeChatService.ts`)
   - `initializeSession()` - Step 3 (Synapse Chat option)
   - `processFileUpload()` - Step 3 (Synapse Chat option)
   - `sendMessage()` - Step 3 (Synapse Chat option)

---

## Implementation Plan for app-v2

### Components to Build:

1. **`BootstrapWizardModal.tsx`** ✅ (already started)
   - Step navigation (1-8)
   - Progress indicator
   - Footer with Previous/Next buttons
   - Handles session loading/resuming

2. **`InitialPromptStep.tsx`** ✅ (already started - needs update)
   - **TWO MODES**: Freeform + Guided toggle
   - Freeform: Textarea with examples
   - Guided: Form with 5 questions (type, industry, team size, timeline, objective)
   - Preview of synthesized prompt (guided mode)
   - "Analyze" button
   - Display AI analysis results

3. **`ProjectSettingsStep.tsx`** ✅ (already started)
   - AI suggestions display
   - Editable fields (name, description, mission, goals)
   - "Generate Suggestions" button

4. **`KnowledgeTemplatesChoiceStep.tsx`** (NEW - Step 3 Choice Screen)
   - Two option cards:
     - **Quick Setup** (Classic) - AI-suggested templates
     - **Synapse Chat** (Q&A) - Conversation-based extraction
   - Shows existing file count if any

5. **`KnowledgeTemplatesQuickSetupStep.tsx`** (NEW - Step 3a: Quick Setup)
   - Three-column layout:
     - Left: AI Suggested templates
     - Middle: Template Library
     - Right: Selected Templates (editable)
   - Add/remove/edit template metadata
   - Regenerate AI suggestions

6. **`SynapseChatModal.tsx`** (NEW - Step 3b: Synapse Chat)
   - Chat interface with Synapse AI
   - File upload (.txt, .md)
   - Conversation history
   - Template extraction cards
   - "Proceed to Refinement" button

7. **`KnowledgeContentStep.tsx`** (NEW - Step 4)
   - Per-file content generation with streaming
   - Chat interface for refinement
   - Markdown preview
   - Navigation between files
   - Skip file option

8. **`SaveFilesStep.tsx`** (NEW - Step 5)
   - Progress bar for file saving
   - Chunk generation status per file
   - "Saving to database..." indicator

9. **`ChunkReviewStep.tsx`** (NEW - Step 6)
   - Display chunks for each file
   - Confirm/regenerate options
   - Visual chunk boundaries

10. **`AgentRosterStep.tsx`** (NEW - Step 7a)
    - Display suggested agents
    - Add/remove/edit agents
    - Regenerate roster

11. **`AgentPromptsStep.tsx`** (NEW - Step 7b)
    - Display system prompts for each agent
    - Edit/regenerate prompts
    - Preview prompt

12. **`AgentGuidelinesStep.tsx`** (NEW - Step 7c)
    - Display usage guidelines for each agent
    - Edit/regenerate guidelines
    - Markdown preview

13. **`FinalReviewStep.tsx`** (NEW - Step 8)
    - Summary cards for all choices
    - Project overview
    - Files list with previews
    - Agents list with previews
    - "Create Project" button

### Store Updates:

`useBootstrapStore.ts` needs:
- State for all 8 steps
- **Initial prompt mode** (`freeform` | `guided`)
- **Guided answers** (for Step 1)
- **Step 3 choice** (`quick-setup` | `synapse-chat`)
- **Synapse chat session** state (for Step 3b)
- Actions for each step's AI calls
- Session persistence
- File-specific chat history
- Agent roster management

### Service Wiring:

All services already exist in `@shared/services`:
- ✅ `GeminiBootstrapClient` (all methods)
- ✅ `BootstrapSessionService` (CRUD + completion)
- ✅ `SynapseBootstrapService` (project creation)
- ✅ `SynapseKnowledgeChatService` (for Step 3b)
- ✅ Edge Functions (chunk generation)

---

## Differences from Original Implementation

### What We're Keeping:
- ✅ All 8 steps with same flow
- ✅ **TWO modes** for initial prompt (freeform + guided)
- ✅ **TWO options** for knowledge templates (Quick Setup + Synapse Chat)
- ✅ AI analysis and suggestions at each step
- ✅ Streaming content generation
- ✅ Chat-based refinement for knowledge files
- ✅ Chunk review workflow
- ✅ Agent roster generation with prompts (3 sub-steps)
- ✅ Final review before creation

### What We're Improving:
- 🎨 Single modal wizard instead of full-page screens
- 🔄 Better progress visualization
- 💾 Auto-save at each step
- ⏸️ Resume from any step
- 🎭 Modern UI with BrainSync design system

---

## Next Steps

1. **Update Step 1** to include both freeform and guided modes
2. **Build Step 3 choice screen** (Quick Setup vs Synapse Chat)
3. **Build Step 3a** (Quick Setup form with 3 columns)
4. **Build Step 3b** (Synapse Chat modal - can reuse existing component)
5. **Complete Steps 4-8** components
6. **Wire all services** to store
7. **Implement streaming UI** for content generation
8. **Add chat refinement** interface for Step 4
9. **Wire final project creation** in Step 8
10. **Test end-to-end flow** with real AI calls

---

## Migration Notes

**Import Existing Components**:
- We can import `SynapseKnowledgeChatModal` from `@shared/components/synapse/SynapseKnowledgeChatModal.tsx` if it's accessible
- Or we rebuild it in `app-v2` using the same service (`SynapseKnowledgeChatService`)

**Key Point**: The "Classic" button in `ProjectSelectionScreen.tsx` opens `SynapseBootstrapModal` - this is the component we need to replicate in `app-v2` with better UI.
