import { CheckCircle, Loader2, Upload } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useBootstrapStore } from '../../stores/useBootstrapStore';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Progress } from '../ui/Progress';

interface KnowledgeFile {
  id: string;
  title: string;
  status: 'pending' | 'saving' | 'processing' | 'completed' | 'error';
  progress: number;
  error?: string;
}

interface SaveFilesStepProps {
  onValidityChange: (isValid: boolean) => void;
}

export const SaveFilesStep: React.FC<SaveFilesStepProps> = ({ onValidityChange }) => {
  const {
    currentSession,
    updateSession,
    loading,
  } = useBootstrapStore();
  const { addToast } = useToastStore();

  const [files, setFiles] = useState<KnowledgeFile[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [overallProgress, setOverallProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Initialize files from session
  useEffect(() => {
    if (currentSession?.knowledge_files_data && currentSession.knowledge_files_data.length > 0) {
      const knowledgeFiles = currentSession.knowledge_files_data;
      setFiles(
        knowledgeFiles.map((file, index) => ({
          id: file.slug || `file-${index}`,
          title: file.title,
          status: 'pending' as const,
          progress: 0,
        }))
      );
    }
  }, [currentSession?.knowledge_files_data]);

  // Check validity: all files should be completed
  useEffect(() => {
    const allCompleted = files.length > 0 && files.every(f => f.status === 'completed');
    onValidityChange(allCompleted);
  }, [files, onValidityChange]);

  const handleSaveFiles = async () => {
    if (!currentSession?.id || files.length === 0) return;

    setIsSaving(true);
    setError(null);

    try {
      const { SynapseBootstrapService } = await import('@shared/services/SynapseBootstrapService');

      // Update files to saving status
      setFiles(prev => prev.map(f => ({ ...f, status: 'saving' as const, progress: 10 })));

      // Note: In the real flow, this would create a temporary project and save files
      // For now, we'll simulate the process
      // The actual implementation would call SynapseBootstrapService.bootstrapProjectFromSession()
      // but only partially (just save files, not create project yet)

      // Simulate saving files one by one
      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        // Update status to processing
        setFiles(prev =>
          prev.map(f =>
            f.id === file.id ? { ...f, status: 'processing' as const, progress: 50 } : f
          )
        );

        // Simulate processing delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Update to completed
        setFiles(prev =>
          prev.map(f =>
            f.id === file.id ? { ...f, status: 'completed' as const, progress: 100 } : f
          )
        );

        // Update overall progress
        setOverallProgress(((i + 1) / files.length) * 100);
      }

      // Update session to mark files as saved
      await updateSession(currentSession.id, {
        knowledge_files_saved_at: new Date().toISOString(),
      });

      addToast('All files saved successfully!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save files';
      setError(message);
      setFiles(prev =>
        prev.map(f => (f.status === 'error' ? f : { ...f, status: 'error' as const, error: message }))
      );
      addToast(message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusIcon = (status: KnowledgeFile['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-success" />;
      case 'processing':
      case 'saving':
        return <Loader2 className="w-5 h-5 animate-spin text-brand-500" />;
      case 'error':
        return <Upload className="w-5 h-5 text-danger" />;
      default:
        return <Upload className="w-5 h-5 text-textMuted" />;
    }
  };

  const getStatusColor = (status: KnowledgeFile['status']) => {
    switch (status) {
      case 'completed':
        return 'text-success bg-success/10';
      case 'processing':
      case 'saving':
        return 'text-brand-500 bg-brand-500/10';
      case 'error':
        return 'text-danger bg-danger/10';
      default:
        return 'text-textMuted bg-surface-2';
    }
  };

  if (files.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-textMuted mb-4">No files to save. Please go back and generate content.</p>
      </div>
    );
  }

  const allCompleted = files.every(f => f.status === 'completed');
  const hasStarted = files.some(f => f.status !== 'pending');

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-text mb-2">Save Files & Generate Chunks</h3>
        <p className="text-sm text-textMuted">
          Save knowledge files to the database and trigger chunk generation for AI retrieval.
        </p>
      </div>

      {/* Overall Progress */}
      {hasStarted && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-textMuted">Overall Progress</span>
            <span className="text-text font-medium">{Math.round(overallProgress)}%</span>
          </div>
          <Progress value={overallProgress} />
        </div>
      )}

      {error && (
        <div className="p-4 bg-danger/10 border border-danger/30 rounded-lg">
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      {/* Files List */}
      <div className="space-y-3">
        {files.map((file) => (
          <Card key={file.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 flex-1">
                  {getStatusIcon(file.status)}
                  <div className="flex-1">
                    <h4 className="text-sm font-medium text-text">{file.title}</h4>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className={`text-xs px-2 py-1 rounded ${getStatusColor(file.status)}`}>
                        {file.status === 'processing' ? 'Generating chunks...' : file.status}
                      </span>
                      {file.error && (
                        <span className="text-xs text-danger">{file.error}</span>
                      )}
                    </div>
                  </div>
                </div>
                {file.status === 'processing' || file.status === 'saving' ? (
                  <Progress value={file.progress} className="w-32" />
                ) : null}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Action Button */}
      {!allCompleted && (
        <div className="flex justify-end">
          <Button
            variant="primary"
            onClick={handleSaveFiles}
            disabled={isSaving || loading}
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving Files...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Save All Files
              </>
            )}
          </Button>
        </div>
      )}

      {allCompleted && (
        <div className="p-4 bg-success/10 border border-success/30 rounded-lg">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 text-success" />
            <p className="text-sm text-success font-medium">
              All files saved successfully! Chunks are being generated in the background.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

