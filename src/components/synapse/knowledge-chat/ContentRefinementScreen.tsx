import { ArrowLeft, Check, Edit2, Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { supabase } from '../../../services/supabase';
import { SynapseKnowledgeChatService } from '../../../services/SynapseKnowledgeChatService';
import type { BootstrapKnowledgeFile } from '../../../types/bootstrap';
import type { UploadedRawFile } from '../../../types/synapse-knowledge-chat';

interface Props {
  sessionId: string;
  projectData: {
    name?: string;
    missionStatement?: string;
    goals?: string[];
  };
  templates: BootstrapKnowledgeFile[];
  uploadedFiles: UploadedRawFile[];
  currentIndex: number;
  onBack: () => void;
  onTemplateComplete: (index: number, fileId: string) => void;
  onAllComplete: () => void;
}

export const ContentRefinementScreen: React.FC<Props> = ({
  sessionId,
  projectData,
  templates,
  uploadedFiles,
  currentIndex,
  onBack,
  onTemplateComplete,
  onAllComplete
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState('');
  const [refinedContent, setRefinedContent] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentTemplate = templates[currentIndex];

  // Find the uploaded file that matches the current template by slug
  const currentRawFile = uploadedFiles.find(
    file => file.extractedTemplate?.slug === currentTemplate?.slug
  ) || uploadedFiles[currentIndex]; // Fallback to index if no match found

  useEffect(() => {
    if (currentTemplate && currentRawFile) {
      loadAndRefineContent();
    }
  }, [currentIndex, currentTemplate, currentRawFile]);

  const loadAndRefineContent = async () => {
    if (!currentRawFile || !currentTemplate) {
      console.warn('Missing raw file or template:', {
        hasRawFile: !!currentRawFile,
        hasTemplate: !!currentTemplate,
        currentIndex,
        templatesLength: templates.length,
        uploadedFilesLength: uploadedFiles.length
      });
      return;
    }

    setIsRefining(true);
    setError(null);

    try {
      let rawContent: string;

      // First, try to use the in-memory rawContent if available
      if (currentRawFile.rawContent && currentRawFile.rawContent.length > 0) {
        rawContent = currentRawFile.rawContent;
        console.log('Using in-memory raw content for file:', currentRawFile.filename);
      } else {
        // Fallback: Fetch raw content from database
        console.log('Fetching raw content from database for file ID:', currentRawFile.id);
        const { data: rawUpload, error: fetchError } = await supabase
          .from('bootstrap_raw_uploads')
          .select('raw_content, filename')
          .eq('id', currentRawFile.id)
          .single();

        if (fetchError) {
          console.error('Supabase fetch error:', fetchError);
          throw new Error(`Failed to load raw file content: ${fetchError.message}`);
        }

        if (!rawUpload || !rawUpload.raw_content) {
          console.error('No raw content found in database:', rawUpload);
          throw new Error(`No raw content found for file ID: ${currentRawFile.id}`);
        }

        rawContent = rawUpload.raw_content;
        console.log('Fetched raw content from database, length:', rawContent.length);
      }

      // Validate raw content is not empty
      if (!rawContent || rawContent.trim().length === 0) {
        throw new Error('Raw content is empty or contains only whitespace');
      }

      console.log('Refining content for template:', currentTemplate.title, 'Content length:', rawContent.length);

      // Refine the content
      const refined = await SynapseKnowledgeChatService.refineUserKnowledgeContent(
        rawContent,
        currentTemplate,
        projectData
      );

      if (!refined || refined.trim().length === 0) {
        throw new Error('Refinement returned empty content');
      }

      console.log('Refinement successful, length:', refined.length);
      setRefinedContent(refined);
      setEditedContent(refined);
    } catch (err) {
      console.error('Error refining content:', err);
      setError(err instanceof Error ? err.message : 'Failed to refine content');

      // Show detailed error info in console for debugging
      console.error('Debug info:', {
        currentIndex,
        templateTitle: currentTemplate?.title,
        templateSlug: currentTemplate?.slug,
        rawFileId: currentRawFile?.id,
        rawFileName: currentRawFile?.filename,
        hasInMemoryContent: !!currentRawFile?.rawContent,
        inMemoryContentLength: currentRawFile?.rawContent?.length || 0
      });
    } finally {
      setIsRefining(false);
    }
  };

  const handleAccept = async () => {
    if (!currentTemplate) return;

    setIsSaving(true);
    setError(null);

    try {
      const contentToSave = isEditing ? editedContent : refinedContent;

      // Save to bootstrap session (project doesn't exist yet)
      await SynapseKnowledgeChatService.saveToBootstrapSession(
        sessionId,
        currentTemplate,
        contentToSave
      );

      // Pass a dummy ID since we're not creating files yet
      onTemplateComplete(currentIndex, 'saved-to-session');

      // Check if we're done with all templates
      if (currentIndex === templates.length - 1) {
        onAllComplete();
      }
    } catch (err) {
      console.error('Error saving content:', err);
      setError(err instanceof Error ? err.message : 'Failed to save content');
    } finally {
      setIsSaving(false);
    }
  };

  const isLastTemplate = currentIndex === templates.length - 1;
  const progress = ((currentIndex + 1) / templates.length) * 100;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={onBack}
            className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Conversation
          </button>
          <div className="text-sm text-gray-600">
            Refining {currentIndex + 1} of {templates.length}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Template Info */}
        <div className="mt-3">
          <h2 className="text-lg font-semibold text-gray-900">{currentTemplate?.title}</h2>
          <p className="text-sm text-gray-600 mt-1">{currentTemplate?.description}</p>
          <span className="inline-block mt-2 text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
            {currentTemplate?.category}
          </span>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="mx-6 mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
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

      {/* Content Area */}
      <div className="flex-1 overflow-hidden flex">
        {/* Editor/Viewer */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {isRefining ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
                <p className="text-gray-600">Refining content with AI...</p>
              </div>
            </div>
          ) : (
            <>
              {/* Toolbar */}
              <div className="px-6 py-3 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {!isEditing ? (
                    <>
                      <span className="text-sm text-gray-600">Preview Mode</span>
                      <button
                        onClick={() => setIsEditing(true)}
                        className="flex items-center text-sm text-blue-600 hover:text-blue-800 transition-colors"
                      >
                        <Edit2 className="w-4 h-4 mr-1" />
                        Edit
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="text-sm text-gray-600">Edit Mode</span>
                      <button
                        onClick={() => {
                          setIsEditing(false);
                          setEditedContent(refinedContent);
                        }}
                        className="text-sm text-gray-600 hover:text-gray-800 transition-colors"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {isEditing ? (
                  <textarea
                    value={editedContent}
                    onChange={(e) => setEditedContent(e.target.value)}
                    className="w-full h-full font-mono text-sm border border-gray-300 rounded-lg p-4 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                    placeholder="Edit the refined content here..."
                  />
                ) : (
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {refinedContent || 'No content to display'}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="px-6 py-4 border-t border-gray-200 bg-white flex items-center justify-between">
        <div className="text-sm text-gray-600">
          {currentTemplate && (
            <span>File: {currentRawFile?.filename || 'Unknown'}</span>
          )}
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            Back
          </button>
          <button
            onClick={handleAccept}
            disabled={isRefining || isSaving || !refinedContent}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Saving...
              </>
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" />
                {isLastTemplate ? 'Complete' : 'Accept & Next'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};


