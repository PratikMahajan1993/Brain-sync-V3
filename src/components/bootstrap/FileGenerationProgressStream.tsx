import React, { useEffect, useRef, useState } from 'react';
import { QnABootstrapService } from '../../services/QnABootstrapService';
import type { KnowledgeFileTemplate, ProjectBlueprint } from '../../types/qna-bootstrap';
import { StreamingMarkdownRenderer } from '../common/StreamingMarkdownRenderer';

interface FileGenerationProgressStreamProps {
  sessionId: string;
  blueprint: ProjectBlueprint;
  projectContext: any;
  onComplete: (projectId: string) => void;
  onError: (error: Error) => void;
}

interface FileGenerationState {
  currentFileIndex: number;
  files: Array<{
    template: KnowledgeFileTemplate;
    status: 'pending' | 'generating' | 'completed' | 'failed';
    fileId?: string;
    error?: string;
  }>;
  streamingContent: string;
  isGenerating: boolean;
  overallProgress: number;
}

export const FileGenerationProgressStream: React.FC<FileGenerationProgressStreamProps> = ({
  sessionId,
  blueprint,
  projectContext,
  onComplete,
  onError
}) => {
  const [state, setState] = useState<FileGenerationState>({
    currentFileIndex: 0,
    files: blueprint.knowledgeTemplates.map(template => ({
      template,
      status: 'pending'
    })),
    streamingContent: '',
    isGenerating: false,
    overallProgress: 0
  });

  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    generateFiles();
  }, []);

  const generateFiles = async () => {
    setState(prev => ({ ...prev, isGenerating: true }));

    try {
      // Create project first
      const projectId = await QnABootstrapService.createProjectFromBlueprint(sessionId, blueprint);

      // Update project context
      const updatedProjectContext = {
        ...projectContext,
        projectId,
        projectName: blueprint.project.name,
        projectDescription: blueprint.project.missionStatement
      };

      // Generate files one by one
      for (let i = 0; i < state.files.length; i++) {
        const file = state.files[i];

        // Skip if already completed or failed
        if (file.status === 'completed' || file.status === 'failed') {
          continue;
        }

        setState(prev => ({
          ...prev,
          currentFileIndex: i,
          files: prev.files.map((f, idx) =>
            idx === i ? { ...f, status: 'generating' } : f
          ),
          streamingContent: ''
        }));

        try {
          await QnABootstrapService.streamKnowledgeFileContent(
            file.template,
            updatedProjectContext,
            (chunk, accumulated) => {
              setState(prev => ({
                ...prev,
                streamingContent: accumulated
              }));
            },
            (fullContent, fileId) => {
              setState(prev => ({
                ...prev,
                files: prev.files.map((f, idx) =>
                  idx === i ? { ...f, status: 'completed', fileId } : f
                ),
                overallProgress: ((i + 1) / state.files.length) * 100
              }));
            },
            (error) => {
              setState(prev => ({
                ...prev,
                files: prev.files.map((f, idx) =>
                  idx === i ? { ...f, status: 'failed', error: error.message } : f
                )
              }));
            }
          );
        } catch (error) {
          setState(prev => ({
            ...prev,
            files: prev.files.map((f, idx) =>
              idx === i ? { ...f, status: 'failed', error: error.message } : f
            )
          }));
        }
      }

      // Check if all files completed successfully
      const completedFiles = state.files.filter(f => f.status === 'completed');
      const failedFiles = state.files.filter(f => f.status === 'failed');

      if (completedFiles.length === state.files.length) {
        // All files completed successfully
        onComplete(projectId);
      } else if (failedFiles.length > 0) {
        // Some files failed
        const errorMessage = `${failedFiles.length} file(s) failed to generate. You can continue with the successful files or retry the failed ones.`;
        onError(new Error(errorMessage));
      }

    } catch (error) {
      console.error('Error in file generation:', error);
      onError(error as Error);
    } finally {
      setState(prev => ({ ...prev, isGenerating: false }));
    }
  };

  const retryFailedFiles = async () => {
    const failedFiles = state.files.filter(f => f.status === 'failed');

    for (const file of failedFiles) {
      const fileIndex = state.files.findIndex(f => f === file);

      setState(prev => ({
        ...prev,
        currentFileIndex: fileIndex,
        files: prev.files.map((f, idx) =>
          idx === fileIndex ? { ...f, status: 'generating', error: undefined } : f
        ),
        streamingContent: ''
      }));

      try {
        await QnABootstrapService.streamKnowledgeFileContent(
          file.template,
          projectContext,
          (chunk, accumulated) => {
            setState(prev => ({
              ...prev,
              streamingContent: accumulated
            }));
          },
          (fullContent, fileId) => {
            setState(prev => ({
              ...prev,
              files: prev.files.map((f, idx) =>
                idx === fileIndex ? { ...f, status: 'completed', fileId } : f
              )
            }));
          },
          (error) => {
            setState(prev => ({
              ...prev,
              files: prev.files.map((f, idx) =>
                idx === fileIndex ? { ...f, status: 'failed', error: error.message } : f
              )
            }));
          }
        );
      } catch (error) {
        setState(prev => ({
          ...prev,
          files: prev.files.map((f, idx) =>
            idx === fileIndex ? { ...f, status: 'failed', error: error.message } : f
          )
        }));
      }
    }
  };

  const skipFailedFiles = () => {
    const completedFiles = state.files.filter(f => f.status === 'completed');
    if (completedFiles.length > 0) {
      onComplete(projectContext.projectId);
    } else {
      onError(new Error('No files were generated successfully'));
    }
  };

  const currentFile = state.files[state.currentFileIndex];
  const completedCount = state.files.filter(f => f.status === 'completed').length;
  const failedCount = state.files.filter(f => f.status === 'failed').length;
  const pendingCount = state.files.filter(f => f.status === 'pending').length;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Generating Knowledge Files...
          </h2>
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm text-gray-600">
              Progress: {completedCount} of {state.files.length} files complete
            </div>
            <div className="text-sm font-medium text-gray-900">
              {Math.round(state.overallProgress)}%
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${state.overallProgress}%` }}
            />
          </div>
        </div>

        {/* File List */}
        <div className="p-6 border-b border-gray-200">
          <div className="space-y-3">
            {state.files.map((file, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center space-x-3">
                  {file.status === 'completed' && (
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                  {file.status === 'generating' && (
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}
                  {file.status === 'failed' && (
                    <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                  {file.status === 'pending' && (
                    <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 bg-gray-400 rounded-full" />
                    </div>
                  )}

                  <div>
                    <div className="font-medium text-gray-900">{file.template.title}</div>
                    <div className="text-sm text-gray-500">{file.template.description}</div>
                    {file.error && (
                      <div className="text-sm text-red-600 mt-1">{file.error}</div>
                    )}
                  </div>
                </div>

                <div className="text-sm text-gray-500 capitalize">
                  {file.status === 'generating' ? 'Generating...' : file.status}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Preview */}
        {currentFile && currentFile.status === 'generating' && (
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Live Preview: {currentFile.template.title}
            </h3>
            <div
              ref={contentRef}
              className="max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-4 bg-gray-50"
            >
              <StreamingMarkdownRenderer
                content={state.streamingContent}
                isStreaming={true}
                className="prose prose-sm max-w-none"
              />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="p-6">
          {failedCount > 0 && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-red-800">
                    {failedCount} file(s) failed to generate
                  </h4>
                  <p className="text-sm text-red-600 mt-1">
                    You can retry the failed files or continue with the successful ones.
                  </p>
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={retryFailedFiles}
                    className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    Retry Failed Files
                  </button>
                  <button
                    onClick={skipFailedFiles}
                    className="px-4 py-2 bg-gray-600 text-white text-sm font-medium rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
                  >
                    Skip Failed Files
                  </button>
                </div>
              </div>
            </div>
          )}

          {state.isGenerating && (
            <div className="text-center">
              <div className="inline-flex items-center space-x-2 text-gray-600">
                <div className="w-4 h-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
                <span>Generating files...</span>
              </div>
            </div>
          )}

          {!state.isGenerating && completedCount === state.files.length && (
            <div className="text-center">
              <div className="inline-flex items-center space-x-2 text-green-600">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                <span className="font-medium">All files generated successfully!</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
