import { AlertTriangle, Calendar, Download, Eye, FileText, Tag, Trash2, Upload } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useProject } from '../../contexts/ProjectContext';
import type { KnowledgeFile } from '../../services/KnowledgeProcessingService';
import { KnowledgeProcessingService } from '../../services/KnowledgeProcessingService';
import { KnowledgeFileVersionManager } from '../KnowledgeFileVersionManager';
import { KnowledgeFileUploadModal } from './KnowledgeFileUploadModal';
import { KnowledgeFileViewerEditor } from './KnowledgeFileViewerEditor';

interface KnowledgeFilesManagerProps {
  isOwner: boolean;
  permissions: any;
}

interface DeleteConfirmationData {
  file: KnowledgeFile;
  chunkCount: number;
  agentAccessCount: number;
  synapseSuggestionsCount: number;
}

export const KnowledgeFilesManager: React.FC<KnowledgeFilesManagerProps> = ({
  isOwner,
  permissions
}) => {
  const { currentProject } = useProject();
  const { user } = useAuth();
  const [files, setFiles] = useState<KnowledgeFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteData, setDeleteData] = useState<DeleteConfirmationData | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<KnowledgeFile | null>(null);
  const [showFileViewer, setShowFileViewer] = useState(false);
  const [showVersionManager, setShowVersionManager] = useState(false);
  const [showViewerEditor, setShowViewerEditor] = useState(false);

  // Load knowledge files
  const loadFiles = async () => {
    if (!currentProject) return;

    setLoading(true);
    setError(null);
    try {
      const projectFiles = await KnowledgeProcessingService.getProjectKnowledgeFiles(currentProject.id);
      setFiles(projectFiles);
      console.log('KnowledgeFilesManager: Loaded', projectFiles.length, 'files');
    } catch (err) {
      console.error('KnowledgeFilesManager: Error loading files:', err);
      setError(err instanceof Error ? err.message : 'Failed to load knowledge files');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFiles();
  }, [currentProject]);

  // Download helpers
  const slugify = (text: string) =>
    (text || '')
      .toString()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9\-]/g, '')
      .replace(/\-+/g, '-')
      .replace(/^-+/, '')
      .replace(/-+$/, '') || 'knowledge-file';

  const getMarkdownFilename = (file: KnowledgeFile) => {
    const title = file.title ? slugify(file.title) : 'knowledge-file';
    return `${title}.md`;
  };

  const handleDownloadFile = (file: KnowledgeFile) => {
    try {
      const content = file.content || '';
      const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = getMarkdownFilename(file);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('KnowledgeFilesManager: Failed to download knowledge file:', err);
    }
  };

  // Handle file deletion
  const handleDeleteFile = async (file: KnowledgeFile) => {
    try {
      setLoading(true);
      const impact = await KnowledgeProcessingService.getDeletionImpact(file.id);
      setDeleteData(impact);
      setShowDeleteConfirm(true);
    } catch (err) {
      console.error('KnowledgeFilesManager: Error getting deletion impact:', err);
      setError(err instanceof Error ? err.message : 'Failed to analyze deletion impact');
    } finally {
      setLoading(false);
    }
  };

  // Confirm deletion
  const confirmDelete = async () => {
    if (!deleteData) return;

    setDeleting(true);
    setError(null);
    try {
      await KnowledgeProcessingService.deleteKnowledgeFile(deleteData.file.id);
      console.log('KnowledgeFilesManager: Successfully deleted file:', deleteData.file.title);

      // Reload files
      await loadFiles();

      // Close modal
      setShowDeleteConfirm(false);
      setDeleteData(null);
    } catch (err) {
      console.error('KnowledgeFilesManager: Error deleting file:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete knowledge file');
    } finally {
      setDeleting(false);
    }
  };

  // View file content
  const handleViewFile = (file: KnowledgeFile) => {
    setSelectedFile(file);
    setShowFileViewer(true);
  };

  // Open version manager
  const handleManageVersions = (file: KnowledgeFile) => {
    setSelectedFile(file);
    setShowVersionManager(true);
  };

  // Open viewer/editor
  const handleViewEditFile = (file: KnowledgeFile) => {
    setSelectedFile(file);
    setShowViewerEditor(true);
  };

  // Regenerate chunks for a file
  const handleRegenerateChunks = async (file: KnowledgeFile) => {
    if (file.processing_status === 'processing') {
      return; // Don't allow regeneration while processing
    }

    setError(null);
    try {
      console.log('KnowledgeFilesManager: Regenerating chunks for:', file.title);

      // Regenerate chunks (the service handles status updates internally)
      await KnowledgeProcessingService.regenerateChunks(file.id);

      console.log('KnowledgeFilesManager: Successfully regenerated chunks for:', file.title);

      // Reload files to show updated chunk count
      await loadFiles();
    } catch (err) {
      console.error('KnowledgeFilesManager: Error regenerating chunks:', err);
      setError(err instanceof Error ? err.message : 'Failed to regenerate chunks');
    }
  };

  // Format file size
  const formatFileSize = (bytes: number | null): string => {
    if (!bytes) return 'Unknown';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${Math.round(bytes / Math.pow(1024, i) * 100) / 100} ${sizes[i]}`;
  };

  // Format date
  const formatDate = (dateString: string | null): string => {
    if (!dateString) return 'Unknown';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Get file type icon
  const getFileTypeIcon = (fileType: string | null) => {
    switch (fileType?.toLowerCase()) {
      case 'pdf':
        return <FileText className="w-5 h-5 text-red-600" />;
      case 'markdown':
      case 'md':
        return <FileText className="w-5 h-5 text-blue-600" />;
      case 'text':
      case 'txt':
        return <FileText className="w-5 h-5 text-gray-600" />;
      case 'image':
        return <FileText className="w-5 h-5 text-green-600" />;
      default:
        return <FileText className="w-5 h-5 text-gray-500" />;
    }
  };

  // Get processing status color
  const getStatusColor = (status: string | null) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-100';
      case 'processing':
        return 'text-blue-600 bg-blue-100';
      case 'failed':
        return 'text-red-600 bg-red-100';
      case 'pending':
        return 'text-yellow-600 bg-yellow-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading && files.length === 0) {
    return (
      <div className="h-full bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading knowledge files...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-white rounded-lg border border-gray-200 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Knowledge Files</h3>
          <p className="text-sm text-gray-600 mt-1">
            {files.length} file{files.length !== 1 ? 's' : ''} in your knowledge base
          </p>
        </div>
        {isOwner && (
          <button
            onClick={() => setShowUploadModal(true)}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Upload size={16} />
            <span>Upload Files</span>
          </button>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center">
            <AlertTriangle className="w-5 h-5 text-red-600 mr-2" />
            <p className="text-red-800">{error}</p>
          </div>
        </div>
      )}

      {/* Files List */}
      {files.length === 0 ? (
        <div className="text-center py-12">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h4 className="text-lg font-medium text-gray-900 mb-2">No Knowledge Files</h4>
          <p className="text-gray-600 mb-4">
            {isOwner
              ? 'Upload your first knowledge file to get started.'
              : 'No knowledge files available yet.'
            }
          </p>
          {isOwner && (
            <button
              onClick={() => setShowUploadModal(true)}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Upload Files
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {files.map((file) => (
            <div
              key={file.id}
              className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3 flex-1">
                  {getFileTypeIcon(file.file_type)}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-gray-900 truncate">{file.title}</h4>
                    <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                      {file.summary || 'No summary available'}
                    </p>

                    {/* File Metadata */}
                    <div className="flex items-center space-x-4 mt-3 text-xs text-gray-500">
                      <div className="flex items-center space-x-1">
                        <Calendar size={12} />
                        <span>{formatDate(file.created_at)}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <FileText size={12} />
                        <span>{formatFileSize(file.file_size)}</span>
                      </div>
                      {file.chunk_count && (
                        <div className="flex items-center space-x-1">
                          <Tag size={12} />
                          <span>{file.chunk_count} chunks</span>
                        </div>
                      )}
                    </div>

                    {/* Tags */}
                    {file.tags && file.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {file.tags.slice(0, 3).map((tag, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
                          >
                            {tag}
                          </span>
                        ))}
                        {file.tags.length > 3 && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                            +{file.tags.length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Processing Status */}
                <div className="flex items-center space-x-2 ml-4">
                  <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(file.processing_status)}`}>
                    {file.processing_status || 'Unknown'}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 ml-4">
                  <button
                    onClick={() => handleDownloadFile(file)}
                    className="p-2 text-gray-600 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Download .md"
                  >
                    <Download size={16} />
                  </button>
                  <button
                    onClick={() => handleViewEditFile(file)}
                    className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="View & Edit File"
                  >
                    <Eye size={16} />
                  </button>

                  {isOwner && (
                    <>
                      <button
                        onClick={() => handleRegenerateChunks(file)}
                        className="p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        title="Regenerate Chunks"
                        disabled={file.processing_status === 'processing'}
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleManageVersions(file)}
                        className="p-2 text-gray-600 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                        title="Manage Versions"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDeleteFile(file)}
                        className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete File"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <KnowledgeFileUploadModal
          isOpen={showUploadModal}
          onClose={() => setShowUploadModal(false)}
          onFileUploaded={() => {
            // File uploaded successfully, reload the list
            loadFiles();
          }}
          projectId={currentProject?.id || ''}
        />
      )}

      {/* File Viewer Modal */}
      {showFileViewer && selectedFile && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">{selectedFile.title}</h3>
              <button
                onClick={() => setShowFileViewer(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="overflow-y-auto max-h-[60vh]">
              <div className="prose max-w-none">
                <pre className="whitespace-pre-wrap text-sm text-gray-700 bg-gray-50 p-4 rounded-lg">
                  {selectedFile.content}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && deleteData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-red-100 rounded-full">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Delete Knowledge File</h3>
            </div>

            <div className="mb-6">
              <p className="text-gray-600 mb-4">
                Are you sure you want to delete <strong>"{deleteData.file.title}"</strong>? This action cannot be undone.
              </p>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="font-medium text-red-800 mb-2">This will also delete:</h4>
                <ul className="text-sm text-red-700 space-y-1">
                  <li>• {deleteData.chunkCount} knowledge chunks</li>
                  <li>• {deleteData.chunkCount} vector embeddings</li>
                  {deleteData.agentAccessCount > 0 && (
                    <li>• {deleteData.agentAccessCount} agent access records</li>
                  )}
                  {deleteData.synapseSuggestionsCount > 0 && (
                    <li>• {deleteData.synapseSuggestionsCount} synapse suggestions</li>
                  )}
                </ul>
              </div>
            </div>

            <div className="flex space-x-3 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete File'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Version Manager Modal */}
      {showVersionManager && selectedFile && (
        <KnowledgeFileVersionManager
          fileId={selectedFile.id}
          fileName={selectedFile.title}
          isOpen={showVersionManager}
          onClose={() => {
            setShowVersionManager(false);
            setSelectedFile(null);
          }}
          onVersionRestored={() => {
            // Reload files after version restoration
            loadFiles();
          }}
        />
      )}

      {/* Viewer/Editor Modal */}
      {showViewerEditor && selectedFile && (
        <KnowledgeFileViewerEditor
          file={selectedFile}
          isOpen={showViewerEditor}
          onClose={() => {
            setShowViewerEditor(false);
            setSelectedFile(null);
          }}
          onFileUpdated={() => {
            // Reload files after content update
            loadFiles();
          }}
          isOwner={isOwner}
        />
      )}
    </div>
  );
};
