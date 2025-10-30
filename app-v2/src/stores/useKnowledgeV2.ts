import { useCallback, useState } from 'react';

interface KnowledgeFile {
  id: string;
  name: string;
  status: string;
  size: number;
  updated_at: string;
}

interface KnowledgeState {
  files: KnowledgeFile[];
  selectedIds: Set<string>;
  filters: { status?: string; type?: string };
  loading: boolean;
  error: string | null;
}

export function useKnowledgeV2() {
  const [state, setState] = useState<KnowledgeState>({
    files: [],
    selectedIds: new Set(),
    filters: {},
    loading: false,
    error: null,
  });

  const setFiles = useCallback((files: KnowledgeFile[]) => {
    setState(prev => ({ ...prev, files }));
  }, []);

  const toggleSelection = useCallback((id: string) => {
    setState(prev => {
      const newSet = new Set(prev.selectedIds);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return { ...prev, selectedIds: newSet };
    });
  }, []);

  const clearSelection = useCallback(() => {
    setState(prev => ({ ...prev, selectedIds: new Set() }));
  }, []);

  const setFilters = useCallback((filters: { status?: string; type?: string }) => {
    setState(prev => ({ ...prev, filters }));
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    setState(prev => ({ ...prev, loading }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error }));
  }, []);

  // Load files from shared service
  const loadFiles = useCallback(async (projectId: string) => {
    setLoading(true);
    setError(null);
    try {
      const { KnowledgeProcessingService } = await import('@shared/services/KnowledgeProcessingService');
      const files = await KnowledgeProcessingService.getProjectKnowledgeFiles(projectId);
      setFiles(files);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load knowledge files');
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, setFiles]);

  const uploadFile = useCallback(async (file: File) => {
    setLoading(true);
    setError(null);
    // TODO: upload + trigger processing
    setLoading(false);
  }, [setLoading, setError]);

  const reprocessFile = useCallback(async (fileId: string) => {
    setLoading(true);
    setError(null);
    // TODO: trigger reprocess
    setLoading(false);
  }, [setLoading, setError]);

  return {
    ...state,
    setFiles,
    toggleSelection,
    clearSelection,
    setFilters,
    loadFiles,
    uploadFile,
    reprocessFile,
  };
}

