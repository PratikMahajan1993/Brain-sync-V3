import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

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

  // Actions
  loadFiles: (projectId: string) => Promise<void>;
  refreshFiles: (projectId: string) => Promise<void>;
  setFiles: (files: KnowledgeFile[]) => void;
  toggleSelection: (id: string) => void;
  clearSelection: () => void;
  setFilters: (filters: { status?: string; type?: string }) => void;
  uploadFile: (file: File, projectId: string, userId: string) => Promise<void>;
  reprocessFile: (fileId: string) => Promise<void>;
  deleteFile: (fileId: string) => Promise<void>;
  clearError: () => void;
}

export const useKnowledgeStore = create<KnowledgeState>()(
  devtools(
    (set, get) => ({
      files: [],
      selectedIds: new Set(),
      filters: {},
      loading: false,
      error: null,

      loadFiles: async (projectId) => {
        set({ loading: true, error: null }, false, 'knowledge/load/start');

        try {
          const { KnowledgeProcessingService } = await import('@shared/services/KnowledgeProcessingService');
          const files = await KnowledgeProcessingService.getProjectKnowledgeFiles(projectId);
          set({ files, loading: false }, false, 'knowledge/load/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to load knowledge files';
          set({ error: message, loading: false }, false, 'knowledge/load/error');
        }
      },

      refreshFiles: async (projectId) => {
        set({ loading: true, error: null }, false, 'knowledge/refresh/start');

        try {
          const { KnowledgeProcessingService } = await import('@shared/services/KnowledgeProcessingService');
          const files = await KnowledgeProcessingService.getProjectKnowledgeFiles(projectId);
          set({ files, loading: false }, false, 'knowledge/refresh/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to refresh knowledge files';
          set({ error: message, loading: false }, false, 'knowledge/refresh/error');
        }
      },

      setFiles: (files) =>
        set({ files }, false, 'knowledge/setFiles'),

      toggleSelection: (id) => {
        const newSet = new Set(get().selectedIds);
        if (newSet.has(id)) {
          newSet.delete(id);
        } else {
          newSet.add(id);
        }
        set({ selectedIds: newSet }, false, 'knowledge/toggleSelection');
      },

      clearSelection: () =>
        set({ selectedIds: new Set() }, false, 'knowledge/clearSelection'),

      setFilters: (filters) =>
        set({ filters }, false, 'knowledge/setFilters'),

      uploadFile: async (file, projectId, userId) => {
        set({ loading: true, error: null }, false, 'knowledge/upload/start');

        try {
          const { KnowledgeProcessingService } = await import('@shared/services/KnowledgeProcessingService');

          // Read file content
          const content = await file.text();

          // Process the file
          await KnowledgeProcessingService.processFile({
            project_id: projectId,
            title: file.name,
            content: content,
            file_type: file.type || 'text/plain',
            file_size: file.size,
          });

          // Refresh files after upload
          await get().refreshFiles(projectId);
          set({ loading: false }, false, 'knowledge/upload/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to upload file';
          set({ error: message, loading: false }, false, 'knowledge/upload/error');
          throw err;
        }
      },

      reprocessFile: async (fileId) => {
        set({ loading: true, error: null }, false, 'knowledge/reprocess/start');

        try {
          // TODO: Implement reprocess logic
          // const { KnowledgeProcessingService } = await import('@shared/services/KnowledgeProcessingService');
          // await KnowledgeProcessingService.reprocessFile(fileId);

          set({ loading: false }, false, 'knowledge/reprocess/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to reprocess file';
          set({ error: message, loading: false }, false, 'knowledge/reprocess/error');
          throw err;
        }
      },

      deleteFile: async (fileId) => {
        set({ loading: true, error: null }, false, 'knowledge/delete/start');

        try {
          // TODO: Implement delete logic
          // const { KnowledgeProcessingService } = await import('@shared/services/KnowledgeProcessingService');
          // await KnowledgeProcessingService.deleteFile(fileId);

          // Remove from local state
          const updatedFiles = get().files.filter(f => f.id !== fileId);
          set({ files: updatedFiles, loading: false }, false, 'knowledge/delete/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to delete file';
          set({ error: message, loading: false }, false, 'knowledge/delete/error');
          throw err;
        }
      },

      clearError: () => set({ error: null }, false, 'knowledge/clearError'),
    }),
    { name: 'KnowledgeStore' }
  )
);

