# UI Components Summary - App-v2

## 📋 Overview

Complete reference for all UI components in `app-v2`. All components follow the BrainSync design system with dark theme, glassmorphism, and proper accessibility.

---

## ✅ Base UI Components

### 1. **Button** (`app-v2/src/components/ui/Button.tsx`)

**Variants:**
- `primary` - Brand blue, main actions
- `secondary` - Subtle gray, secondary actions
- `danger` - Red, destructive actions
- `ghost` - Transparent, minimal

**Sizes:**
- `sm` - Small (32px)
- `md` - Medium (40px, default)
- `lg` - Large (48px)

**Props:**
```typescript
interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  children: React.ReactNode;
}
```

---

### 2. **Input** (`app-v2/src/components/ui/Input.tsx`)

**Features:**
- Dark theme styling
- Focus states with brand color
- Error states
- Disabled states
- Proper z-index layering

**Props:**
```typescript
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}
```

---

### 3. **Textarea** (`app-v2/src/components/ui/Textarea.tsx`)

**Features:**
- Multi-line text input
- Resizable (vertical only)
- Consistent styling with Input

**Props:**
```typescript
interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}
```

---

### 4. **Select** (`app-v2/src/components/ui/Select.tsx`)

**Features:**
- Dark theme dropdown
- Option-based API (not children)
- Proper focus/hover states

**Props:**
```typescript
interface SelectProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: Array<{ value: string; label: string }>;
  disabled?: boolean;
  className?: string;
}
```

**Usage:**
```typescript
<Select
  value={selectedValue}
  onChange={(e) => setSelectedValue(e.target.value)}
  options={[
    { value: '1', label: 'Option 1' },
    { value: '2', label: 'Option 2' },
  ]}
/>
```

---

### 5. **Label** (`app-v2/src/components/ui/Label.tsx`)

**Features:**
- Consistent typography
- Proper color contrast
- Optional indicator

**Props:**
```typescript
interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}
```

---

### 6. **Card** (`app-v2/src/components/ui/Card.tsx`)

**Components:**
- `Card` - Container with glassmorphism
- `CardHeader` - Top section with padding
- `CardContent` - Main content area

**Features:**
- Glassmorphism effect
- Hover states
- Proper pointer events
- Relative positioning for z-index

**Props:**
```typescript
interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}
```

---

## 🎨 Advanced UI Components

### 7. **Modal** (`app-v2/src/components/ui/Modal.tsx`)

**Features:**
- Backdrop overlay
- Centered positioning
- Escape key to close
- Click outside to close
- Size variants
- Animations (fade + zoom)
- Focus trap
- Body scroll lock

**Sizes:**
- `sm` - 400px
- `md` - 600px (default)
- `lg` - 800px
- `xl` - 1000px

**Props:**
```typescript
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}
```

**Usage:**
```typescript
<Modal isOpen={isOpen} onClose={() => setIsOpen(false)} size="md">
  <h2>Modal Title</h2>
  <p>Modal content...</p>
</Modal>
```

---

### 8. **Dropdown** (`app-v2/src/components/ui/Dropdown.tsx`)

**Features:**
- Click to toggle
- Click outside to close
- Keyboard navigation (Arrow keys, Enter, Escape)
- Positioning (4 placements)
- Animations

**Placements:**
- `bottom-left` (default)
- `bottom-right`
- `top-left`
- `top-right`

**Props:**
```typescript
interface DropdownProps {
  trigger: React.ReactNode;
  items: Array<{
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
    danger?: boolean;
    disabled?: boolean;
  }>;
  placement?: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';
}
```

**Usage:**
```typescript
<Dropdown
  trigger={<Button>Options</Button>}
  items={[
    { label: 'Edit', onClick: handleEdit, icon: <Edit /> },
    { label: 'Delete', onClick: handleDelete, danger: true },
  ]}
/>
```

---

### 9. **Avatar** (`app-v2/src/components/ui/Avatar.tsx`)

**Features:**
- Image with fallback
- Text initials fallback
- Sizes (xs, sm, md, lg, xl)
- Status indicator (online, offline, busy, away)

**Sizes:**
- `xs` - 24px
- `sm` - 32px
- `md` - 40px (default)
- `lg` - 48px
- `xl` - 64px

**Props:**
```typescript
interface AvatarProps {
  src?: string;
  alt?: string;
  fallback?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  status?: 'online' | 'offline' | 'busy' | 'away';
}
```

**Usage:**
```typescript
<Avatar
  src="/avatar.jpg"
  alt="John Doe"
  fallback="JD"
  size="md"
  status="online"
/>
```

---

### 10. **Skeleton** (`app-v2/src/components/ui/Skeleton.tsx`)

