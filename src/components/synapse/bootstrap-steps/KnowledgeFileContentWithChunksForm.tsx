import { CheckCircle, ChevronLeft, ChevronRight, Circle, Edit3, Loader2, RotateCcw, SkipForward } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { BootstrapSessionService } from '../../../services/BootstrapSessionService';
import { ChunkStreamService } from '../../../services/ChunkStreamService';
import { GeminiBootstrapClient } from '../../../services/GeminiBootstrapClient';
import type { BootstrapKnowledgeFile } from '../../../types/bootstrap';
import { MarkdownEditorModal } from '../MarkdownEditorModal';
import { ChunkPreviewPanel, type ChunkData } from './ChunkPreviewPanel';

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

interface FileWithChunks extends BootstrapKnowledgeFile {
  hasChunks?: boolean;
  chunkCount?: number;
  chunkStatus?: 'pending' | 'generating' | 'completed' | 'failed';
  savedFileId?: string; // Database ID after saving
}

export const KnowledgeFileContentWithChunksForm: React.FC<Props> = ({
  sessionId,
  projectData,
  initialFiles = [],
  onNext,
  onBack
}) => {
  const [files, setFiles] = useState<FileWithChunks[]>(initialFiles || []);
  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  const [isGeneratingContent, setIsGeneratingContent] = useState(false);
  const [isGeneratingChunks, setIsGeneratingChunks] = useState(false);
  const [chunkProgress, setChunkProgress] = useState(0);
  const [streamingChunkIndex, setStreamingChunkIndex] = useState(0);
  const [chunks, setChunks] = useState<ChunkData[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [chunkError, setChunkError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [editingFile, setEditingFile] = useState<FileWithChunks | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tempProjectId, setTempProjectId] = useState<string | null>(null);

  const currentFile = files[currentFileIndex];
  const hasContent = currentFile?.currentContent && currentFile.currentContent.trim().length > 0;
  const hasChunks = currentFile?.hasChunks === true;

  // Initialize temp project for storing files
  useEffect(() => {
    const initTempProject = async () => {
      try {
        // Check if we already have a temp project ID in session
        const session = await BootstrapSessionService.getSession(sessionId);
        const existingTempId = session?.project_metadata?.tempProjectId as string | undefined;

        if (existingTempId) {
          setTempProjectId(existingTempId);
        } else {
          // Create new temp project
          const userId = session?.user_id;
          if (userId) {
            const newTempId = await ChunkStreamService.createTempBootstrapProject(userId, sessionId);
            setTempProjectId(newTempId);

            // Save temp project ID to session
            await BootstrapSessionService.saveProjectMetadata(sessionId, {
              ...session?.project_metadata,
              tempProjectId: newTempId
            });
          }
        }
      } catch (err) {
        console.error('Error initializing temp project:', err);
      }
    };

    initTempProject();
  }, [sessionId]);

  // Auto-generate content for current file if needed
  useEffect(() => {
    const generateContentIfNeeded = async () => {
      if (!currentFile || hasContent || isGeneratingContent) return;

      console.log('Auto-generating content for:', currentFile.title);
      await generateContent();
    };

    generateContentIfNeeded();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFileIndex, currentFile?.slug]);

  // Auto-generate chunks after content is ready (background process)
  useEffect(() => {
    const generateChunksIfNeeded = async () => {
      if (!hasContent || hasChunks || isGeneratingChunks || !currentFile?.savedFileId) return;

      console.log('Auto-generating chunks for:', currentFile.title);
      await generateChunks();
    };

    // Small delay to let user see the content first
    const timer = setTimeout(generateChunksIfNeeded, 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasContent, hasChunks, currentFile?.savedFileId]);

  // Load existing chunks if file already has them
  useEffect(() => {
    const loadExistingChunks = async () => {
      if (currentFile?.savedFileId && currentFile.hasChunks) {
        try {
          const existingChunks = await ChunkStreamService.loadChunks(currentFile.savedFileId);
          setChunks(existingChunks);
        } catch (err) {
          console.error('Error loading existing chunks:', err);
        }
      } else {
        setChunks([]);
      }
    };

    loadExistingChunks();
  }, [currentFileIndex, currentFile?.savedFileId, currentFile?.hasChunks]);

  const generateContent = async () => {
    setIsGeneratingContent(true);
    setError(null);

    try {
      const updatedFile = await GeminiBootstrapClient.generateKnowledgeFileContent(
        currentFile,
        projectData,
        sessionId
      );

      // Save content to database immediately
      if (!tempProjectId) {
        throw new Error('Temp project ID not initialized');
      }

      const savedFileId = await ChunkStreamService.saveKnowledgeFile(
        tempProjectId,
        updatedFile,
        updatedFile.currentContent
      );

      const fileWithId: FileWithChunks = {
        ...updatedFile,
        savedFileId,
        hasChunks: false,
        chunkCount: 0,
        chunkStatus: 'pending'
      };

      // Update local state
      setFiles(prev => prev.map((f, i) => i === currentFileIndex ? fileWithId : f));

      // Save to session
      await BootstrapSessionService.saveStep4FileData(sessionId, currentFile.slug, fileWithId);
    } catch (err) {
      console.error('Error generating content:', err);
      setError(`Failed to generate content: ${err instanceof Error ? err.message : 'Unknown error'}`);
      await BootstrapSessionService.logStep4Error(sessionId, currentFile.slug, 'content_generation', err as Error);
    } finally {
      setIsGeneratingContent(false);
    }
  };

  const generateChunks = async () => {
    if (!currentFile.savedFileId) {
      console.error('Cannot generate chunks: file not saved to database');
      return;
    }

    setIsGeneratingChunks(true);
    setChunkError(null);
    setChunkProgress(0);
    setStreamingChunkIndex(0);
    setChunks([]);

    try {
      await ChunkStreamService.streamChunkGeneration(
        currentFile.savedFileId,
        (status, progress) => {
          console.log(`Chunk generation progress: ${status} - ${progress}%`);
          setChunkProgress(progress);
        },
        (chunk, index) => {
          console.log(`Received chunk ${index}:`, chunk.metadata?.title);
          setStreamingChunkIndex(index);
          setChunks(prev => [...prev, chunk]);
        },
        async (allChunks) => {
          console.log(`Chunk generation complete: ${allChunks.length} chunks`);

          try {
            // Save chunks to database
            await ChunkStreamService.saveChunksToDatabase(currentFile.savedFileId, allChunks);

            // Update file status
            const updatedFile: FileWithChunks = {
              ...currentFile,
              hasChunks: true,
              chunkCount: allChunks.length,
              chunkStatus: 'completed'
            };

            setFiles(prev => prev.map((f, i) => i === currentFileIndex ? updatedFile : f));

            // Save to session
            await BootstrapSessionService.saveStep4FileData(sessionId, currentFile.slug, updatedFile);

            setIsGeneratingChunks(false);
          } catch (error) {
            console.error('Error saving chunks to database:', error);
            setChunkError('Failed to save chunks to database');
            setIsGeneratingChunks(false);
          }
        },
        (err) => {
          console.error('Error in chunk generation:', err);
          setChunkError(`Failed to generate chunks: ${err.message}`);
          setIsGeneratingChunks(false);

          // Update file status to failed
          const updatedFile: FileWithChunks = {
            ...currentFile,
            chunkStatus: 'failed'
          };
          setFiles(prev => prev.map((f, i) => i === currentFileIndex ? updatedFile : f));

          BootstrapSessionService.logStep4Error(sessionId, currentFile.slug, 'chunk_generation', err);
        }
      );
    } catch (err) {
      console.error('Error starting chunk generation:', err);
      setChunkError(`Failed to start chunk generation: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setIsGeneratingChunks(false);
    }
  };

  const handleEditContent = () => {
    setEditingFile(currentFile);
    setIsModalOpen(true);
  };

  const handleSaveEdit = (updatedFile: BootstrapKnowledgeFile) => {
    const fileWithMetadata: FileWithChunks = {
      ...updatedFile,
      savedFileId: currentFile.savedFileId,
      hasChunks: false, // Reset chunks when content is edited
      chunkCount: 0,
      chunkStatus: 'pending'
    };

    setFiles(prev => prev.map((f, i) => i === currentFileIndex ? fileWithMetadata : f));
    setChunks([]);
    setIsModalOpen(false);
    setEditingFile(null);

    // Save to session
    BootstrapSessionService.saveStep4FileData(sessionId, currentFile.slug, fileWithMetadata);
  };

  const handleRegenerateContent = async () => {
    await generateContent();
  };

  const handleRegenerateChunks = async () => {
    // Clear existing chunks
    setChunks([]);
    const updatedFile: FileWithChunks = {
      ...currentFile,
      hasChunks: false,
      chunkCount: 0,
      chunkStatus: 'pending'
    };
    setFiles(prev => prev.map((f, i) => i === currentFileIndex ? updatedFile : f));

    // Regenerate
    await generateChunks();
  };

  const handleNextFile = async () => {
    // Validate current file is complete
    if (!hasContent) {
      setError('Please generate content for this file before proceeding');
      return;
    }

    if (!hasChunks) {
      setError('Please wait for chunks to be generated before proceeding');
      return;
    }

    // Move to next file or complete step
    if (currentFileIndex < files.length - 1) {
      setCurrentFileIndex(prev => prev + 1);
      setError(null);
      setChunkError(null);
    } else {
      // All files completed - save and proceed to next step
      setIsSaving(true);
      try {
        await BootstrapSessionService.saveStep4Data(sessionId, files);
        onNext();
      } catch (err) {
        console.error('Error saving final data:', err);
        setError('Failed to save progress. Please try again.');
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handlePreviousFile = () => {
    if (currentFileIndex > 0) {
      setCurrentFileIndex(prev => prev - 1);
      setError(null);
      setChunkError(null);
    }
  };

  const handleSkipFile = () => {
    // Remove file from list (won't be created in database)
    const updatedFiles = files.filter((_, i) => i !== currentFileIndex);
    setFiles(updatedFiles);

    // Stay at same index (which now shows next file) or go back if this was last file
    if (currentFileIndex >= updatedFiles.length && currentFileIndex > 0) {
      setCurrentFileIndex(prev => prev - 1);
    }

    setError(null);
    setChunkError(null);
  };

  const canProceed = hasContent && hasChunks && !isGeneratingContent && !isGeneratingChunks;
  const completedFiles = files.filter(f => f.hasChunks === true).length;
  const wordCount = hasContent ? currentFile.currentContent.trim().split(/\s+/).length : 0;

  // Safety check: if no files or currentFile is undefined, show loading/error state
  if (!files || files.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6">
        <div className="text-center max-w-md">
          <div className="text-gray-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Knowledge Files</h3>
          <p className="text-sm text-gray-600 mb-6">
            Please go back to Step 3 to create knowledge file templates first.
          </p>
          <button
            onClick={onBack}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Step 3
          </button>
        </div>
      </div>
    );
  }

  if (!currentFile) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading file...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xl font-semibold text-gray-900">Knowledge File Content</h3>
          <div className="text-sm text-gray-600">
            File {currentFileIndex + 1} of {files.length}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="flex items-center space-x-3">
          <div className="flex-1 bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(completedFiles / files.length) * 100}%` }}
            />
          </div>
          <span className="text-sm font-medium text-gray-700">
            {completedFiles}/{files.length} completed
          </span>
        </div>

        {/* File List */}
        <div className="mt-3 flex items-center space-x-2 overflow-x-auto pb-2">
          {files.map((file, index) => (
            <button
              key={file.slug}
              onClick={() => setCurrentFileIndex(index)}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-sm whitespace-nowrap transition-colors ${index === currentFileIndex
                ? 'bg-blue-100 text-blue-900 border border-blue-300'
                : file.hasChunks
                  ? 'bg-green-50 text-green-900 border border-green-200 hover:bg-green-100'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                }`}
            >
              {file.hasChunks ? (
                <CheckCircle className="w-4 h-4 text-green-600" />
              ) : (
                <Circle className="w-4 h-4 text-gray-400" />
              )}
              <span>{file.title}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Current File Info */}
        <div className="mb-6">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h4 className="text-2xl font-bold text-gray-900">{currentFile.title}</h4>
              <p className="text-sm text-gray-600 mt-1">{currentFile.description}</p>
              <div className="flex items-center space-x-3 mt-2 text-xs text-gray-500">
                <span className="bg-gray-100 px-2 py-1 rounded">{currentFile.category}</span>
                {wordCount > 0 && <span>{wordCount} words</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Error Messages */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start">
              <svg className="w-5 h-5 text-red-500 mr-2 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <div>
                <h4 className="text-sm font-medium text-red-800">Content Generation Error</h4>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Content Generation Loading */}
        {isGeneratingContent && (
          <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
            <div className="flex items-center space-x-3">
              <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
              <div>
                <h4 className="text-sm font-medium text-blue-900">Generating Content...</h4>
                <p className="text-sm text-blue-700">AI is creating comprehensive content for this file</p>
              </div>
            </div>
          </div>
        )}

        {/* Content Display */}
        {hasContent && !isGeneratingContent && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-lg font-semibold text-gray-900">Content</h4>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleRegenerateContent}
                  className="flex items-center px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <RotateCcw className="w-4 h-4 mr-1" />
                  Regenerate
                </button>
                <button
                  onClick={handleEditContent}
                  className="flex items-center px-3 py-1.5 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-300 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  <Edit3 className="w-4 h-4 mr-1" />
                  Edit
                </button>
              </div>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <div className="prose prose-sm max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 prose-strong:text-gray-900">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {currentFile.currentContent}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        )}

        {/* Chunk Preview */}
        {hasContent && (
          <ChunkPreviewPanel
            chunks={chunks}
            isGenerating={isGeneratingChunks}
            generationProgress={chunkProgress}
            streamingChunkIndex={streamingChunkIndex}
            onRetryGeneration={handleRegenerateChunks}
            error={chunkError}
          />
        )}
      </div>

      {/* Footer Navigation */}
      <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            disabled={isSaving}
            className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </button>

          <div className="flex items-center space-x-3">
            {currentFileIndex > 0 && (
              <button
                onClick={handlePreviousFile}
                className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous File
              </button>
            )}

            {!hasChunks && hasContent && !isGeneratingChunks && (
              <button
                onClick={handleSkipFile}
                className="flex items-center px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <SkipForward className="w-4 h-4 mr-1" />
                Skip File
              </button>
            )}

            <button
              onClick={handleNextFile}
              disabled={!canProceed || isSaving}
              className="flex items-center px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : currentFileIndex < files.length - 1 ? (
                <>
                  Next File
                  <ChevronRight className="w-4 h-4 ml-1" />
                </>
              ) : (
                <>
                  Complete & Continue
                  <ChevronRight className="w-4 h-4 ml-1" />
                </>
              )}
            </button>
          </div>
        </div>

        {!canProceed && (
          <div className="mt-3 text-sm text-gray-600 text-center">
            {!hasContent && 'Waiting for content generation...'}
            {hasContent && !hasChunks && isGeneratingChunks && 'Generating chunks in background...'}
            {hasContent && !hasChunks && !isGeneratingChunks && 'Waiting for chunk generation to start...'}
          </div>
        )}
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
          onSave={handleSaveEdit}
          onRegenerate={handleRegenerateContent}
          sessionId={sessionId}
        />
      )}
    </div>
  );
};

