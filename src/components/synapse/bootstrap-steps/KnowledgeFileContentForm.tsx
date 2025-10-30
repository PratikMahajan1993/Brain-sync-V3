import { CheckCircle, Circle, Edit3, RotateCcw } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAutoSave } from '../../../hooks/useAutoSave';
import { BootstrapSessionService } from '../../../services/BootstrapSessionService';
import { GeminiBootstrapClient } from '../../../services/GeminiBootstrapClient';
import type { BootstrapKnowledgeFile } from '../../../types/bootstrap';
import { MarkdownEditorModal } from '../MarkdownEditorModal';

interface Props {
  sessionId: string;
  projectData: {
    name: string;
    description: string;
    missionStatement: string;
    goals: string[];
  };
  initialFiles?: BootstrapKnowledgeFile[];
  onNext: () => void;
  onBack: () => void;
}

export const KnowledgeFileContentForm: React.FC<Props> = ({
  sessionId,
  projectData,
  initialFiles = [],
  onNext,
  onBack
}) => {
  const [files, setFiles] = useState<BootstrapKnowledgeFile[]>(initialFiles || []);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [editingFile, setEditingFile] = useState<BootstrapKnowledgeFile | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Robust content detection for completed files
  const completedFiles = files ? files.filter(file => {
    const contentValue = file.currentContent;
    if (typeof contentValue === 'string' && contentValue.trim().length > 0) {
      return true;
    }
    if (contentValue && typeof contentValue === 'object') {
      const serialized = JSON.stringify(contentValue);
      return serialized.trim().length > 2; // More than just '{}'
    }
    return false;
  }) : [];

  // Auto-save functionality
  const { isSaving: isAutoSaving } = useAutoSave(files, {
    onSave: async (filesData) => {
      try {
        await BootstrapSessionService.saveStep4Data(sessionId, filesData);
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    }
    // Using default delay of 60 seconds (1 minute)
  });

  // Generate content for files that don't have content yet
  useEffect(() => {
    const generateMissingContent = async () => {
      // Use robust content detection
      const filesNeedingContent = files.filter(file => {
        const contentValue = file.currentContent;
        if (typeof contentValue === 'string' && contentValue.trim().length > 0) {
          return false; // Has content
        }
        if (contentValue && typeof contentValue === 'object') {
          const serialized = JSON.stringify(contentValue);
          return serialized.trim().length <= 2; // Empty object
        }
        return true; // No content
      });

      if (filesNeedingContent.length > 0 && (!initialFiles || initialFiles.length === 0)) {
        setIsGenerating(true);
        setError(null);

        try {
          const updatedFiles = [...files];

          for (let i = 0; i < filesNeedingContent.length; i++) {
            const file = filesNeedingContent[i];
            const updatedFile = await GeminiBootstrapClient.generateKnowledgeFileContent(
              file,
              projectData,
              sessionId
            );

            const fileIndex = updatedFiles.findIndex(f => f.slug === file.slug);
            if (fileIndex !== -1) {
              updatedFiles[fileIndex] = updatedFile;
            }
          }

          setFiles(updatedFiles);
        } catch (err) {
          console.error('Error generating content:', err);
          setError('Failed to generate content for some files. You can generate them individually.');
        } finally {
          setIsGenerating(false);
        }
      }
    };

    generateMissingContent();
  }, []);

  // Load saved data when initialFiles change (when navigating back to this step)
  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      // Debug: Log files to check if content is present
      console.log('KnowledgeFileContentForm: Loading initialFiles', {
        count: initialFiles.length,
        filesWithContent: initialFiles.filter(f => f.currentContent && f.currentContent.trim() !== '').length,
        filesDetails: initialFiles.map(f => ({
          title: f.title,
          slug: f.slug,
          hasContent: !!(f.currentContent && f.currentContent.trim() !== ''),
          contentLength: f.currentContent?.length || 0,
          contentType: typeof f.currentContent
        }))
      });
      setFiles(initialFiles);
    }
  }, [initialFiles]);

  const generateFileContent = async (file: BootstrapKnowledgeFile) => {
    setIsGenerating(true);
    setError(null);

    try {
      const updatedFile = await GeminiBootstrapClient.generateKnowledgeFileContent(
        file,
        projectData,
        sessionId
      );

      setFiles(prev => prev.map(f => f.slug === file.slug ? updatedFile : f));

      // If this file is currently being edited, update the editingFile state too
      if (editingFile && editingFile.slug === file.slug) {
        setEditingFile(updatedFile);
      }
    } catch (err) {
      console.error('Error generating content:', err);
      setError(`Failed to generate content for "${file.title}". Please try again.`);
    } finally {
      setIsGenerating(false);
    }
  };

  const openEditor = (file: BootstrapKnowledgeFile) => {
    setEditingFile(file);
    setIsModalOpen(true);
  };

  const handleSaveFile = (updatedFile: BootstrapKnowledgeFile) => {
    setFiles(prev => prev.map(f => f.slug === updatedFile.slug ? updatedFile : f));
    setIsModalOpen(false);
    setEditingFile(null);
  };

  const handleRegenerateFile = async (file: BootstrapKnowledgeFile) => {
    await generateFileContent(file);
  };

  const handleSaveAndNext = async () => {
    setIsSaving(true);
    try {
      await BootstrapSessionService.saveStep4Data(sessionId, files);
      onNext();
    } catch (err) {
      console.error('Error saving files:', err);
      setError('Failed to save knowledge files. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const canProceed = files.length > 0 && completedFiles.length === files.length;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="mb-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Knowledge File Content</h3>
        <p className="text-gray-600">
          Generate and refine content for each knowledge file. Click on any file to edit it with AI assistance.
        </p>

        {/* Progress */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
            <span>Progress</span>
            <span>{completedFiles.length} of {files.length} completed</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${files.length > 0 ? (completedFiles.length / files.length) * 100 : 0}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Auto-save indicator */}
      {isAutoSaving && (
        <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex items-center">
            <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span className="text-sm text-blue-700">Auto-saving...</span>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex">
            <svg className="h-5 w-5 text-red-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <div>
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Files List */}
      <div className="flex-1 overflow-y-auto">
        <div className="space-y-4">
          {files.map((file, index) => {
            // More robust content detection - handle various edge cases
            const contentValue = file.currentContent;
            let hasContent = false;
            let contentString = '';

            if (typeof contentValue === 'string' && contentValue.trim().length > 0) {
              hasContent = true;
              contentString = contentValue;
            } else if (contentValue && typeof contentValue === 'object') {
              // Handle case where content might be stored as object
              const serialized = JSON.stringify(contentValue);
              if (serialized.trim().length > 2) { // More than just '{}'
                hasContent = true;
                contentString = serialized;
              }
            }

            const wordCount = hasContent ? contentString.trim().split(/\s+/).length : 0;

            return (
              <div
                key={file.slug}
                className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      {hasContent ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <Circle className="w-5 h-5 text-gray-400" />
                      )}
                      <div>
                        <h4 className="font-semibold text-gray-900">{file.title}</h4>
                        <p className="text-sm text-gray-600">{file.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <span className="bg-gray-100 px-2 py-1 rounded">{file.category}</span>
                      {hasContent && (
                        <span>{wordCount} words</span>
                      )}
                      {file.frontmatter?.is_library_template && (
                        <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded">Library Template</span>
                      )}
                      {file.frontmatter?.is_custom_template && (
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded">Custom</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    {!hasContent && (
                      <button
                        onClick={() => generateFileContent(file)}
                        disabled={isGenerating}
                        className="px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <RotateCcw className="w-4 h-4 mr-1" />
                        Generate
                      </button>
                    )}

                    <button
                      onClick={() => openEditor(file)}
                      className="px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors flex items-center"
                    >
                      <Edit3 className="w-4 h-4 mr-1" />
                      {hasContent ? 'Edit' : 'Create'}
                    </button>
                  </div>
                </div>

                {hasContent && (
                  <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">Preview</span>
                      <span className="text-xs text-gray-500">{wordCount} words</span>
                      {file.frontmatter?.synapseGenerated && (
                        <span className="text-xs text-purple-600 bg-purple-100 px-2 py-0.5 rounded">From Synapse Chat</span>
                      )}
                    </div>
                    <div className="text-sm text-gray-600 line-clamp-3 prose prose-sm max-w-none prose-headings:text-gray-900 prose-p:text-gray-600 prose-strong:text-gray-900 prose-ul:text-gray-600 prose-ol:text-gray-600 prose-li:text-gray-600">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          h1: ({ children }) => <h1 className="text-lg font-bold text-gray-900 mb-2">{children}</h1>,
                          h2: ({ children }) => <h2 className="text-base font-semibold text-gray-900 mb-1">{children}</h2>,
                          h3: ({ children }) => <h3 className="text-sm font-semibold text-gray-900 mb-1">{children}</h3>,
                          p: ({ children }) => <p className="text-gray-600 mb-2 text-sm">{children}</p>,
                          ul: ({ children }) => <ul className="list-disc list-inside mb-2 text-gray-600 text-sm space-y-0.5">{children}</ul>,
                          ol: ({ children }) => <ol className="list-decimal list-inside mb-2 text-gray-600 text-sm space-y-0.5">{children}</ol>,
                          li: ({ children }) => <li className="text-gray-600 text-sm">{children}</li>,
                          strong: ({ children }) => <strong className="font-semibold text-gray-900 text-sm">{children}</strong>,
                          em: ({ children }) => <em className="italic text-gray-700 text-sm">{children}</em>,
                          code: ({ children }) => <code className="bg-gray-200 text-gray-800 px-1 py-0.5 rounded text-xs font-mono">{children}</code>,
                        }}
                      >
                        {contentString.substring(0, 200) + (contentString.length > 200 ? '...' : '')}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-6 flex justify-between">
        <button
          onClick={onBack}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
        >
          Back
        </button>

        <div className="flex space-x-3">
          <button
            onClick={() => {
              // Use robust content detection
              const filesNeedingContent = files.filter(file => {
                const contentValue = file.currentContent;
                if (typeof contentValue === 'string' && contentValue.trim().length > 0) {
                  return false; // Has content
                }
                if (contentValue && typeof contentValue === 'object') {
                  const serialized = JSON.stringify(contentValue);
                  return serialized.trim().length <= 2; // Empty object
                }
                return true; // No content
              });
              filesNeedingContent.forEach(file => generateFileContent(file));
            }}
            disabled={isGenerating}
            className="px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4 mr-1" />
            {isGenerating ? 'Generating...' : 'Generate All Missing'}
          </button>

          <button
            onClick={handleSaveAndNext}
            disabled={!canProceed || isSaving}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Next: AI Agents'}
          </button>
        </div>
      </div>

      {/* Markdown Editor Modal */}
      {editingFile && (
        <MarkdownEditorModal
          open={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingFile(null);
          }}
          file={editingFile}
          onSave={handleSaveFile}
          onRegenerate={handleRegenerateFile}
          sessionId={sessionId}
        />
      )}
    </div>
  );
};