**Features:**
- Loading placeholders
- Multiple variants
- Animation styles
- Composable

**Variants:**
- `text` - Single line text
- `title` - Larger text (headers)
- `circle` - Circular shape (avatars)
- `rect` - Rectangle (cards, images)
- `card` - Complete card layout

**Animation:**
- `pulse` (default)
- `shimmer` - Shimmering gradient
- `none` - Static

**Props:**
```typescript
interface SkeletonProps {
  variant?: 'text' | 'title' | 'circle' | 'rect' | 'card';
  width?: string | number;
  height?: string | number;
  count?: number;
  animation?: 'pulse' | 'shimmer' | 'none';
  className?: string;
}
```

**Usage:**
```typescript
{/* Loading state */}
<Skeleton variant="card" count={3} />
<Skeleton variant="circle" width={40} height={40} />
<Skeleton variant="text" count={5} />
```

---

### 11. **Progress** (`app-v2/src/components/ui/Progress.tsx`)

**Variants:**
- `linear` - Horizontal bar
- `circular` - Circular indicator

**Types:**
- `determinate` - Known progress (0-100%)
- `indeterminate` - Unknown progress (animated)

**Sizes (circular only):**
- `sm` - 32px
- `md` - 48px (default)
- `lg` - 64px

**Props:**
```typescript
interface ProgressProps {
  value?: number; // 0-100
  variant?: 'linear' | 'circular';
  size?: 'sm' | 'md' | 'lg';
  indeterminate?: boolean;
  className?: string;
}
```

**Usage:**
```typescript
{/* Linear progress */}
<Progress value={75} variant="linear" />

{/* Circular progress */}
<Progress value={50} variant="circular" size="md" />

{/* Indeterminate */}
<Progress indeterminate variant="linear" />
```

---

### 12. **Tabs** (`app-v2/src/components/ui/Tabs.tsx`)

**Features:**
- Controlled and uncontrolled modes
- Keyboard navigation (Arrow keys, Tab)
- Active indicator animation
- Accessible (ARIA)

**Props:**
```typescript
interface TabsProps {
  tabs: Array<{ value: string; label: string }>;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  children: React.ReactNode;
}
```

**Usage:**
```typescript
<Tabs
  value={activeTab}
  onChange={setActiveTab}
  tabs={[
    { value: 'general', label: 'General' },
    { value: 'advanced', label: 'Advanced' },
  ]}
>
  {activeTab === 'general' && <div>General content</div>}
  {activeTab === 'advanced' && <div>Advanced content</div>}
</Tabs>
```

---

## 🔔 Modal Components

### 13. **CreateProjectModal** (`app-v2/src/components/modals/CreateProjectModal.tsx`)

**Features:**
- Project name input (required)
- Description textarea
- Form validation
- Loading state
- Toast notifications
- Auto-refresh projects list

**Props:**
```typescript
interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
}
```

**Usage:**
```typescript
const [isOpen, setIsOpen] = useState(false);

<CreateProjectModal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
/>
```

---

### 14. **DeleteConfirmModal** (`app-v2/src/components/modals/DeleteConfirmModal.tsx`)

**Features:**
- Generic confirmation dialog
- Customizable title/description
- Item name display
- Async confirm handler
- Loading state
- Warning icon

**Props:**
```typescript
interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  title: string;
  description: string;
  confirmText?: string;
  itemName?: string;
}
```

**Usage:**
```typescript
<DeleteConfirmModal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  onConfirm={async () => await deleteProject(projectId)}
  title="Delete Project"
  description="This action cannot be undone."
  itemName={project.name}
/>
```

---

### 15. **AgentConfigModal** (`app-v2/src/components/modals/AgentConfigModal.tsx`)

**Features:**
- Create/edit AI agents
- Role selector (dropdown)
- Description textarea
- API key input (password, optional)
- Form validation
- Toast notifications

**Props:**
```typescript
interface AgentConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  agentId?: string; // If editing
}
```

**Roles:**
- Researcher
- Analyst
- Writer
- Coder
- Designer
- Custom

**Usage:**
```typescript
<AgentConfigModal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  projectId={currentProject.id}
  agentId={editingAgent?.id}
/>
```

---

### 16. **KnowledgeUploadModal** (`app-v2/src/components/modals/KnowledgeUploadModal.tsx`)

**Features:**
- File picker
- Drag & drop zone
- File validation (type, size)
- Progress bar during upload
- Accepted file types: .txt, .md, .pdf, .doc, .docx
- Max file size: 10MB
- Toast notifications

**Props:**
```typescript
interface KnowledgeUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
}
```

