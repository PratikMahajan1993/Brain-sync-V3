import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChunkGenerationService } from '../../services/ChunkGenerationService';
import type { ChunkData, KnowledgeFile } from '../../types/qna-bootstrap';
import { StreamingMarkdownRenderer } from '../common/StreamingMarkdownRenderer';
import { ChunkEditorModalStream } from './ChunkEditorModalStream';
import { ChunkRefinementChatStream } from './ChunkRefinementChatStream';

interface ChunkReviewWizardV2StreamProps {
  projectId?: string;
}

interface ChunkReviewState {
  projectId: string;
  files: KnowledgeFile[];
  currentFileIndex: number;
  currentChunkIndex: number;
  chunks: ChunkData[];
  editedChunks: Map<number, ChunkData>;
  isGenerating: boolean;
  isStreaming: boolean;
  streamingContent: string;
  generationProgress: number;
  isSaving: boolean;
  canResume: boolean;
  showEditor: boolean;
  showRefinement: boolean;
  selectedChunkIndex: number;
}

export const ChunkReviewWizardV2Stream: React.FC<ChunkReviewWizardV2StreamProps> = ({
  projectId: propProjectId
}) => {
  const { projectId: paramProjectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const projectId = propProjectId || paramProjectId;

  const [state, setState] = useState<ChunkReviewState>({
    projectId: projectId || '',
    files: [],
    currentFileIndex: 0,
    currentChunkIndex: 0,
    chunks: [],
    editedChunks: new Map(),
    isGenerating: false,
    isStreaming: false,
    streamingContent: '',
    generationProgress: 0,
    isSaving: false,
    canResume: false,
    showEditor: false,
    showRefinement: false,
    selectedChunkIndex: 0
  });

  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (projectId) {
      loadProjectFiles();
    }
  }, [projectId]);

  const loadProjectFiles = async () => {
    try {
      // This would typically load files from the project
      // For now, we'll simulate with empty array
      setState(prev => ({ ...prev, files: [] }));
    } catch (error) {
      console.error('Error loading project files:', error);
    }
  };

  const generateChunksForFile = async (fileId: string) => {
    setState(prev => ({
      ...prev,
      isGenerating: true,
      isStreaming: true,
      streamingContent: '',
      generationProgress: 0
    }));

    try {
      await ChunkGenerationService.streamChunkGeneration(
        fileId,
        (status, progress) => {
          setState(prev => ({
            ...prev,
            generationProgress: progress
          }));
        },
        (chunk, index, total) => {
          setState(prev => ({
            ...prev,
            chunks: [...prev.chunks, chunk],
            streamingContent: chunk.content
          }));
        },
        (allChunks) => {
          setState(prev => ({
            ...prev,
            chunks: allChunks,
            isGenerating: false,
            isStreaming: false
          }));
        },
        (error) => {
          console.error('Error generating chunks:', error);
          setState(prev => ({
            ...prev,
            isGenerating: false,
            isStreaming: false
          }));
        }
      );
    } catch (error) {
      console.error('Error in chunk generation:', error);
      setState(prev => ({
        ...prev,
        isGenerating: false,
        isStreaming: false
      }));
    }
  };

  const handleEditChunk = (chunkIndex: number) => {
    setState(prev => ({
      ...prev,
      selectedChunkIndex: chunkIndex,
      showEditor: true
    }));
  };

  const handleRefineChunk = (chunkIndex: number) => {
    setState(prev => ({
      ...prev,
      selectedChunkIndex: chunkIndex,
      showRefinement: true
    }));
  };

  const handleSaveChunkEdit = (chunkIndex: number, editedChunk: ChunkData) => {
    setState(prev => {
      const newEditedChunks = new Map(prev.editedChunks);
      newEditedChunks.set(chunkIndex, editedChunk);

      return {
        ...prev,
        editedChunks: newEditedChunks,
        showEditor: false
      };
    });
  };

  const handleApplyRefinement = (chunkIndex: number, refinedContent: string) => {
    const chunk = state.chunks[chunkIndex];
    if (chunk) {
      const refinedChunk: ChunkData = {
        ...chunk,
        content: refinedContent,
        metadata: {
          ...chunk.metadata,
          refined: true,
          refinedAt: new Date().toISOString()
        }
      };

      setState(prev => {
        const newEditedChunks = new Map(prev.editedChunks);
        newEditedChunks.set(chunkIndex, refinedChunk);

        return {
          ...prev,
          editedChunks: newEditedChunks,
          showRefinement: false
        };
      });
    }
  };

  const handleNextFile = () => {
    if (state.currentFileIndex < state.files.length - 1) {
      setState(prev => ({
        ...prev,
        currentFileIndex: prev.currentFileIndex + 1,
        currentChunkIndex: 0,
        chunks: [],
        editedChunks: new Map(),
        streamingContent: ''
      }));
    }
  };

  const handlePreviousFile = () => {
    if (state.currentFileIndex > 0) {
      setState(prev => ({
        ...prev,
        currentFileIndex: prev.currentFileIndex - 1,
        currentChunkIndex: 0,
        chunks: [],
        editedChunks: new Map(),
        streamingContent: ''
      }));
    }
  };

  const handleNextChunk = () => {
    if (state.currentChunkIndex < state.chunks.length - 1) {
      setState(prev => ({
        ...prev,
        currentChunkIndex: prev.currentChunkIndex + 1
      }));
    }
  };

  const handlePreviousChunk = () => {
    if (state.currentChunkIndex > 0) {
      setState(prev => ({
        ...prev,
        currentChunkIndex: prev.currentChunkIndex - 1
      }));
    }
  };

  const handleCompleteReview = async () => {
    setState(prev => ({ ...prev, isSaving: true }));

    try {
      // Save all edited chunks
      const chunksToSave = state.chunks.map((chunk, index) => {
        const editedChunk = state.editedChunks.get(index);
        return editedChunk || chunk;
      });

      await ChunkGenerationService.saveChunksToDatabase(
        state.files[state.currentFileIndex].id,
        chunksToSave
      );

      // Move to next file or complete
      if (state.currentFileIndex < state.files.length - 1) {
        handleNextFile();
      } else {
        // All files completed
        navigate(`/project/${state.projectId}`);
      }
    } catch (error) {
      console.error('Error saving chunks:', error);
    } finally {
      setState(prev => ({ ...prev, isSaving: false }));
    }
  };

  const currentFile = state.files[state.currentFileIndex];
  const currentChunk = state.chunks[state.currentChunkIndex];
  const editedChunk = state.editedChunks.get(state.currentChunkIndex);

  if (!projectId) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Project Not Found</h2>
          <p className="text-gray-600 mb-6">The project ID is missing or invalid.</p>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  if (state.files.length === 0) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">No Knowledge Files</h2>
          <p className="text-gray-600 mb-6">This project doesn't have any knowledge files to review.</p>
          <button
            onClick={() => navigate(`/project/${projectId}`)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Return to Project
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900">
              Chunk Review: {currentFile?.title || 'Loading...'}
            </h2>
            <div className="text-sm text-gray-600">
              File {state.currentFileIndex + 1} of {state.files.length}
            </div>
          </div>

          {/* File Progress */}
          <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((state.currentFileIndex + 1) / state.files.length) * 100}%` }}
            />
          </div>

          {/* File Navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={handlePreviousFile}
              disabled={state.currentFileIndex === 0}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous File
            </button>

            <div className="text-sm text-gray-600">
              {state.chunks.length > 0 && `${state.currentChunkIndex + 1} of ${state.chunks.length} chunks`}
            </div>

            <button
              onClick={handleNextFile}
              disabled={state.currentFileIndex === state.files.length - 1}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next File
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-6">
          {state.isGenerating && (
            <div className="text-center py-12">
              <div className="inline-flex items-center space-x-2 text-gray-600 mb-4">
                <div className="w-6 h-6 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
                <span>Generating chunks...</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 max-w-md mx-auto">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${state.generationProgress}%` }}
                />
              </div>
              <p className="text-sm text-gray-500 mt-2">
                {Math.round(state.generationProgress)}% complete
              </p>
            </div>
          )}

          {state.isStreaming && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Live Preview: Chunk {state.chunks.length + 1}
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

          {!state.isGenerating && !state.isStreaming && state.chunks.length > 0 && (
            <div className="space-y-6">
              {/* Chunk Navigation */}
              <div className="flex items-center justify-between">
                <button
                  onClick={handlePreviousChunk}
                  disabled={state.currentChunkIndex === 0}
                  className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous Chunk
                </button>

                <div className="text-sm text-gray-600">
                  Chunk {state.currentChunkIndex + 1} of {state.chunks.length}
                </div>

                <button
                  onClick={handleNextChunk}
                  disabled={state.currentChunkIndex === state.chunks.length - 1}
                  className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next Chunk
                </button>
              </div>

              {/* Current Chunk */}
              {currentChunk && (
                <div className="border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {editedChunk?.metadata?.title || currentChunk.metadata?.title || `Chunk ${state.currentChunkIndex + 1}`}
                    </h3>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEditChunk(state.currentChunkIndex)}
                        className="px-3 py-1 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleRefineChunk(state.currentChunkIndex)}
                        className="px-3 py-1 bg-purple-600 text-white text-sm rounded-md hover:bg-purple-700"
                      >
                        AI Refine
                      </button>
                    </div>
                  </div>

                  <div className="prose prose-sm max-w-none">
                    <StreamingMarkdownRenderer
                      content={editedChunk?.content || currentChunk.content}
                      isStreaming={false}
                    />
                  </div>

                  {editedChunk && (
                    <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-md">
                      <div className="flex items-center space-x-2 text-green-800">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        <span className="text-sm font-medium">This chunk has been edited</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between pt-6 border-t border-gray-200">
                <button
                  onClick={() => navigate(`/project/${projectId}`)}
                  className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
                >
                  Cancel
                </button>

                <button
                  onClick={handleCompleteReview}
                  disabled={state.isSaving}
                  className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
                >
                  {state.isSaving ? 'Saving...' : 'Complete Review'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {state.showEditor && (
        <ChunkEditorModalStream
          chunk={state.chunks[state.selectedChunkIndex]}
          onSave={(editedChunk) => handleSaveChunkEdit(state.selectedChunkIndex, editedChunk)}
          onClose={() => setState(prev => ({ ...prev, showEditor: false }))}
        />
      )}

      {state.showRefinement && (
        <ChunkRefinementChatStream
          chunk={state.chunks[state.selectedChunkIndex]}
          onApply={(refinedContent) => handleApplyRefinement(state.selectedChunkIndex, refinedContent)}
          onClose={() => setState(prev => ({ ...prev, showRefinement: false }))}
        />
      )}
    </div>
  );
};
