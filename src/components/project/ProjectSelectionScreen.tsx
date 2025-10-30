import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useProject } from '../../contexts/ProjectContext';
import { BootstrapSessionService } from '../../services/BootstrapSessionService';
import { ProjectWithMembers } from '../../types/project';
import { SynapseBootstrapModal } from '../synapse/SynapseBootstrapModal';
import { Button } from '../ui/Button';
import { CreateProjectModal } from './CreateProjectModal';
import { DeleteProjectModal } from './DeleteProjectModal';
import { ProjectCard } from './ProjectCard';

export const ProjectSelectionScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { projects, loading, error, selectProject, refreshProjects, deleteProject } = useProject();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<ProjectWithMembers | null>(null);
  const [showBootstrap, setShowBootstrap] = useState(false);
  const [resumeSessionId, setResumeSessionId] = useState<string | null>(null);
  const [inProgressSessions, setInProgressSessions] = useState<any[]>([]);

  // Check for in-progress bootstrap sessions on mount
  useEffect(() => {
    const checkInProgressSessions = async () => {
      if (user) {
        try {
          const sessions = await BootstrapSessionService.getUserInProgressSessions(user.id);
          setInProgressSessions(sessions);
        } catch (err) {
          console.error('Error checking in-progress sessions:', err);
        }
      }
    };

    checkInProgressSessions();
  }, [user]);

  const handleProjectSelect = (project: any) => {
    selectProject(project);
    // TODO: Navigate to workspace/canvas
    console.log('Selected project:', project);
  };

  const handleCreateProject = () => {
    setShowCreateModal(true);
  };

  const handleProjectCreated = () => {
    setShowCreateModal(false);
    refreshProjects();
  };

  const handleDeleteProject = (project: ProjectWithMembers) => {
    setProjectToDelete(project);
  };

  const handleConfirmDelete = async (projectId: string) => {
    try {
      await deleteProject(projectId);
      setProjectToDelete(null);
      refreshProjects();
    } catch (error) {
      console.error('Error deleting project:', error);
      // TODO: Show error toast
    }
  };

  const handleCancelDelete = () => {
    setProjectToDelete(null);
  };

  const handleBootstrapStart = () => {
    setResumeSessionId(null);
    setShowBootstrap(true);
  };

  const handleResumeSession = (sessionId: string) => {
    setResumeSessionId(sessionId);
    setShowBootstrap(true);
  };

  const handleBootstrapClose = () => {
    setShowBootstrap(false);
    setResumeSessionId(null);
    refreshProjects();
    // Refresh in-progress sessions
    if (user) {
      BootstrapSessionService.getUserInProgressSessions(user.id)
        .then(setInProgressSessions)
        .catch(console.error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your projects...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full">
              <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-red-800 mb-2">Error Loading Projects</h3>
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={refreshProjects} variant="outline">
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Resume Session Banner */}
      {inProgressSessions.length > 0 && (
        <div className="bg-blue-50 border-b border-blue-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <svg className="h-5 w-5 text-blue-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <span className="text-sm text-blue-800">
                  You have {inProgressSessions.length} project{inProgressSessions.length !== 1 ? 's' : ''} in progress
                </span>
              </div>
              <div className="flex space-x-2">
                {inProgressSessions.map((session) => (
                  <Button
                    key={session.id}
                    variant="outline"
                    size="sm"
                    onClick={() => handleResumeSession(session.id)}
                    className="text-blue-700 border-blue-300 hover:bg-blue-100"
                  >
                    Resume "{session.project_name || 'Untitled'}"
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Your Projects</h2>
          <p className="text-gray-600">Select a project to start collaborating with AI agents</p>
        </div>

        {/* Projects Grid */}
        {projects.length === 0 ? (
          <div className="text-center py-12">
            <div className="mx-auto h-24 w-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
              <svg className="h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No projects yet</h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              Get started by creating your first project. You'll be able to collaborate with AI agents and team members.
            </p>
            <div className="flex flex-col items-center gap-4">
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <Button onClick={handleCreateProject} size="lg" variant="outline">
                  <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Create Project Manually
                </Button>
                <Button onClick={() => navigate('/bootstrap/qna')} size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                  <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  Q&A Bootstrap ✨
                </Button>
                <Button onClick={handleBootstrapStart} size="lg" variant="outline">
                  <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Classic AI Bootstrap
                </Button>
              </div>
              <p className="text-sm text-gray-500 text-center max-w-md">
                Choose Q&A Bootstrap for a conversational experience, or Classic Bootstrap for the traditional wizard approach.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Action Bar */}
            <div className="flex justify-between items-center mb-6">
              <div className="text-sm text-gray-600">
                {projects.length} project{projects.length !== 1 ? 's' : ''} found
              </div>
              <div className="flex items-center gap-3">
                <Button onClick={handleCreateProject} variant="outline">
                  <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Manual
                </Button>
                <Button onClick={() => navigate('/bootstrap/qna')} className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                  <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  Q&A ✨
                </Button>
                <Button onClick={handleBootstrapStart} variant="outline">
                  <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Classic
                </Button>
              </div>
            </div>

            {/* Projects Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onSelect={handleProjectSelect}
                  onDelete={handleDeleteProject}
                  showActions={true}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Create Project Modal */}
      {showCreateModal && (
        <CreateProjectModal
          onClose={() => setShowCreateModal(false)}
          onProjectCreated={handleProjectCreated}
        />
      )}

      {/* Synapse Bootstrap Modal */}
      <SynapseBootstrapModal
        open={showBootstrap}
        resumeSessionId={resumeSessionId}
        onClose={handleBootstrapClose}
        onCreated={() => { handleBootstrapClose(); }}
      />

      {/* Delete Project Modal */}
      {projectToDelete && (
        <DeleteProjectModal
          project={projectToDelete}
          onClose={handleCancelDelete}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
};
