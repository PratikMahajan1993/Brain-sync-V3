import type { ProjectWithMembers } from '@shared/types/project';
import { AlertCircle, FolderKanban, Loader2, Plus } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container } from '../components/layouts/Container';
import { PageLayout } from '../components/layouts/PageLayout';
import { CreateProjectModal } from '../components/modals/CreateProjectModal';
import { ProjectCard } from '../components/project/ProjectCard';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { useAuthV2 } from '../stores/useAuthV2';
import { useProjectsV2 } from '../stores/useProjectsV2';

export const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthV2();
  const { projects, loading, error, loadProjects, setCurrentProject } = useProjectsV2();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const sidebarItems = [
    { path: '/', label: 'Home', icon: <FolderKanban /> },
    { path: '/projects', label: 'Projects', icon: <FolderKanban /> },
    { path: '/knowledge', label: 'Knowledge', icon: <FolderKanban /> },
    { path: '/agents', label: 'Agents', icon: <FolderKanban /> },
    { path: '/bootstrap', label: 'Bootstrap', icon: <FolderKanban /> },
    { path: '/settings', label: 'Settings', icon: <FolderKanban /> },
  ];

  useEffect(() => {
    if (user) {
      loadProjects(user.id);
    }
  }, [user, loadProjects]);

  const handleProjectSelect = (project: ProjectWithMembers) => {
    setCurrentProject(project);
    navigate(`/project/${project.id}`);
  };

  const handleCreateProject = () => {
    setIsCreateModalOpen(true);
  };

  return (
    <PageLayout
      sidebarItems={sidebarItems}
      headerTitle="Projects"
      headerActions={
        <Button variant="primary" size="sm" onClick={handleCreateProject}>
          <Plus className="w-4 h-4 mr-2" />
          New Project
        </Button>
      }
    >
      <Container maxWidth="2xl" className="py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-text">Projects</h1>
          <p className="text-textMuted mt-2">Manage your AI brainstorming projects</p>
        </div>

        {loading && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-brand-500 mb-4" />
            <p className="text-textMuted">Loading your projects...</p>
          </div>
        )}

        {!user && !loading && (
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <AlertCircle className="w-5 h-5 text-danger" />
                <div>
                  <p className="font-medium text-text">Please sign in to view your projects</p>
                  <button
                    onClick={() => navigate('/auth')}
                    className="text-sm text-brand-500 hover:text-brand-400 mt-1"
                  >
                    Go to sign in →
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {error && (
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <AlertCircle className="w-5 h-5 text-danger" />
                <p className="font-medium text-text">{error}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {!loading && !error && projects.length === 0 && (
          <Card className="p-6 text-center">
            <CardContent>
              <FolderKanban className="w-12 h-12 text-textMuted mx-auto mb-4 opacity-50" />
              <h2 className="text-xl font-semibold text-text mb-2">No Projects Yet</h2>
              <p className="text-textMuted mb-4">Create your first project to get started with Brain Sync.</p>
              <Button variant="primary" onClick={handleCreateProject}>
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Project
              </Button>
            </CardContent>
          </Card>
        )}

        {!loading && !error && projects.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onSelect={handleProjectSelect}
              />
            ))}
          </div>
        )}
      </Container>

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </PageLayout>
  );
};

