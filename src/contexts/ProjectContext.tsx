import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ProjectService } from '../services/project';
import type {
  CreateProjectData,
  InviteMemberData,
  ProjectContextType,
  ProjectRole,
  ProjectState,
  ProjectWithMembers,
  UpdateProjectData
} from '../types/project';
import { useAuth } from './AuthContext';

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [state, setState] = useState<ProjectState>({
    projects: [],
    currentProject: null,
    loading: false,
    error: null,
  });

  // Load projects for the current user
  const loadProjects = useCallback(async () => {
    if (!user) {
      console.log('ProjectContext: No user, skipping project load');
      return;
    }

    console.log('ProjectContext: Loading projects for user:', user.id);
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const projects = await ProjectService.getProjectsForUser(user.id);
      console.log('ProjectContext: Loaded projects:', projects);
      setState(prev => ({ ...prev, projects, loading: false }));
      console.log('ProjectContext: Project loading completed');
    } catch (error) {
      console.error('ProjectContext: Error loading projects:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to load projects'
      }));
    }
  }, [user]);

  // Load project details
  const loadProjectDetails = useCallback(async (projectId: string): Promise<ProjectWithMembers> => {
    try {
      const project = await ProjectService.getProject(projectId);
      return project;
    } catch (error) {
      console.error('Error loading project details:', error);
      throw error;
    }
  }, []);

  // Create a new project
  const createProject = useCallback(async (data: CreateProjectData): Promise<ProjectWithMembers> => {
    if (!user) throw new Error('User not authenticated');

    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const project = await ProjectService.createProject(user.id, data);

      setState(prev => ({
        ...prev,
        projects: [...prev.projects, project],
        loading: false
      }));

      return project;
    } catch (error) {
      console.error('Error creating project:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to create project'
      }));
      throw error;
    }
  }, [user]);

  // Update a project
  const updateProject = useCallback(async (projectId: string, data: UpdateProjectData): Promise<ProjectWithMembers> => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const updatedProject = await ProjectService.updateProject(projectId, data);

      setState(prev => ({
        ...prev,
        projects: prev.projects.map(p => p.id === projectId ? updatedProject : p),
        currentProject: prev.currentProject?.id === projectId ? updatedProject : prev.currentProject,
        loading: false
      }));

      return updatedProject;
    } catch (error) {
      console.error('Error updating project:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to update project'
      }));
      throw error;
    }
  }, []);

  // Delete a project
  const deleteProject = useCallback(async (projectId: string): Promise<void> => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      await ProjectService.deleteProject(projectId);

      setState(prev => ({
        ...prev,
        projects: prev.projects.filter(p => p.id !== projectId),
        currentProject: prev.currentProject?.id === projectId ? null : prev.currentProject,
        loading: false
      }));
    } catch (error) {
      console.error('Error deleting project:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to delete project'
      }));
      throw error;
    }
  }, []);

  // Select a project
  const selectProject = useCallback((project: ProjectWithMembers | null) => {
    setState(prev => ({ ...prev, currentProject: project }));
  }, []);

  // Invite a member
  const inviteMember = useCallback(async (projectId: string, data: InviteMemberData): Promise<void> => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      await ProjectService.inviteMember(projectId, data);

      // Refresh the project details
      const updatedProject = await ProjectService.getProject(projectId);
      setState(prev => ({
        ...prev,
        projects: prev.projects.map(p => p.id === projectId ? updatedProject : p),
        currentProject: prev.currentProject?.id === projectId ? updatedProject : prev.currentProject,
        loading: false
      }));
    } catch (error) {
      console.error('Error inviting member:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to invite member'
      }));
      throw error;
    }
  }, []);

  // Update member role
  const updateMemberRole = useCallback(async (projectId: string, memberId: string, role: ProjectRole): Promise<void> => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      await ProjectService.updateMemberRole(projectId, memberId, role);

      // Refresh the project details
      const updatedProject = await ProjectService.getProject(projectId);
      setState(prev => ({
        ...prev,
        projects: prev.projects.map(p => p.id === projectId ? updatedProject : p),
        currentProject: prev.currentProject?.id === projectId ? updatedProject : prev.currentProject,
        loading: false
      }));
    } catch (error) {
      console.error('Error updating member role:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to update member role'
      }));
      throw error;
    }
  }, []);

  // Remove a member
  const removeMember = useCallback(async (projectId: string, memberId: string): Promise<void> => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      await ProjectService.removeMember(projectId, memberId);

      // Refresh the project details
      const updatedProject = await ProjectService.getProject(projectId);
      setState(prev => ({
        ...prev,
        projects: prev.projects.map(p => p.id === projectId ? updatedProject : p),
        currentProject: prev.currentProject?.id === projectId ? updatedProject : prev.currentProject,
        loading: false
      }));
    } catch (error) {
      console.error('Error removing member:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to remove member'
      }));
      throw error;
    }
  }, []);

  // Refresh projects
  const refreshProjects = useCallback(async () => {
    await loadProjects();
  }, [loadProjects]);

  // Load projects when user changes
  useEffect(() => {
    console.log('ProjectContext: useEffect triggered, user:', user);
    if (user) {
      console.log('ProjectContext: User exists, loading projects...');
      loadProjects();
    } else {
      console.log('ProjectContext: No user, resetting state');
      setState({
        projects: [],
        currentProject: null,
        loading: false,
        error: null,
      });
    }
  }, [user, loadProjects]);

  const value: ProjectContextType = {
    ...state,
    createProject,
    updateProject,
    deleteProject,
    selectProject,
    inviteMember,
    updateMemberRole,
    removeMember,
    refreshProjects,
    loadProjectDetails,
  };

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  );
};

export const useProject = () => {
  const context = useContext(ProjectContext);
  if (context === undefined) {
    throw new Error('useProject must be used within a ProjectProvider');
  }
  return context;
};
