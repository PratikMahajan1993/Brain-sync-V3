# Original Web App - State Management

## AuthContext (`src/contexts/AuthContext.tsx`)

Purpose: Manage authenticated user session, loading states, and auth actions.

Key state:
- `user: User | null`
- `loading: boolean`
- `error: string | null`

Initialization:
```28:80:src/contexts/AuthContext.tsx
useEffect(() => {
  let isMounted = true;
  const initializeAuth = async () => {
    const timeoutId = setTimeout(() => {
      if (isMounted) setState(prev => ({ ...prev, loading: false }));
    }, 3000);
    try {
      if (isMounted) setState(prev => ({ ...prev, loading: true, error: null }));
      const { data: { user: testUser } } = await supabase.auth.getUser();
      if (isMounted) {
        clearTimeout(timeoutId);
        setState({ user: testUser, loading: false, error: null });
      }
    } catch (error) {
      if (isMounted) {
        clearTimeout(timeoutId);
        setState({ user: null, loading: false, error: null });
      }
    }
  };
  initializeAuth();
  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
    if (isMounted) setState(prev => ({ ...prev, user: session?.user || null, loading: false }));
  });
  return () => { isMounted = false; subscription.unsubscribe(); };
}, []);
```

Actions exposed:
- `login(credentials)` → `AuthService.login`
- `register(credentials)` → `AuthService.register`
- `logout()` → `AuthService.logout`
- `updateProfile(updates)` → `AuthService.updateProfile`
- `resetPassword(email)` → `AuthService.resetPassword`

## ProjectContext (`src/contexts/ProjectContext.tsx`)

Purpose: Load projects, manage current project selection, and project membership actions.

Key state:
- `projects: ProjectWithMembers[]`
- `currentProject: ProjectWithMembers | null`
- `loading: boolean`
- `error: string | null`

Load projects:
```25:47:src/contexts/ProjectContext.tsx
const loadProjects = useCallback(async () => {
  if (!user) return;
  setState(prev => ({ ...prev, loading: true, error: null }));
  const projects = await ProjectService.getProjectsForUser(user.id);
  setState(prev => ({ ...prev, projects, loading: false }));
}, [user]);
```

CRUD and membership:
- `createProject(data)` → `ProjectService.createProject`
- `updateProject(projectId, data)` → `ProjectService.updateProject`
- `deleteProject(projectId)` → `ProjectService.deleteProject`
- `selectProject(project | null)` → update `currentProject`
- `inviteMember(projectId, data)` → `ProjectService.inviteMember`
- `updateMemberRole(projectId, memberId, role)` → `ProjectService.updateMemberRole`
- `removeMember(projectId, memberId)` → `ProjectService.removeMember`
- `loadProjectDetails(projectId)` → fetch details
- `refreshProjects()` → reload via `loadProjects`

Lifecycle:
```219:234:src/contexts/ProjectContext.tsx
useEffect(() => {
  if (user) {
    loadProjects();
  } else {
    setState({ projects: [], currentProject: null, loading: false, error: null });
  }
}, [user, loadProjects]);
```

## NavigationContext

Purpose: Manage top-level view mode inside workspace (e.g., `test-dashboard`, `rag-test`, etc.). Used by `AppContent`.

Files:
- `src/contexts/NavigationContext.tsx` (not opened here), referenced in `src/App.tsx`.

## Workspace State
- `PermissionBasedWorkspace` handles per-project workspace UI according to user permissions.
- `SynapseSidebar` renders chat/knowledge/agent panels (local component state).

## State Management Summary
- Context-based global state: Auth, Project, Navigation.
- Service calls (Supabase + business logic) are encapsulated in `src/services/*`.
- Components consume contexts and call services via context methods or directly where appropriate.
