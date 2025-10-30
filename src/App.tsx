import React, { useEffect, useState } from 'react';
import { Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import './App.css';
import { AuthScreen } from './components/auth/AuthScreen';
import { AISpecialistSetupScreen } from './components/bootstrap/AISpecialistSetupScreen';
import { BlueprintReviewScreen } from './components/bootstrap/BlueprintReviewScreen';
import { ChunkReviewBootstrapScreen } from './components/bootstrap/ChunkReviewBootstrapScreen';
import { FileGenerationScreen } from './components/bootstrap/FileGenerationScreen';
import { QnABootstrapLauncher } from './components/bootstrap/QnABootstrapLauncher';
import { QnAConversationModal } from './components/bootstrap/QnAConversationModal';
import { AppHeader } from './components/navigation/AppHeader';
import { ProjectSelectionScreen } from './components/project/ProjectSelectionScreen';
import { SynapseSidebar } from './components/synapse/SynapseSidebar';
import { KnowledgeFileChunkingTest } from './components/test/KnowledgeFileChunkingTest';
import { RAGTestingScreen } from './components/test/RAGTestingScreen';
import { SynapseKnowledgeChatTest } from './components/test/SynapseKnowledgeChatTest';
import { PermissionBasedWorkspace } from './components/workspace/PermissionBasedWorkspace';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NavigationProvider, useNavigation } from './contexts/NavigationContext';
import { ProjectProvider, useProject } from './contexts/ProjectContext';
import { EmbeddingConsistencyService } from './services/EmbeddingConsistencyService';
import { ProjectMemberService } from './services/ProjectMemberService';
import type { ProjectMemberWithProfile, ProjectWithMembers } from './types/project';

const AppContent: React.FC = () => {
  const { user, loading, logout } = useAuth();
  const { currentProject, selectProject } = useProject();
  const { currentView } = useNavigation();
  const [currentUser, setCurrentUser] = useState<ProjectMemberWithProfile | null>(null);
  const [userLoading, setUserLoading] = useState(false);

  console.log('AppContent: Current state - user:', user, 'loading:', loading, 'currentProject:', currentProject);

  // Function to go back to project selection
  const handleBackToProjects = () => {
    selectProject(null as ProjectWithMembers | null);
  };

  // Load current user's project member info when project changes
  useEffect(() => {
    const loadCurrentUser = async () => {
      if (!user || !currentProject) {
        setCurrentUser(null);
        return;
      }

      setUserLoading(true);
      try {
        const member = await ProjectMemberService.getCurrentUserMemberInfo(currentProject.id, user.id);
        if (member) {
          // Use the member directly since it's already ProjectMemberWithProfile
          setCurrentUser(member as ProjectMemberWithProfile);
        } else {
          // If user is not a member, create a default owner role
          setCurrentUser({
            id: 'temp',
            project_id: currentProject.id,
            user_id: user.id,
            role: 'owner',
            joined_at: new Date().toISOString(),
            invited_by: user.id,
            status: 'active',
            permissions: {
              role: 'owner',
              permissions: {
                canvas: 'full' as const,
                ai_specialists: 'manage' as const,
                knowledge_files: 'manage' as const,
                members: 'manage' as const,
                project_settings: 'manage' as const,
                analytics: 'full' as const,
                chat: 'full' as const
              },
              canInviteMembers: true,
              canDeleteProject: true,
              canModifyAI: true,
              canUploadFiles: true,
              canChatWithAI: true
            },
            profile: {
              id: user.id,
              username: user.email?.split('@')[0] || 'User',
              full_name: user.email?.split('@')[0] || 'User',
              avatar_url: '',
              email: user.email || ''
            }
          });
        }
      } catch (error) {
        console.error('Error loading current user member info:', error);
        // If there's an error, create a default owner role
        setCurrentUser({
          id: 'temp',
          project_id: currentProject.id,
          user_id: user.id,
          role: 'owner',
          joined_at: new Date().toISOString(),
          invited_by: user.id,
          status: 'active',
          permissions: {
            role: 'owner',
            permissions: {
              canvas: 'full' as const,
              ai_specialists: 'manage' as const,
              knowledge_files: 'manage' as const,
              members: 'manage' as const,
              project_settings: 'manage' as const,
              analytics: 'full' as const,
              chat: 'full' as const
            },
            canInviteMembers: true,
            canDeleteProject: true,
            canModifyAI: true,
            canUploadFiles: true,
            canChatWithAI: true
          },
          profile: {
            id: user.id,
            username: user.email?.split('@')[0] || 'User',
            full_name: user.email?.split('@')[0] || 'User',
            avatar_url: '',
            email: user.email || ''
          }
        });
      } finally {
        setUserLoading(false);
      }
    };

    loadCurrentUser();
  }, [user, currentProject]);

  // Ensure embeddings consistency once per project selection
  useEffect(() => {
    if (currentProject?.id) {
      EmbeddingConsistencyService.verifyAndBackfill(currentProject.id);
    }
  }, [currentProject?.id]);

  if (loading || userLoading) {
    console.log('AppContent: Showing loading screen');
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
          <p className="mt-2 text-sm text-gray-500">Debug: loading={loading.toString()}, userLoading={userLoading.toString()}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  // If user is authenticated but no project is selected, show project selection
  if (!currentProject) {
    return (
      <div className="min-h-screen bg-gray-50">
        <AppHeader onLogout={logout} />
        <ProjectSelectionScreen />
      </div>
    );
  }

  // If user has selected a project and we have their member info, show the workspace or test dashboard
  if (currentUser) {
    return (
      <div className="min-h-screen bg-gray-50">
        <AppHeader
          onBackToProjects={handleBackToProjects}
          onLogout={logout}
        />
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
  }

  // Fallback loading state
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading workspace...</p>
      </div>
    </div>
  );
};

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

export default App;