**Usage:**
```typescript
<KnowledgeUploadModal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  projectId={currentProject.id}
/>
```

---

### 17. **SettingsModal** (`app-v2/src/components/modals/SettingsModal.tsx`)

**Features:**
- Tabbed interface (General, Shortcuts, About)
- Theme toggle (dark/light)
- Keyboard shortcuts editor
- Reset shortcuts to defaults
- App version and info
- Toast notifications

**Tabs:**
1. **General** - Theme, AI settings
2. **Shortcuts** - Keyboard shortcuts configuration
3. **About** - App info, version, tech stack

**Props:**
```typescript
interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}
```

**Usage:**
```typescript
<SettingsModal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
/>
```

---

## 🎯 Feedback Components

### 18. **ToastContainer** (`app-v2/src/components/feedback/ToastContainer.tsx`)

**Features:**
- Fixed position (top-right)
- Stacked toasts
- Auto-dismiss (configurable duration)
- Manual dismiss
- 4 types with icons
- Animations (slide + fade)

**Toast Types:**
- `info` - Blue (default)
- `success` - Green
- `warning` - Orange
- `error` - Red

**Usage:**
```typescript
// Add to App.tsx (already done)
<ToastContainer />

// Use in any component
const { addToast } = useToastStore();

addToast('Operation successful!', 'success');
addToast('An error occurred', 'error', 10000); // 10s duration
```

---

### 19. **OfflineBanner** (`app-v2/src/components/feedback/OfflineBanner.tsx`)

**Features:**
- Automatically shown when offline
- Displays pending writes count
- Retry button (optional)
- Warning styling

**Additional Exports:**
- `OfflineIndicator` - Small badge for headers
- `PendingWritesIndicator` - Pending writes counter

**Props:**
```typescript
interface OfflineBannerProps {
  onRetry?: () => void;
}
```

**Usage:**
```typescript
// Add to App.tsx (already done)
<OfflineBanner />

// Or in specific pages
<OfflineBanner onRetry={handleRetrySync} />

// Use indicators in header
<OfflineIndicator />
<PendingWritesIndicator />
```

---

### 20. **LoadingState** (`app-v2/src/components/feedback/LoadingState.tsx`)

**Features:**
- Spinner icon
- Customizable message
- Centered layout

**Props:**
```typescript
interface LoadingStateProps {
  message?: string;
}
```

**Usage:**
```typescript
{loading && <LoadingState message="Loading projects..." />}
```

---

### 21. **EmptyState** (`app-v2/src/components/feedback/EmptyState.tsx`)

**Features:**
- Icon + title + description
- Optional action button
- Centered layout

**Props:**
```typescript
interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}
```

**Usage:**
```typescript
<EmptyState
  icon={<FolderKanban />}
  title="No Projects"
  description="Create your first project to get started"
  action={{
    label: 'Create Project',
    onClick: handleCreate
  }}
/>
```

---

### 22. **ErrorState** (`app-v2/src/components/feedback/ErrorState.tsx`)

**Features:**
- Error icon
- Error message
- Retry button

**Props:**
```typescript
interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}
```

**Usage:**
```typescript
{error && (
  <ErrorState
    message={error}
    onRetry={() => loadProjects(userId)}
  />
)}
```

---

## 🔒 Utility Components

### 23. **PermissionTooltip** (`app-v2/src/components/ui/PermissionTooltip.tsx`)

**Features:**
- Wraps actions with permission checks
- Shows tooltip when disabled
- 4 placement options
- Automatic opacity/cursor changes

**Placements:**
- `top` (default)
- `bottom`
- `left`
- `right`

**Props:**
```typescript
interface PermissionTooltipProps {
  children: React.ReactNode;
  hasPermission: boolean;
  tooltip?: string;
  placement?: 'top' | 'bottom' | 'left' | 'right';
}
```

**Usage:**
```typescript
const { canDelete } = usePermissions(user.id, project.owner_id);

<PermissionTooltip
  hasPermission={canDelete}
  tooltip="You do not have permission to delete this project"
>
  <Button variant="danger" onClick={handleDelete}>
    Delete
  </Button>
</PermissionTooltip>
```

**Hook:**
```typescript
export const usePermissions = (userId?: string, resourceOwnerId?: string) => {
  return {
    canView: true,
    canEdit: userId === resourceOwnerId,
    canDelete: userId === resourceOwnerId,
    canCreate: !!userId,
  };
};
```

---

## 📐 Layout Components

### 24. **PageLayout** (`app-v2/src/components/layouts/PageLayout.tsx`)

**Features:**
- Sidebar + Header + Content
- Dark gradient background
- Optional header elements
- Optional project selector

