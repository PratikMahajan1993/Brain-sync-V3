import { AlertCircle, File, Upload, X } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useKnowledgeStore } from '../../stores/useKnowledgeStore';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Progress } from '../ui/Progress';

interface KnowledgeUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
}

export const KnowledgeUploadModal: React.FC<KnowledgeUploadModalProps> = ({
  isOpen,
  onClose,
  projectId,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { uploadFile } = useKnowledgeStore();
  const { addToast } = useToastStore();
  const { user } = useAuthStore();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const validTypes = ['.txt', '.md', '.pdf', '.doc', '.docx'];
      const fileExt = '.' + file.name.split('.').pop()?.toLowerCase();

      if (!validTypes.includes(fileExt)) {
        addToast(`Invalid file type. Supported: ${validTypes.join(', ')}`, 'error');
        return;
      }

      // Validate file size (max 10MB)
      const maxSize = 10 * 1024 * 1024;
      if (file.size > maxSize) {
        addToast('File size must be less than 10MB', 'error');
        return;
      }

      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !user) return;

    setUploading(true);
    setProgress(0);

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 10, 90));
      }, 200);

      await uploadFile(selectedFile, projectId, user.id);

      clearInterval(progressInterval);
      setProgress(100);

      addToast('File uploaded and processing started!', 'success');

      setTimeout(() => {
        handleClose();
      }, 500);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to upload file';
      addToast(message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    if (!uploading) {
      setSelectedFile(null);
      setProgress(0);
      onClose();
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      // Create a fake input event to reuse validation logic
      const fakeEvent = {
        target: { files: [file] }
      } as React.ChangeEvent<HTMLInputElement>;
      handleFileSelect(fakeEvent);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="md">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-text">Upload Knowledge File</h2>
        <button
          onClick={handleClose}
          disabled={uploading}
          className="text-textMuted hover:text-text transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-4">
        {!selectedFile ? (
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-brand-500 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-12 h-12 text-textMuted mx-auto mb-4" />
            <p className="text-text font-medium mb-2">
              Drop your file here or click to browse
            </p>
            <p className="text-sm text-textMuted">
              Supported: .txt, .md, .pdf, .doc, .docx (max 10MB)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.pdf,.doc,.docx"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center space-x-3 p-4 bg-surface-2 rounded-lg">
              <File className="w-8 h-8 text-brand-500 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-text font-medium truncate">{selectedFile.name}</p>
                <p className="text-sm text-textMuted">
                  {(selectedFile.size / 1024).toFixed(2)} KB
                </p>
              </div>
              {!uploading && (
                <button
                  onClick={() => setSelectedFile(null)}
                  className="text-textMuted hover:text-danger transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {uploading && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-textMuted">Uploading...</span>
                  <span className="text-text font-medium">{progress}%</span>
                </div>
                <Progress value={progress} variant="linear" />
              </div>
            )}

            <div className="flex items-start space-x-2 p-3 bg-brand-500/10 border border-brand-500/20 rounded-lg">
              <AlertCircle className="w-5 h-5 text-brand-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-textMuted">
                Your file will be processed and chunked for AI retrieval. This may take a few minutes.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end space-x-3 pt-6">
        <Button
          type="button"
          variant="secondary"
          onClick={handleClose}
          disabled={uploading}
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="primary"
          onClick={handleUpload}
          disabled={!selectedFile || uploading}
        >
          {uploading ? `Uploading ${progress}%` : 'Upload File'}
        </Button>
      </div>
    </Modal>
  );
};

