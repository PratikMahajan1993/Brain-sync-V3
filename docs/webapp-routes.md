# Original Web App - Routes and Navigation

## Top-level Router

```202:229:src/App.tsx
function App() {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <ProjectProvider>
          <NavigationProvider>
            <Routes>
              {/* Q&A Bootstrap Routes */}
              <Route path="/bootstrap/qna" element={<QnABootstrapLauncher />} />
              <Route path="/bootstrap/qna/:sessionId" element={<QnAConversationModal />} />
              <Route path="/bootstrap/review/:sessionId" element={<BlueprintReviewScreen />} />
              <Route path="/bootstrap/generate/:sessionId" element={<FileGenerationScreen />} />
              <Route path="/bootstrap/chunks/:sessionId" element={<ChunkReviewBootstrapScreen />} />
              <Route path="/bootstrap/specialists/:sessionId" element={<AISpecialistSetupScreen />} />

              {/* Test Routes */}
              <Route path="/test/chunking" element={<KnowledgeFileChunkingTest />} />
              <Route path="/test/synapse-knowledge-chat" element={<SynapseKnowledgeChatTest />} />

              {/* Main App Routes */}
              <Route path="/*" element={<AppContent />} />
            </Routes>
          </NavigationProvider>
        </ProjectProvider>
      </AuthProvider>
    </Router>
  );
}
```

## AppContent Flow (Authenticated Shell)
- When not authenticated: `AuthScreen`.
- When authenticated but no project selected: `AppHeader` + `ProjectSelectionScreen`.
- When a project is selected: workspace area with optional test dashboards.

```157:187:src/App.tsx
if (!currentProject) {
  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader onLogout={logout} />
      <ProjectSelectionScreen />
    </div>
  );
}

// Selected project
return (
  <div className="min-h-screen bg-gray-50">
    <AppHeader onBackToProjects={handleBackToProjects} onLogout={logout} />
    {currentView === 'test-dashboard' ? (
      <KnowledgeFileChunkingTest />
    ) : currentView === 'rag-test' ? (
      <RAGTestingScreen />
    ) : (
      <div className="flex h-[calc(100vh-64px)]">
        <div className="flex-1">
          <PermissionBasedWorkspace currentUser={currentUser} />
        </div>
        <SynapseSidebar />
      </div>
    )}
  </div>
);
```

## Route Inventory
- Bootstrap (Q&A and generation):
  - `/bootstrap/qna`
  - `/bootstrap/qna/:sessionId`
  - `/bootstrap/review/:sessionId`
  - `/bootstrap/generate/:sessionId`
  - `/bootstrap/chunks/:sessionId`
  - `/bootstrap/specialists/:sessionId`
- Tests:
  - `/test/chunking`
  - `/test/synapse-knowledge-chat`
- Main (shell):
  - `/*` → `AppContent` (handles Auth → Projects → Workspace)

## Shell-level Navigation
- `AppHeader` handles back to projects and logout.
- `SynapseSidebar` renders contextual navigation within workspace.

## Implicit Pages
- Auth: `components/auth/AuthScreen.tsx`
- Projects: `components/project/ProjectSelectionScreen.tsx`
- Workspace: `components/workspace/PermissionBasedWorkspace.tsx` with `SynapseSidebar`
- Bootstrap step screens under `components/bootstrap/*`
- Test utilities under `components/test/*`
