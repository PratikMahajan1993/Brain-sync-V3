# Synapse Chat Modal Integration Plan

## Overview
Integrate the Synapse Knowledge Chat modal into the classic bootstrap process as an alternative to the Quick Setup flow in Step 3.

## Key Changes

### 1. Choice Screen Component ✅
**File**: `src/components/synapse/bootstrap-steps/KnowledgeFileTemplatesChoiceScreen.tsx`
- Created component showing two options:
  - **Quick Setup**: AI-suggested templates, template library, custom templates
  - **Synapse Chat**: Upload files, AI conversation, content refinement
- Shows count of existing files if Synapse Chat was used first

### 2. Modified SynapseKnowledgeChatService ✅
**File**: `src/services/SynapseKnowledgeChatService.ts`
- Added `saveToBootstrapSession()` method:
  - Saves to `knowledge_files_data` JSONB field (not `knowledge_files` table)
  - Project doesn't exist yet during bootstrap
  - Files will be created later when project is created (Step 8)
- Kept `saveAndTriggerChunking()` for non-bootstrap contexts (deprecated)

### 3. Updated ContentRefinementScreen ✅
**File**: `src/components/synapse/knowledge-chat/ContentRefinementScreen.tsx`
- Changed `handleAccept()` to use `saveToBootstrapSession()` instead of `saveAndTriggerChunking()`
- Removed dependency on `fileId` from project creation

### 4. Modify SynapseBootstrapModal (TODO)
**File**: `src/components/synapse/SynapseBootstrapModal.tsx`

Add state:
```typescript
const [step3Choice, setStep3Choice] = useState<'none' | 'quick-setup' | 'synapse-chat'>('none');
const [showSynapseChatModal, setShowSynapseChatModal] = useState(false);
```

Modify Step 3 rendering:
1. If `step3Choice === 'none'`: Show `KnowledgeFileTemplatesChoiceScreen`
2. If `step3Choice === 'quick-setup'`: Show `KnowledgeFileTemplatesForm` (existing)
3. If `step3Choice === 'synapse-chat'`: Show `SynapseKnowledgeChatModal` overlay

After Synapse Chat completes:
- Merge extracted templates into `sessionData.knowledge_files_data`
- Set `step3Choice` to `'quick-setup'` to show Quick Setup form
- User can then add more templates or proceed to Step 4

### 5. Update Template Generation (TODO)
**File**: `src/services/GeminiBootstrapClient.ts`

Modify `generateKnowledgeFileTemplates()`:
- Add parameter: `existingFiles?: BootstrapKnowledgeFile[]`
- Update prompt to mention existing files
- Instruct AI to avoid suggesting duplicates
- Consider existing content when suggesting complementary templates

```typescript
static async generateKnowledgeFileTemplates(
  projectData: {...},
  sessionId: string,
  existingFiles?: BootstrapKnowledgeFile[]
): Promise<BootstrapKnowledgeFile[]>
```

### 6. Update KnowledgeFileTemplatesForm (TODO)
**File**: `src/components/synapse/bootstrap-steps/KnowledgeFileTemplatesForm.tsx`

- Already handles files with content vs empty templates
- Make sure it properly distinguishes:
  - Files from Synapse Chat (have `currentContent` already)
  - Empty templates (need content generation in Step 4)
- Step 4 should skip files that already have content

## Data Flow

### Bootstrap Session Schema
- `knowledge_files_data` (JSONB): Array of `BootstrapKnowledgeFile[]`
  - Files from Synapse Chat: `currentContent` is populated
  - Templates from Quick Setup: `currentContent` is empty
  - All stored here until project is created

### Step 3 Flow
1. User sees choice screen
2. Option A: Quick Setup
   - Select templates → Save to `knowledge_files_data` (no content)
   - Proceed to Step 4 for content generation
3. Option B: Synapse Chat
   - Upload files → Extract templates → Refine content
   - Save to `knowledge_files_data` (with content)
   - After completion, show Quick Setup to add more templates
   - Or proceed directly to Step 4 (skip content gen for files with content)

### Step 4 Flow
- Generate content only for files without `currentContent`
- Files from Synapse Chat already have content, so they're skipped
- Save all files back to `knowledge_files_data`

### Step 8 (Project Creation)
- `SynapseBootstrapService.bootstrapProjectFromSession()` reads `knowledge_files_data`
- Creates actual `knowledge_files` in database
- Triggers chunking for all files

## Implementation Checklist

- [x] Create KnowledgeFileTemplatesChoiceScreen component
- [x] Add saveToBootstrapSession method to SynapseKnowledgeChatService
- [x] Update ContentRefinementScreen to use saveToBootstrapSession
- [ ] Modify SynapseBootstrapModal Step 3 to show choice screen
- [ ] Add state management for Step 3 choice
- [ ] Integrate SynapseKnowledgeChatModal into bootstrap flow
- [ ] Handle merging templates after chat completion
- [ ] Update GeminiBootstrapClient.generateKnowledgeFileTemplates to consider existing files
- [ ] Test complete flow (Choice → Chat → Quick Setup → Step 4)
- [ ] Test Quick Setup flow (unchanged)
- [ ] Verify files are properly created in Step 8

