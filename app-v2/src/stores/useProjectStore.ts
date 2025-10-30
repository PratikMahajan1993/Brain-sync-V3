import type { ProjectWithMembers } from '@shared/types/project';
import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

interface ProjectState {
  projects: ProjectWithMembers[];
  currentProject: ProjectWithMembers | null;
  loading: boolean;
  error: string | null;

  // Actions
  loadProjects: (userId: string) => Promise<void>;
  setProjects: (projects: ProjectWithMembers[]) => void;
  setCurrentProject: (project: ProjectWithMembers | null) => void;
  createProject: (userId: string, data: { name: string; description?: string }) => Promise<any>;
  deleteProject: (projectId: string) => Promise<void>;
  refreshProjects: (userId: string) => Promise<void>;
  clearError: () => void;
}

export const useProjectStore = create<ProjectState>()(
  devtools(
    persist(
      (set, get) => ({
        projects: [],
        currentProject: null,
        loading: false,
        error: null,

        loadProjects: async (userId) => {
          // Don't reload if we already have projects
          if (get().projects.length > 0 && !get().loading) {
            return;
          }

          set({ loading: true, error: null }, false, 'projects/load/start');

          try {
            const { ProjectService } = await import('@shared/services/project');
            const projects = await ProjectService.getProjectsForUser(userId);
            set({ projects, loading: false }, false, 'projects/load/success');
          } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to load projects';
            set({ error: message, loading: false }, false, 'projects/load/error');
          }
        },

        refreshProjects: async (userId) => {
          set({ loading: true, error: null }, false, 'projects/refresh/start');

          try {
            const { ProjectService } = await import('@shared/services/project');
            const projects = await ProjectService.getProjectsForUser(userId);
            set({ projects, loading: false }, false, 'projects/refresh/success');
          } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to refresh projects';
            set({ error: message, loading: false }, false, 'projects/refresh/error');
          }
        },

        setProjects: (projects) =>
          set({ projects }, false, 'projects/setProjects'),

        setCurrentProject: (project) =>
          set({ currentProject: project }, false, 'projects/setCurrentProject'),

        createProject: async (userId: string, data: { name: string; description?: string }) => {
          set({ loading: true, error: null }, false, 'projects/create/start');

          try {
            const { ProjectService } = await import('@shared/services/project');
            const newProject = await ProjectService.createProject(userId, data);

            // Add to local state
            set({
              projects: [...get().projects, newProject],
              loading: false
            }, false, 'projects/create/success');

            return newProject;
          } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to create project';
            set({ error: message, loading: false }, false, 'projects/create/error');
            throw err;
          }
        },

        deleteProject: async (projectId) => {
          set({ loading: true, error: null }, false, 'projects/delete/start');

          try {
            const { ProjectService } = await import('@shared/services/project');
            await ProjectService.deleteProject(projectId);

            // Remove from local state
            const updatedProjects = get().projects.filter(p => p.id !== projectId);
            const currentProject = get().currentProject;

            set({
              projects: updatedProjects,
              currentProject: currentProject?.id === projectId ? null : currentProject,
              loading: false
            }, false, 'projects/delete/success');
          } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to delete project';
            set({ error: message, loading: false }, false, 'projects/delete/error');
            throw err;
          }
        },

        clearError: () => set({ error: null }, false, 'projects/clearError'),
      }),
      {
        name: 'brain-sync-projects',
        partialize: (state) => ({
          currentProject: state.currentProject,
          projects: state.projects // Cache projects list
        }),
      }
    ),
    { name: 'ProjectStore' }
  )
);