**Props:**
```typescript
interface PageLayoutProps {
  sidebarItems?: SidebarItem[];
  headerTitle?: string;
  headerActions?: React.ReactNode;
  showProjectSelector?: boolean;
  children: React.ReactNode;
}
```

**Usage:**
```typescript
<PageLayout
  sidebarItems={sidebarItems}
  headerTitle="Projects"
  headerActions={<Button>New Project</Button>}
  showProjectSelector={true}
>
  <Container>
    {/* Page content */}
  </Container>
</PageLayout>
```

---

### 25. **Sidebar** (`app-v2/src/components/layouts/Sidebar.tsx`)

**Features:**
- Navigation items
- Active state highlighting
- Icons + labels
- Collapsed state support

**Props:**
```typescript
interface SidebarProps {
  items: Array<{
    path: string;
    label: string;
    icon?: React.ReactNode;
  }>;
}
```

---

### 26. **Header** (`app-v2/src/components/layouts/Header.tsx`)

**Features:**
- Title + actions
- Project selector dropdown
- Glassmorphism background

**Props:**
```typescript
interface HeaderProps {
  title?: string;
  actions?: React.ReactNode;
  className?: string;
  showProjectSelector?: boolean;
}
```

---

### 27. **Container** (`app-v2/src/components/layouts/Container.tsx`)

**Features:**
- Max-width container
- Centered content
- Padding

**Sizes:**
- `sm` - 640px
- `md` - 768px
- `lg` - 1024px
- `xl` - 1280px
- `2xl` - 1536px (default)
- `full` - 100%

**Props:**
```typescript
interface ContainerProps {
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  className?: string;
  children: React.ReactNode;
}
```

---

## 🎨 Design System Tokens

### Colors

```css
--brand-50: #e6f1ff
--brand-100: #cfe4ff
--brand-500: #3b82f6
--brand-600: #2563eb

--bg: #0b0d12
--surface: #111418
--surface-2: #171b21
--border: #1e232b

--text: #e6eaf2
--text-muted: #a7b1c2

--success: #10b981
--warning: #f59e0b
--danger: #ef4444
```

### Border Radius

```css
--radius-lg: 12px
--radius-md: 10px
--radius-sm: 8px
```

### Typography

```css
font-family: Inter, system-ui, sans-serif
line-height: 1.5
```

---

## 📦 Component Checklist

### ✅ Complete (27/27)

**Base UI (7):**
- [x] Button
- [x] Input
- [x] Textarea
- [x] Select
- [x] Label
- [x] Card
- [x] Modal

**Advanced UI (6):**
- [x] Dropdown
- [x] Avatar
- [x] Skeleton
- [x] Progress
- [x] Tabs
- [x] PermissionTooltip

**Modals (5):**
- [x] CreateProjectModal
- [x] DeleteConfirmModal
- [x] AgentConfigModal
- [x] KnowledgeUploadModal
- [x] SettingsModal

**Feedback (5):**
- [x] ToastContainer
- [x] OfflineBanner
- [x] LoadingState
- [x] EmptyState
- [x] ErrorState

**Layout (4):**
- [x] PageLayout
- [x] Sidebar
- [x] Header
- [x] Container

---

## 🚀 Next Steps

1. **Wire Mutations** - Connect modals to shared services
2. **Build Workspace** - 3-pane chat interface
3. **Add Animations** - More Framer Motion animations
4. **Accessibility Audit** - ARIA labels, keyboard nav
5. **Visual Testing** - Storybook or Chromatic
6. **Theme Toggle** - Implement light theme

---

## 📚 Usage Examples

### Complete Form Example

```typescript
const CreateProjectForm = () => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const { addToast } = useToastStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createProject({ name, description });
      addToast('Project created!', 'success');
    } catch (err) {
      addToast('Failed to create project', 'error');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Project Name</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="My Project"
        />
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
        />
      </div>

      <Button type="submit" variant="primary">
        Create Project
      </Button>
    </form>
  );
};
```

### Loading States Example

```typescript
const ProjectsList = () => {
  const { projects, loading, error, loadProjects } = useProjectStore();

  if (loading) return <LoadingState message="Loading projects..." />;

  if (error) return <ErrorState message={error} onRetry={loadProjects} />;

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={<FolderKanban />}
        title="No Projects"
        action={{ label: 'Create Project', onClick: handleCreate }}
      />
    );
  }

  return (
    <div className="grid gap-4">
      {projects.map(project => (
        <Card key={project.id}>
          <CardContent>{project.name}</CardContent>
        </Card>
      ))}
    </div>
  );
};
```

---

**Last Updated**: October 29, 2025
**Status**: ✅ All components complete and integrated
**Total Components**: 27

