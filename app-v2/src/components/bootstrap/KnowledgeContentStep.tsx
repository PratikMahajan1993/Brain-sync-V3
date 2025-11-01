import { Loader2, MessageCircle, RefreshCw, SkipForward } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { BootstrapKnowledgeFile } from '@shared/types/bootstrap';
import { useBootstrapStore } from '../../stores/useBootstrapStore';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Progress } from '../ui/Progress';
import { Tabs } from '../ui/Tabs';

interface KnowledgeContentStepProps {
  onValidityChange: (isValid: boolean) => void;
}

export const KnowledgeContentStep: React.FC<KnowledgeContentStepProps> = ({
  onValidityChange,
}) => {
  const {
    currentSession,
    updateSession,
    loading,
  } = useBootstrapStore();
  const { addToast } = useToastStore();

  const [files, setFiles] = useState<BootstrapKnowledgeFile[]>(
    (currentSession?.knowledge_files_data || []) as BootstrapKnowledgeFile[]
  );
  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingFileId, setGeneratingFileId] = useState<string | null>(null);
  const [streamingContent, setStreamingContent] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [chatMessage, setChatMessage] = useState('');
  const [isRefining, setIsRefining] = useState(false);

  const currentFile = files[currentFileIndex];

  // Check validity: at least one file should have content
  useEffect(() => {
    const completedFiles = files.filter(f =>
      f.currentContent && typeof f.currentContent === 'string' && f.currentContent.trim().length > 200
    );
    const isValid = completedFiles.length > 0 || files.length === 0;
    onValidityChange(isValid);
  }, [files, onValidityChange]);

  // Initialize files from session
  useEffect(() => {
    if (currentSession?.knowledge_files_data) {
      setFiles(currentSession.knowledge_files_data as BootstrapKnowledgeFile[]);
    }
  }, [currentSession?.knowledge_files_data]);

  const generateContentForFile = async (file: BootstrapKnowledgeFile) => {
    if (!currentSession?.id) return;

    setIsGenerating(true);
    setGeneratingFileId(file.slug);
    setStreamingContent('');
    setError(null);

    try {
      const { GeminiBootstrapClient } = await import('@shared/services/GeminiBootstrapClient');

      if (!currentSession.project_name || !currentSession.mission_statement) {
        throw new Error('Project settings must be completed first');
      }

      const updatedFile = await GeminiBootstrapClient.generateKnowledgeFileContent(
        file,
        {
          name: currentSession.project_name,
          description: currentSession.project_description || '',
          missionStatement: currentSession.mission_statement,
          goals: currentSession.high_level_goals || [],
        },
        currentSession.id
      );

      // Update file in state
      setFiles(prev =>
        prev.map(f => (f.slug === file.slug ? updatedFile : f))
      );

      // Save to session
      const updatedFiles = files.map(f => (f.slug === file.slug ? updatedFile : f));
      await updateSession(currentSession.id, {
        knowledge_files_data: updatedFiles,
      });

      addToast(`Content generated for ${file.title}!`, 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate content';
      setError(message);
      addToast(message, 'error');
    } finally {
      setIsGenerating(false);
      setGeneratingFileId(null);
      setStreamingContent('');
    }
  };

  const refineContent = async (file: BootstrapKnowledgeFile, message: string) => {
    if (!currentSession?.id || !message.trim()) return;

    setIsRefining(true);
    setError(null);

    try {
      const { GeminiBootstrapClient } = await import('@shared/services/GeminiBootstrapClient');

      const refinedContent = await GeminiBootstrapClient.refineKnowledgeFileContent(
        file,
        message,
        null, // section - can be enhanced later
        {
          name: currentSession.project_name || '',
          missionStatement: currentSession.mission_statement || '',
        },
        currentSession.id
      );

      // Update file
      const updatedFile = {
        ...file,
        currentContent: refinedContent,
        chatHistory: [
          ...(file.chatHistory || []),
          { role: 'user', message, timestamp: new Date().toISOString() },
          { role: 'ai', message: 'Content refined successfully', timestamp: new Date().toISOString() },
        ],
      };

      setFiles(prev =>
        prev.map(f => (f.slug === file.slug ? updatedFile : f))
      );

      // Save to session
      const updatedFiles = files.map(f => (f.slug === file.slug ? updatedFile : f));
      await updateSession(currentSession.id, {
        knowledge_files_data: updatedFiles,
      });

      setChatMessage('');
      addToast('Content refined!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to refine content';
      setError(message);
      addToast(message, 'error');
    } finally {
      setIsRefining(false);
    }
  };

  const skipFile = () => {
    if (currentFileIndex < files.length - 1) {
      setCurrentFileIndex(currentFileIndex + 1);
    }
  };

  const handleNext = () => {
    if (currentFileIndex < files.length - 1) {
      setCurrentFileIndex(currentFileIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentFileIndex > 0) {
      setCurrentFileIndex(currentFileIndex - 1);
    }
  };

  const completedFiles = files.filter(f =>
    f.currentContent && typeof f.currentContent === 'string' && f.currentContent.trim().length > 200
  );
  const progress = files.length > 0 ? (completedFiles.length / files.length) * 100 : 0;

  if (files.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-textMuted mb-4">No templates selected. Please go back and select templates.</p>
        <Button variant="secondary" onClick={() => onValidityChange(false)}>
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-text mb-2">Generate Knowledge File Content</h3>
        <p className="text-sm text-textMuted mb-4">
          Generate comprehensive content for each knowledge file template. You can refine content using chat.
        </p>

        {/* Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-textMuted">
              {completedFiles.length} of {files.length} files completed
            </span>
            <span className="text-text font-medium">{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} />
        </div>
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
            onClick={handlePrevious}
            disabled={currentFileIndex === 0}
          >
            Previous File
          </Button>
          <span className="text-sm text-textMuted">
            File {currentFileIndex + 1} of {files.length}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleNext}
            disabled={currentFileIndex === files.length - 1}
          >
            Next File
          </Button>
        </div>

        <div className="flex items-center space-x-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={skipFile}
            disabled={currentFileIndex === files.length - 1}
          >
            <SkipForward className="w-4 h-4 mr-1" />
            Skip
          </Button>
        </div>
      </div>

      {/* Current File */}
      {currentFile && (
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              {/* File Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-lg font-semibold text-text">{currentFile.title}</h4>
                  <p className="text-sm text-textMuted mt-1">{currentFile.description}</p>
                  <span className="inline-block mt-2 text-xs text-textMuted bg-surface px-2 py-1 rounded">
                    {currentFile.category}
                  </span>
                </div>
                {currentFile.currentContent && typeof currentFile.currentContent === 'string' &&
                 currentFile.currentContent.trim().length > 200 && (
                  <span className="text-xs text-success bg-success/20 px-2 py-1 rounded">
                    ✓ Complete
                  </span>
                )}
              </div>

              {/* Content Generation */}
              {(!currentFile.currentContent ||
                (typeof currentFile.currentContent === 'string' && currentFile.currentContent.trim().length < 200)) && (
                <div className="space-y-3">
                  <Button
                    variant="primary"
                    onClick={() => generateContentForFile(currentFile)}
                    disabled={isGenerating || generatingFileId === currentFile.slug}
                    className="w-full"
                  >
                    {isGenerating && generatingFileId === currentFile.slug ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Generating Content...
                      </>
                    ) : (
                      'Generate Content'
                    )}
                  </Button>
                  {isGenerating && generatingFileId === currentFile.slug && streamingContent && (
                    <div className="p-4 bg-surface-2 rounded-lg">
                      <p className="text-sm text-textMuted">Generating content...</p>
                    </div>
                  )}
                </div>
              )}

              {/* Content Display */}
              {currentFile.currentContent && typeof currentFile.currentContent === 'string' &&
               currentFile.currentContent.trim().length > 200 && (
                <div className="space-y-4">
                  <Tabs
                    value="preview"
                    tabs={[
                      { value: 'preview', label: 'Preview' },
                      { value: 'chat', label: 'Refine with Chat' },
                    ]}
                    onChange={() => {}}
                  >
                    <div className="mt-4">
                      {(() => {
                        // Simple markdown preview (can be enhanced with markdown renderer)
                        const content = currentFile.currentContent as string;
                        return (
                          <div className="prose prose-invert max-w-none">
                            <pre className="whitespace-pre-wrap text-sm text-text bg-surface-2 p-4 rounded-lg max-h-96 overflow-y-auto">
                              {content}
                            </pre>
                          </div>
                        );
                      })()}
                    </div>
                  </Tabs>

                  {/* Chat Refinement */}
                  <div className="border-t border-border pt-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <MessageCircle className="w-4 h-4 text-brand-500" />
                      <span className="text-sm font-medium text-text">Refine Content</span>
                    </div>
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={chatMessage}
                        onChange={(e) => setChatMessage(e.target.value)}
                        placeholder="E.g., 'Make the introduction more detailed' or 'Add more examples'"
                        className="flex-1 px-3 py-2 bg-surface border border-border rounded-lg text-sm text-text placeholder-textMuted focus:outline-none focus:ring-2 focus:ring-brand-500"
                        disabled={isRefining}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            refineContent(currentFile, chatMessage);
                          }
                        }}
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => refineContent(currentFile, chatMessage)}
                        disabled={!chatMessage.trim() || isRefining}
                      >
                        {isRefining ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <RefreshCw className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

