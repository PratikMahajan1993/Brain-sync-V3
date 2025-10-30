import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { GeminiBootstrapClient } from '../../../services/GeminiBootstrapClient';
import type { BootstrapKnowledgeFile, ChatMessage } from '../../../types/bootstrap';

interface KnowledgeFileEditorProps {
  file: BootstrapKnowledgeFile;
  projectData: {
    name: string;
    missionStatement: string;
  };
  sessionId: string;
  onFileUpdate: (updatedFile: BootstrapKnowledgeFile) => void;
}

export const KnowledgeFileEditor: React.FC<KnowledgeFileEditorProps> = ({
  file,
  projectData,
  sessionId,
  onFileUpdate
}) => {
  const [content, setContent] = useState(file.currentContent);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(file.chatHistory);
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [chatMessage, setChatMessage] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [showRawEdit, setShowRawEdit] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extract sections from content for targeting
  const sections = content.split(/\n(?=#{1,6}\s)/).filter(section => section.trim());
  const sectionHeadings = sections.map(section => {
    const match = section.match(/^(#{1,6})\s+(.+)$/m);
    return match ? match[2].trim() : 'Untitled Section';
  });

  useEffect(() => {
    setContent(file.currentContent);
    setChatHistory(file.chatHistory);
  }, [file]);

  const handleRefine = async () => {
    if (!chatMessage.trim()) return;

    setIsRefining(true);
    setError(null);

    try {
      const userMessage = chatMessage.trim();
      const newChatMessage: ChatMessage = {
        role: 'user',
        message: userMessage,
        timestamp: new Date().toISOString(),
        section: selectedSection || undefined
      };

      // Add user message to chat history
      const updatedChatHistory = [...chatHistory, newChatMessage];
      setChatHistory(updatedChatHistory);
      setChatMessage('');

      // Call Gemini for refinement
      const refinedContent = await GeminiBootstrapClient.refineKnowledgeFileContent(
        { ...file, currentContent: content },
        userMessage,
        selectedSection,
        projectData,
        sessionId
      );

      // Add AI response to chat history
      const aiMessage: ChatMessage = {
        role: 'ai',
        message: refinedContent,
        timestamp: new Date().toISOString(),
        section: selectedSection || undefined
      };

      const finalChatHistory = [...updatedChatHistory, aiMessage];
      setChatHistory(finalChatHistory);

      // Update file
      const updatedFile: BootstrapKnowledgeFile = {
        ...file,
        currentContent: refinedContent,
        chatHistory: finalChatHistory
      };

      onFileUpdate(updatedFile);
      setContent(refinedContent);
    } catch (err) {
      console.error('Error refining content:', err);
      setError('Failed to refine content. Please try again.');
    } finally {
      setIsRefining(false);
    }
  };

  const handleRegenerate = async () => {
    if (!confirm('Are you sure you want to regenerate the entire file? This will replace all current content.')) {
      return;
    }

    setIsRegenerating(true);
    setError(null);

    try {
      const regeneratedFile = await GeminiBootstrapClient.regenerateKnowledgeFile(
        { ...file, currentContent: content },
        {
          name: projectData.name,
          description: '', // We don't have this in projectData
          missionStatement: projectData.missionStatement,
          goals: [] // We don't have this in projectData
        },
        sessionId
      );

      onFileUpdate(regeneratedFile);
      setContent(regeneratedFile.currentContent);
      setChatHistory(regeneratedFile.chatHistory);
    } catch (err) {
      console.error('Error regenerating file:', err);
      setError('Failed to regenerate file. Please try again.');
    } finally {
      setIsRegenerating(false);
    }
  };

  const applyRefinement = (refinedContent: string) => {
    setContent(refinedContent);
    const updatedFile: BootstrapKnowledgeFile = {
      ...file,
      currentContent: refinedContent
    };
    onFileUpdate(updatedFile);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{file.title}</h3>
          <p className="text-sm text-gray-600">{file.category} • {file.description}</p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowRawEdit(!showRawEdit)}
            className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 transition-colors"
          >
            {showRawEdit ? 'Preview' : 'Edit Raw'}
          </button>
          <button
            onClick={handleRegenerate}
            disabled={isRegenerating}
            className="px-3 py-1 text-sm bg-orange-600 text-white rounded hover:bg-orange-700 disabled:opacity-50 transition-colors"
          >
            {isRegenerating ? 'Regenerating...' : 'Regenerate'}
          </button>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* Content Area */}
        <div className="flex-1 p-4">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Target Section (for refinements)
            </label>
            <select
              value={selectedSection || ''}
              onChange={(e) => setSelectedSection(e.target.value || null)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Entire File</option>
              {sectionHeadings.map((heading, index) => (
                <option key={index} value={heading}>{heading}</option>
              ))}
            </select>
          </div>

          {showRawEdit ? (
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full h-96 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
              placeholder="Enter markdown content..."
            />
          ) : (
            <div className="border border-gray-300 rounded-lg p-4 h-96 overflow-y-auto bg-white">
              <div className="prose prose-sm max-w-none">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                >
                  {content}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </div>

        {/* Chat Interface */}
        <div className="w-96 border-l border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <h4 className="text-sm font-medium text-gray-700">Refine Content</h4>
            <p className="text-xs text-gray-500 mt-1">
              Ask AI to modify specific sections or the entire file
            </p>
          </div>

          {/* Chat History */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {chatHistory.map((message, index) => (
              <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-3 rounded-lg ${message.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-900'
                  }`}>
                  <div className="text-sm">{message.message}</div>
                  {message.section && (
                    <div className="text-xs opacity-75 mt-1">
                      Section: {message.section}
                    </div>
                  )}
                  {message.role === 'ai' && (
                    <button
                      onClick={() => applyRefinement(message.message)}
                      className="mt-2 px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                    >
                      Apply to {message.section || 'File'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Chat Input */}
          <div className="p-4 border-t border-gray-200">
            {error && (
              <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                {error}
              </div>
            )}
            <textarea
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              placeholder="Ask AI to refine the content..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              disabled={isRefining}
            />
            <button
              onClick={handleRefine}
              disabled={isRefining || !chatMessage.trim()}
              className="w-full mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isRefining ? 'Refining...' : 'Send'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
