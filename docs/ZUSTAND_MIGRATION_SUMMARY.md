# Zustand Migration Summary - App-v2

## 📋 Overview

This document tracks the migration from React hooks to Zustand for production-ready global state management in `app-v2`. All stores now feature persistence, DevTools integration, and optimistic updates.

---

## ✅ Completed: Core Store Architecture

### 1. **useAuthStore** (`app-v2/src/stores/useAuthStore.ts`)

**Features:**
- ✅ localStorage persistence (user only)
- ✅ Auto-initialization on app load
- ✅ Supabase auth state listener
- ✅ DevTools integration with named actions

**API:**
```typescript
const { user, loading, error, signIn, signUp, signOut, initialize } = useAuthStore();
```

**Actions:**
- `initialize()` - Load user from Supabase, setup auth listener
- `signIn(email, password)` - Sign in with credentials
- `signUp(email, password)` - Create new account
- `signOut()` - Sign out and clear user
- `setUser(user)` - Manual user update
- `setError(error)` - Set error message

**Persistence:**
- Persists: `user`
- Restores on page reload

---

### 2. **useProjectStore** (`app-v2/src/stores/useProjectStore.ts`)

**Features:**
- ✅ localStorage persistence (projects + currentProject)
- ✅ Caching (won't reload if projects exist)
- ✅ Optimistic deletion
- ✅ DevTools integration

**API:**
```typescript
const { projects, currentProject, loading, error, loadProjects, refreshProjects, setCurrentProject, deleteProject } = useProjectStore();
```

**Actions:**
- `loadProjects(userId)` - Load projects (with caching)
- `refreshProjects(userId)` - Force reload projects
- `setCurrentProject(project)` - Set active project context
- `deleteProject(projectId)` - Delete and remove from local state
- `clearError()` - Clear error state

**Persistence:**
- Persists: `projects`, `currentProject`
- Caching strategy: Skip load if projects already exist

---

### 3. **useKnowledgeStore** (`app-v2/src/stores/useKnowledgeStore.ts`)

**Features:**
- ✅ Multi-select support (Set-based)
- ✅ Filters (status, type)
- ✅ Optimistic updates
- ✅ DevTools integration

**API:**
```typescript
const { files, selectedIds, filters, loading, error, loadFiles, refreshFiles, toggleSelection, setFilters } = useKnowledgeStore();
```

**Actions:**
- `loadFiles(projectId)` - Load knowledge files
- `refreshFiles(projectId)` - Force reload files
- `toggleSelection(id)` - Multi-select toggle
- `clearSelection()` - Clear all selections
- `setFilters(filters)` - Apply status/type filters
- `uploadFile(file, projectId)` - Upload (TODO: wire service)
- `reprocessFile(fileId)` - Reprocess (TODO: wire service)
- `deleteFile(fileId)` - Delete (TODO: wire service)

**State:**
- Uses `Set<string>` for efficient selection management
- Filter state for UI controls

---

### 4. **useAgentStore** (`app-v2/src/stores/useAgentStore.ts`)

**Features:**
- ✅ Full CRUD operations (placeholders ready)
- ✅ Optimistic updates
- ✅ DevTools integration

**API:**
```typescript
const { agents, loading, error, loadAgents, refreshAgents, createAgent, updateAgent, deleteAgent, toggleAgent } = useAgentStore();
```

**Actions:**
- `loadAgents(projectId)` - Load agents
- `refreshAgents(projectId)` - Force reload agents
- `createAgent(projectId, data)` - Create new agent (TODO: wire service)
- `updateAgent(agentId, data)` - Update agent (TODO: wire service)
- `deleteAgent(agentId)` - Delete agent (TODO: wire service)
- `toggleAgent(agentId)` - Toggle enabled status (TODO: wire service)

---

### 5. **useWorkspaceStore** (`app-v2/src/stores/useWorkspaceStore.ts`)

**Features:**
- ✅ Message history management
- ✅ Composing state
- ✅ Suggestions rail
- ✅ DevTools integration

**API:**
```typescript
const { conversationId, messages, composing, suggestions, loading, sendMessage, addMessage, setComposing } = useWorkspaceStore();
```

**Actions:**
- `setConversationId(id)` - Set active conversation
- `addMessage(message)` - Add message to history
- `setComposing(text)` - Update compose input
- `setSuggestions(suggestions)` - Set suggestion rail items
- `sendMessage(content)` - Send message (TODO: wire streaming buffer)
- `clearMessages()` - Clear conversation

**State:**
```typescript
interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
}
```

---

### 6. **useSettingsStore** (`app-v2/src/stores/useSettingsStore.ts`)

**Features:**
- ✅ localStorage persistence (full state)
- ✅ Keyboard shortcuts management
- ✅ Theme toggle
- ✅ DevTools integration

**API:**
```typescript
const { theme, shortcuts, setTheme, updateShortcut, resetShortcuts } = useSettingsStore();
```

**Actions:**
- `setTheme(theme)` - Toggle dark/light theme
- `updateShortcut(action, shortcut)` - Update keyboard shortcut
- `resetShortcuts()` - Reset to defaults

**Default Shortcuts:**
- `Ctrl+N` - New project
- `Ctrl+K` - Open search
- `Ctrl+B` - Toggle sidebar
- `Ctrl+S` - Save
- `Ctrl+W` - Close tab

**Persistence:**
- Persists: All settings (theme, shortcuts)

---

### 7. **useNetworkStore** (`app-v2/src/stores/useNetworkStore.ts`)

**Features:**
- ✅ Auto-detection (online/offline events)
- ✅ Pending writes counter
- ✅ DevTools integration
- ✅ Window event listeners

**API:**
```typescript
const { online, pendingWrites, setOnline, incrementPending, decrementPending, resetPending } = useNetworkStore();
```

**Actions:**
- `setOnline(online)` - Set network status
- `incrementPending()` - Add pending write
- `decrementPending()` - Remove pending write
- `resetPending()` - Clear pending writes

**Auto-Listeners:**
- Listens to `window.online` and `window.offline` events
- Updates state automatically

---

### 8. **useToastStore** (`app-v2/src/stores/useToastStore.ts`)

**Features:**
- ✅ Auto-dismiss with configurable duration
- ✅ Multiple toast types
- ✅ Unique ID generation
- ✅ DevTools integration

**API:**
```typescript
const { toasts, addToast, removeToast, clearAll } = useToastStore();
```

**Actions:**
- `addToast(message, type?, duration?)` - Show toast
- `removeToast(id)` - Dismiss specific toast
- `clearAll()` - Clear all toasts

**Toast Types:**
- `info` - Blue (default)
- `success` - Green
- `warning` - Orange
- `error` - Red

**Auto-Dismiss:**
- Default: 5 seconds
- Set `duration: 0` to disable auto-dismiss

---

## 🔄 Migration Status

### ✅ Completed
- [x] Install Zustand
- [x] Create all 8 Zustand stores
- [x] Add DevTools integration
- [x] Add persistence layer (Auth, Projects, Settings)
- [x] Add auto-initialization (Auth, Network)
- [x] Document store APIs
- [x] Zero linter errors

### 🚧 In Progress
- [ ] Update pages to use Zustand stores
- [ ] Remove old hook files (useAuthV2, useProjectsV2, etc.)
- [ ] Add Toast notification component
- [ ] Wire remaining modals

### 📋 Pending (Phase 2)
- [ ] Wire mutations (create/update/delete)
- [ ] Implement offline queue (useNetworkStore)
- [ ] Add IndexedDB cache layer
- [ ] Wire streaming buffer (useWorkspaceStore)
- [ ] Add permission pre-checks
- [ ] Bootstrap flow integration

---

## 📂 File Structure

```
app-v2/src/stores/
├── useAuthStore.ts       ✅ Complete (with persistence)
├── useProjectStore.ts    ✅ Complete (with persistence)
├── useKnowledgeStore.ts  ✅ Complete
├── useAgentStore.ts      ✅ Complete
├── useWorkspaceStore.ts  ✅ Complete
├── useSettingsStore.ts   ✅ Complete (with persistence)
├── useNetworkStore.ts    ✅ Complete (with auto-listeners)
└── useToastStore.ts      ✅ Complete

app-v2/src/stores/ (deprecated - to be removed)
├── useAuthV2.ts          ⚠️  Deprecated (use useAuthStore)
├── useProjectsV2.ts      ⚠️  Deprecated (use useProjectStore)
├── useKnowledgeV2.ts     ⚠️  Deprecated (use useKnowledgeStore)
├── useAgentsV2.ts        ⚠️  Deprecated (use useAgentStore)
├── useBootstrapV2.ts     ⚠️  Deprecated (will migrate to useBootstrapStore)
├── useWorkspaceV2.ts     ⚠️  Deprecated (use useWorkspaceStore)
├── useSettingsV2.ts      ⚠️  Deprecated (use useSettingsStore)
├── useNetworkV2.ts       ⚠️  Deprecated (use useNetworkStore)
└── useToastsV2.ts        ⚠️  Deprecated (use useToastStore)
```

---

## 🎯 Next Steps: Page Migration

### Phase 1: Update Pages to Use Zustand (Immediate)

**Files to Update:**

1. **`app-v2/src/pages/AuthPage.tsx`**
   - Replace `useAuthV2()` → `useAuthStore()`
   - Use `signIn`, `signUp`, `signOut` actions
   - Add toast notifications for errors

2. **`app-v2/src/pages/ProjectsPage.tsx`**
   - Replace `useProjectsV2()` → `useProjectStore()`
   - Replace `useAuthV2()` → `useAuthStore()`
   - Use `loadProjects`, `setCurrentProject` actions

3. **`app-v2/src/pages/KnowledgeListPage.tsx`**
   - Replace `useKnowledgeV2()` → `useKnowledgeStore()`
   - Replace `useProjectsV2()` → `useProjectStore()`
   - Replace `useAuthV2()` → `useAuthStore()`
   - Use `loadFiles` action

4. **`app-v2/src/pages/AgentsPage.tsx`**
   - Replace `useAgentsV2()` → `useAgentStore()`
   - Replace `useProjectsV2()` → `useProjectStore()`
   - Replace `useAuthV2()` → `useAuthStore()`
   - Use `loadAgents` action

5. **`app-v2/src/pages/BootstrapPage.tsx`**
   - Replace `useBootstrapV2()` → Create `useBootstrapStore()` (TBD)
   - Replace `useAuthV2()` → `useAuthStore()`

6. **`app-v2/src/components/layouts/Header.tsx`**
   - Replace `useProjectsV2()` → `useProjectStore()`
   - Replace `useAuthV2()` → `useAuthStore()`

---

## 🛠️ Phase 2: Build Remaining UI Components

### Missing Modal Components

1. **Create Project Modal** (`CreateProjectModal.tsx`)
   - Form with project name, description, settings
   - Uses Modal, Input, Textarea, Button components
   - Calls `useProjectStore().createProject()` (TODO)

2. **Delete Confirmation Modal** (`DeleteConfirmModal.tsx`)
   - Generic confirmation dialog
   - Uses Modal, Button components
   - Accepts onConfirm callback

3. **Agent Configuration Modal** (`AgentConfigModal.tsx`)
   - Form for agent name, role, API key
   - Uses Modal, Input, Select, Button components
   - Calls `useAgentStore().createAgent()` or `updateAgent()`

4. **Knowledge Upload Modal** (`KnowledgeUploadModal.tsx`)
   - File picker, drag & drop zone
   - Progress bar during upload
   - Uses Modal, Progress, Button components
   - Calls `useKnowledgeStore().uploadFile()`

5. **Settings Modal** (`SettingsModal.tsx`)
   - Tabs: General, Shortcuts, About
   - Theme toggle, keyboard shortcut editor
   - Uses Modal, Tabs, Input components
   - Reads from `useSettingsStore()`

### Additional UI Components

6. **Toast Container** (`ToastContainer.tsx`)
   - Renders toasts from `useToastStore()`
   - Fixed position, stacked toasts
   - Auto-dismiss animations
   - Uses `motion/react` for animations

7. **Offline Banner** (`OfflineBanner.tsx`)
   - Shows when `useNetworkStore().online === false`
   - Displays pending writes counter
   - Retry button for failed operations

8. **Permission Tooltip** (`PermissionTooltip.tsx`)
   - Wraps buttons/actions with permission checks
   - Shows tooltip when action not allowed
   - Uses role from `useAuthStore().user`

---

## 🔌 Phase 3: Wire Shared Services (Mutations)

### Project Mutations

**File**: `app-v2/src/stores/useProjectStore.ts`

Wire these methods to shared services:

```typescript
// TODO: Wire to @shared/services/project
createProject: async (data) => {
  const { ProjectService } = await import('@shared/services/project');
  const newProject = await ProjectService.createProject(data);
  // Update local state
},

updateProject: async (projectId, data) => {
  const { ProjectService } = await import('@shared/services/project');
  await ProjectService.updateProject(projectId, data);
  // Update local state
},

deleteProject: async (projectId) => {
  const { ProjectService } = await import('@shared/services/project');
  await ProjectService.deleteProject(projectId);
  // Remove from local state
}
```

### Knowledge Mutations

**File**: `app-v2/src/stores/useKnowledgeStore.ts`

```typescript
// TODO: Wire to @shared/services/KnowledgeProcessingService
uploadFile: async (file, projectId) => {
  const { KnowledgeProcessingService } = await import('@shared/services/KnowledgeProcessingService');
  await KnowledgeProcessingService.uploadKnowledgeFile(projectId, file);
  // Refresh files
},

reprocessFile: async (fileId) => {
  const { KnowledgeProcessingService } = await import('@shared/services/KnowledgeProcessingService');
  await KnowledgeProcessingService.reprocessFile(fileId);
  // Update file status
},

deleteFile: async (fileId) => {
  const { KnowledgeProcessingService } = await import('@shared/services/KnowledgeProcessingService');
  await KnowledgeProcessingService.deleteKnowledgeFile(fileId);
  // Remove from local state
}
```

### Agent Mutations

**File**: `app-v2/src/stores/useAgentStore.ts`

```typescript
// TODO: Wire to @shared/services/AgentService
createAgent: async (projectId, data) => {
  const { AgentService } = await import('@shared/services/AgentService');
  const newAgent = await AgentService.createAgent(projectId, data);
  // Update local state
},

updateAgent: async (agentId, data) => {
  const { AgentService } = await import('@shared/services/AgentService');
  await AgentService.updateAgent(agentId, data);
  // Update local state
},

deleteAgent: async (agentId) => {
  const { AgentService } = await import('@shared/services/AgentService');
  await AgentService.deleteAgent(agentId);
  // Remove from local state
}
```

---

## 🎨 Phase 4: Advanced Features

### Offline Reliability Layer

**IndexedDB Cache:**
- Read-through cache for projects, knowledge, agents
- Fallback to cache when offline
- Cache invalidation strategy

**Write-Ahead Queue:**
- Queue mutations when offline
- Retry on reconnect
- Show pending writes in UI (via `useNetworkStore`)

**Implementation:**
```typescript
// app-v2/src/services/offline/cache.ts
// app-v2/src/services/offline/writeQueue.ts
```

### Streaming Render Buffer

**File**: `app-v2/src/services/streaming/RenderBuffer.ts`

Wire to `useWorkspaceStore().sendMessage()`:

```typescript
const buffer = new StreamingRenderBuffer({
  onFlush: (text) => {
    useWorkspaceStore.getState().addMessage({
      id: generateId(),
      role: 'assistant',
      content: text,
      timestamp: new Date().toISOString()
    });
  },
  batchSize: 50,
  flushInterval: 16 // 60fps
});

// Stream tokens from Gemini API
for await (const token of geminiStream) {
  buffer.addToken(token);
}
```

### Permission Pre-checks

**File**: `app-v2/src/utils/permissions.ts`

```typescript
export const canCreateProject = (user: User) => {
  // Check role, subscription, etc.
  return user.role === 'admin' || user.role === 'member';
};

export const canDeleteProject = (user: User, project: Project) => {
  return user.id === project.owner_id || user.role === 'admin';
};
```

Use in UI:
```typescript
<Button
  disabled={!canCreateProject(user)}
  title={!canCreateProject(user) ? 'Upgrade to create more projects' : ''}
>
  Create Project
</Button>
```

---

## 📊 Benefits of Zustand Migration

### 1. **Developer Experience**
- ✅ Redux DevTools integration
- ✅ Named actions for debugging
- ✅ Time-travel debugging
- ✅ Action replay

### 2. **Performance**
- ✅ Selective re-renders (granular subscriptions)
- ✅ No context provider wrapper
- ✅ Minimal boilerplate

### 3. **Persistence**
- ✅ Automatic localStorage sync
- ✅ Partial state persistence
- ✅ Restore on page reload

### 4. **Offline Support**
- ✅ Network status tracking
- ✅ Pending writes queue
- ✅ Retry mechanism (ready to implement)

### 5. **Type Safety**
- ✅ Full TypeScript support
- ✅ Inferred types from store
- ✅ Type-safe actions

---

## 🧪 Testing Strategy

### Unit Tests (Vitest)

```typescript
// app-v2/src/stores/__tests__/useAuthStore.test.ts
import { useAuthStore } from '../useAuthStore';

describe('useAuthStore', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, loading: false, error: null });
  });

  it('should sign in user', async () => {
    await useAuthStore.getState().signIn('test@example.com', 'password');
    expect(useAuthStore.getState().user).toBeTruthy();
  });
});
```

### Integration Tests

```typescript
// Test full flow: Auth → Projects → Knowledge
it('should load projects after sign in', async () => {
  await useAuthStore.getState().signIn('test@example.com', 'password');
  const user = useAuthStore.getState().user;

  await useProjectStore.getState().loadProjects(user.id);
  expect(useProjectStore.getState().projects.length).toBeGreaterThan(0);
});
```

---

## 📚 Usage Examples

### Sign In Flow

```typescript
// In AuthPage.tsx
const { signIn, loading, error } = useAuthStore();
const { addToast } = useToastStore();

const handleSignIn = async (email: string, password: string) => {
  try {
    await signIn(email, password);
    addToast('Welcome back!', 'success');
    navigate('/projects');
  } catch (err) {
    addToast(error || 'Failed to sign in', 'error');
  }
};
```

### Load Projects

```typescript
// In ProjectsPage.tsx
const { user } = useAuthStore();
const { projects, loading, error, loadProjects } = useProjectStore();

useEffect(() => {
  if (user) {
    loadProjects(user.id);
  }
}, [user, loadProjects]);
```

### Multi-Select Knowledge Files

```typescript
// In KnowledgeListPage.tsx
const { files, selectedIds, toggleSelection } = useKnowledgeStore();

const handleBatchDelete = async () => {
  for (const id of selectedIds) {
    await deleteFile(id);
  }
  clearSelection();
};
```

### Show Offline Banner

```typescript
// In App.tsx or Header.tsx
const { online, pendingWrites } = useNetworkStore();

{!online && (
  <OfflineBanner pendingWrites={pendingWrites} />
)}
```

---

## 🚀 Deployment Checklist

Before going to production:

- [ ] Complete page migration to Zustand
- [ ] Remove deprecated hook files
- [ ] Add unit tests for all stores
- [ ] Add integration tests for critical flows
- [ ] Implement offline queue
- [ ] Add error boundaries
- [ ] Add analytics tracking
- [ ] Test persistence across page reloads
- [ ] Test auth flow (sign in, sign out, session restore)
- [ ] Test offline/online transitions
- [ ] Verify DevTools work in development
- [ ] Ensure no console errors/warnings

---

## 📖 References

- [Zustand Documentation](https://github.com/pmndrs/zustand)
- [Zustand Best Practices](https://github.com/pmndrs/zustand/wiki/Best-Practices)
- [Redux DevTools Extension](https://github.com/reduxjs/redux-devtools)
- [Original Migration Plan](./app-v2-migration.md)
- [Read-Only Data Wiring Plan](../ui-component-migration-strategy.plan.md)

---

**Last Updated**: October 29, 2025
**Status**: ✅ Core stores complete, pending page migration
**Next Milestone**: Update all pages to use Zustand stores

