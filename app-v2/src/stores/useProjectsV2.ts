import type { ProjectWithMembers } from '@shared/types/project';
import { useCallback, useState } from 'react';

interface ProjectsState {
  projects: ProjectWithMembers[];
  currentProject: ProjectWithMembers | null;
  loading: boolean;
  error: string | null;
}

export function useProjectsV2() {
  const [state, setState] = useState<ProjectsState>({
    projects: [],
    currentProject: null,
    loading: false,
    error: null,
  });

  const setProjects = useCallback((projects: ProjectWithMembers[]) => {
    setState(prev => ({ ...prev, projects }));
  }, []);

  const setCurrentProject = useCallback((project: ProjectWithMembers | null) => {
    setState(prev => ({ ...prev, currentProject: project }));
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    setState(prev => ({ ...prev, loading }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error }));
  }, []);

  // Load projects from shared service
  const loadProjects = useCallback(async (userId: string) => {
    setLoading(true);
    setError(null);
    try {
      const { ProjectService } = await import('@shared/services/project');
      const projects = await ProjectService.getProjectsForUser(userId);
      setProjects(projects);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, setProjects]);

  const createProject = useCallback(async (name: string, description?: string) => {
    setLoading(true);
    setError(null);
    // TODO: call ProjectService.createProject
    setLoading(false);
  }, [setLoading, setError]);

  const deleteProject = useCallback(async (projectId: string) => {
    setLoading(true);
    setError(null);
    // TODO: call ProjectService.deleteProject
    setLoading(false);
  }, [setLoading, setError]);

  const renameProject = useCallback(async (projectId: string, name: string, description?: string) => {
    setLoading(true);
    setError(null);
    // TODO: call ProjectService.updateProject
    setLoading(false);
  }, [setLoading, setError]);

  return {
    ...state,
    setProjects,
    setCurrentProject,
    loadProjects,
    createProject,
    deleteProject,
    renameProject,
  };
}

