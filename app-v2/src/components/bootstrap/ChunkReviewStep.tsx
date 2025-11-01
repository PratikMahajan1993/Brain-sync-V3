import { CheckCircle, Eye, RefreshCw } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useBootstrapStore } from '../../stores/useBootstrapStore';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';

interface Chunk {
  id: string;
  content: string;
  metadata?: Record<string, any>;
}

interface FileChunks {
  fileId: string;
  fileName: string;
  chunks: Chunk[];
  reviewed: boolean;
}

interface ChunkReviewStepProps {
  onValidityChange: (isValid: boolean) => void;
}

export const ChunkReviewStep: React.FC<ChunkReviewStepProps> = ({ onValidityChange }) => {
  const {
    currentSession,
    loading,
  } = useBootstrapStore();
  const { addToast } = useToastStore();

  const [fileChunks, setFileChunks] = useState<FileChunks[]>([]);
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check validity: all files should be reviewed
  useEffect(() => {
    const allReviewed = fileChunks.length > 0 && fileChunks.every(fc => fc.reviewed);
    onValidityChange(allReviewed);
  }, [fileChunks, onValidityChange]);

  // Load chunks (placeholder - would need to fetch from database)
  useEffect(() => {
    if (!currentSession?.knowledge_files_data || currentSession.knowledge_files_data.length === 0) {
      return;
    }

    const loadChunks = async () => {
      setIsLoading(true);
      try {
        // TODO: Fetch actual chunks from database
        // For now, simulate chunks
        const files = currentSession.knowledge_files_data;
        const chunks: FileChunks[] = files.map((file, index) => ({
          fileId: file.slug || `file-${index}`,
          fileName: file.title,
          chunks: [
            {
              id: `chunk-1-${index}`,
              content: file.currentContent ?
                (typeof file.currentContent === 'string' ? file.currentContent.substring(0, 500) : '') :
                'No content available yet',
            },
            {
              id: `chunk-2-${index}`,
              content: file.currentContent && typeof file.currentContent === 'string' ?
                file.currentContent.substring(500, 1000) : '',
            },
          ].filter(c => c.content.length > 0),
          reviewed: false,
        }));

        setFileChunks(chunks);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load chunks';
        setError(message);
        addToast(message, 'error');
      } finally {
        setIsLoading(false);
      }
    };

    loadChunks();
  }, [currentSession?.knowledge_files_data, addToast]);

  const markFileReviewed = (fileId: string) => {
    setFileChunks(prev =>
      prev.map(fc =>
        fc.fileId === fileId ? { ...fc, reviewed: true } : fc
      )
    );
    addToast('File marked as reviewed', 'success');
  };

  const regenerateChunks = async (fileId: string) => {
    addToast('Chunk regeneration coming soon', 'info');
    // TODO: Implement chunk regeneration
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <p className="text-textMuted">Loading chunks...</p>
      </div>
    );
  }

  if (fileChunks.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-textMuted mb-4">No chunks available. Please go back and save files first.</p>
      </div>
    );
  }

  const currentFile = fileChunks[selectedFileIndex];
  const allReviewed = fileChunks.every(fc => fc.reviewed);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-text mb-2">Review Generated Chunks</h3>
        <p className="text-sm text-textMuted">
          Review the automatically generated chunks for each knowledge file. Chunks are used for AI retrieval.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-danger/10 border border-danger/30 rounded-lg">
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      {/* File Navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSelectedFileIndex(Math.max(0, selectedFileIndex - 1))}
            disabled={selectedFileIndex === 0}
          >
            Previous File
          </Button>
          <span className="text-sm text-textMuted">
            File {selectedFileIndex + 1} of {fileChunks.length}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSelectedFileIndex(Math.min(fileChunks.length - 1, selectedFileIndex + 1))}
            disabled={selectedFileIndex === fileChunks.length - 1}
          >
            Next File
          </Button>
        </div>
      </div>

      {/* File Chunks */}
      {currentFile && (
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              {/* File Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-lg font-semibold text-text">{currentFile.fileName}</h4>
                  <p className="text-sm text-textMuted mt-1">
                    {currentFile.chunks.length} chunks generated
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  {currentFile.reviewed ? (
                    <span className="text-xs text-success bg-success/20 px-2 py-1 rounded flex items-center">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Reviewed
                    </span>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => markFileReviewed(currentFile.fileId)}
                    >
                      Mark as Reviewed
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => regenerateChunks(currentFile.fileId)}
                  >
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Regenerate
                  </Button>
                </div>
              </div>

              {/* Chunks List */}
              <div className="space-y-3">
                {currentFile.chunks.map((chunk, index) => (
                  <div
                    key={chunk.id}
                    className="p-4 bg-surface-2 border border-border rounded-lg"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-xs font-medium text-textMuted">
                        Chunk {index + 1}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          // TODO: Open chunk detail modal
                          addToast('Chunk detail view coming soon', 'info');
                        }}
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        View Details
                      </Button>
                    </div>
                    <p className="text-sm text-text line-clamp-4">
                      {chunk.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {allReviewed && (
        <div className="p-4 bg-success/10 border border-success/30 rounded-lg">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 text-success" />
            <p className="text-sm text-success font-medium">
              All files reviewed! You can proceed to configure AI agents.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

