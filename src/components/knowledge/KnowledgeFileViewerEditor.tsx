import { AlertTriangle, Bold, Code, Edit3, Heading1, Heading2, Heading3, Italic, List, Save, Send, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { GeminiClient } from '../../services/GeminiClient';
import type { KnowledgeFile } from '../../services/KnowledgeProcessingService';
import { KnowledgeProcessingService } from '../../services/KnowledgeProcessingService';

interface KnowledgeFileViewerEditorProps {
  file: KnowledgeFile;
  isOpen: boolean;
  onClose: () => void;
  onFileUpdated?: () => void;
  isOwner: boolean;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export const KnowledgeFileViewerEditor: React.FC<KnowledgeFileViewerEditorProps> = ({
  file,
  isOpen,
  onClose,
  onFileUpdated,
  isOwner
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [content, setContent] = useState(file.content || '');
  const [originalContent, setOriginalContent] = useState(file.content || '');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);

  const editorRef = useRef<HTMLTextAreaElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Update content when file changes
  useEffect(() => {
    const contentValue = file.content || '';
    setContent(contentValue);
    setOriginalContent(contentValue);
  }, [file]);

  // Update word and character counts
  useEffect(() => {
    const words = content.trim().split(/\s+/).filter(word => word.length > 0).length;
    const chars = content.length;
    setWordCount(words);
    setCharCount(chars);
  }, [content]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const insertMarkdown = (before: string, after: string = '') => {
    const textarea = editorRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);

    const newText = content.substring(0, start) + before + selectedText + after + content.substring(end);
    setContent(newText);

    // Restore cursor position
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, end + before.length);
    }, 0);
  };

  const handleEdit = () => {
    setIsEditing(true);
    setOriginalContent(content);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setContent(originalContent);
    setError(null);
  };

  const handleSave = async () => {
    if (!isOwner) return;

    setIsSaving(true);
    setError(null);

    try {
      // Update the knowledge file content
      await KnowledgeProcessingService.updateKnowledgeFileContent(file.id, content);

      // Trigger file change management
      await KnowledgeProcessingService.handleFileChange(file.id, {
        changeType: 'content_update',
        changeSummary: 'Content updated via viewer/editor',
        newContent: content
      });

      setIsEditing(false);
      onFileUpdated?.();
    } catch (err) {
      console.error('Error saving file:', err);
      setError('Failed to save file. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChatMessage = async () => {
    if (!newMessage.trim() || isGenerating) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: newMessage.trim(),
      timestamp: new Date()
    };

    setChatMessages(prev => [...prev, userMessage]);
    setNewMessage('');
    setIsGenerating(true);
    setError(null);

    try {
      const response = await GeminiClient.generateContent(
        `You are an expert content editor helping to improve a knowledge file. The current content is:

${content}

User request: ${userMessage.content}

Please provide specific suggestions for improving the content. Focus on:
1. Clarity and structure
2. Completeness of information
3. Professional tone
4. Actionable insights

Provide your response in a conversational, helpful tone.`,
        2000
      );

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date()
      };

      setChatMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      console.error('Error generating chat response:', err);
      setError('Failed to get AI suggestions. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const getValidationStatus = () => {
    if (wordCount < 100) return { status: 'warning', message: 'Content is quite short. Consider adding more detail.' };
    if (wordCount < 200) return { status: 'info', message: 'Content is getting good. A bit more detail would be helpful.' };
    return { status: 'success', message: 'Content looks comprehensive!' };
  };

  const validation = getValidationStatus();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-7xl h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{file.title}</h2>
            <p className="text-sm text-gray-600">
              {file.file_type} • {wordCount} words • {charCount} characters
              {file.chunk_count && ` • ${file.chunk_count} chunks`}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            {isOwner && !isEditing && (
              <button
                onClick={handleEdit}
                className="flex items-center px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Edit3 className="w-4 h-4 mr-2" />
                Edit
              </button>
            )}
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left: Editor/Viewer */}
          <div className="w-1/2 border-r flex flex-col">
            {isEditing ? (
              <>
                {/* Toolbar */}
                <div className="flex items-center space-x-2 p-4 border-b bg-gray-50">
                  <button
                    onClick={() => insertMarkdown('**', '**')}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
                    title="Bold"
                  >
                    <Bold className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => insertMarkdown('*', '*')}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
                    title="Italic"
                  >
                    <Italic className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => insertMarkdown('# ')}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
                    title="Heading 1"
                  >
                    <Heading1 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => insertMarkdown('## ')}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
                    title="Heading 2"
                  >
                    <Heading2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => insertMarkdown('### ')}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
                    title="Heading 3"
                  >
                    <Heading3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => insertMarkdown('- ')}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
                    title="List"
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => insertMarkdown('`', '`')}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
                    title="Code"
                  >
                    <Code className="w-4 h-4" />
                  </button>
                </div>

                {/* Editor */}
                <div className="flex-1 p-4">
                  <textarea
                    ref={editorRef}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full h-full resize-none border-none outline-none font-mono text-sm leading-relaxed"
                    placeholder="Start writing your content here..."
                  />
                </div>

                {/* Stats */}
                <div className="p-4 border-t bg-gray-50">
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <div className="flex items-center space-x-4">
                      <span>{wordCount} words</span>
                      <span>{charCount} characters</span>
                    </div>
                    <div className={`flex items-center space-x-1 ${validation.status === 'warning' ? 'text-yellow-600' :
                      validation.status === 'info' ? 'text-blue-600' :
                        'text-green-600'
                      }`}>
                      {validation.status === 'warning' && <AlertTriangle className="w-4 h-4" />}
                      <span>{validation.message}</span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* Viewer */
              <div className="flex-1 p-6 overflow-auto">
                <div className="prose max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 prose-strong:text-gray-900 prose-ul:text-gray-700 prose-ol:text-gray-700 prose-li:text-gray-700 prose-code:text-gray-800 prose-code:bg-gray-100 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-pre:bg-gray-100 prose-pre:text-gray-800">
                  {content ? (
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        h1: ({ children }) => <h1 className="text-2xl font-bold text-gray-900 mb-4 mt-6 first:mt-0">{children}</h1>,
                        h2: ({ children }) => <h2 className="text-xl font-semibold text-gray-900 mb-3 mt-5">{children}</h2>,
                        h3: ({ children }) => <h3 className="text-lg font-semibold text-gray-900 mb-2 mt-4">{children}</h3>,
                        p: ({ children }) => <p className="text-gray-700 mb-3 leading-relaxed">{children}</p>,
                        ul: ({ children }) => <ul className="list-disc list-inside mb-3 text-gray-700 space-y-1">{children}</ul>,
                        ol: ({ children }) => <ol className="list-decimal list-inside mb-3 text-gray-700 space-y-1">{children}</ol>,
                        li: ({ children }) => <li className="text-gray-700">{children}</li>,
                        strong: ({ children }) => <strong className="font-semibold text-gray-900">{children}</strong>,
                        em: ({ children }) => <em className="italic text-gray-800">{children}</em>,
                        code: ({ children }) => <code className="bg-gray-100 text-gray-800 px-1 py-0.5 rounded text-sm font-mono">{children}</code>,
                        pre: ({ children }) => <pre className="bg-gray-100 text-gray-800 p-3 rounded overflow-x-auto text-sm font-mono">{children}</pre>,
                        blockquote: ({ children }) => <blockquote className="border-l-4 border-gray-300 pl-4 italic text-gray-600 my-3">{children}</blockquote>,
                      }}
                    >
                      {String(content || '')}
                    </ReactMarkdown>
                  ) : (
                    <div className="text-gray-500 italic">No content available</div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right: AI Chat */}
          <div className="w-1/2 flex flex-col">
            <div className="h-64 border-b flex flex-col">
              <div className="p-4 border-b bg-gray-50">
                <h3 className="text-sm font-semibold text-gray-900">AI Content Assistant</h3>
                <p className="text-xs text-gray-600">Ask AI to help improve your content</p>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {chatMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] p-3 rounded-lg text-sm ${message.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                        }`}
                    >
                      <p className="whitespace-pre-wrap">{message.content}</p>
                      <p className={`text-xs mt-1 ${message.role === 'user' ? 'text-blue-100' : 'text-gray-500'
                        }`}>
                        {message.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}

                {isGenerating && (
                  <div className="flex justify-start">
                    <div className="bg-gray-100 p-3 rounded-lg text-sm">
                      <div className="flex items-center space-x-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                        <span>AI is thinking...</span>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>

              {/* Chat Input */}
              <div className="p-4 border-t">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleChatMessage()}
                    placeholder="Ask AI to improve content..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    disabled={isGenerating}
                  />
                  <button
                    onClick={handleChatMessage}
                    disabled={!newMessage.trim() || isGenerating}
                    className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* File Metadata */}
            <div className="flex-1 p-4 overflow-y-auto">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">File Information</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Type:</span>
                  <span className="ml-2 text-gray-600">{file.file_type || 'Unknown'}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Size:</span>
                  <span className="ml-2 text-gray-600">{file.file_size ? `${Math.round(file.file_size / 1024)} KB` : 'Unknown'}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Status:</span>
                  <span className={`ml-2 px-2 py-1 rounded-full text-xs ${file.processing_status === 'completed' ? 'bg-green-100 text-green-800' :
                      file.processing_status === 'processing' ? 'bg-blue-100 text-blue-800' :
                        file.processing_status === 'failed' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                    }`}>
                    {file.processing_status || 'Unknown'}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Chunks:</span>
                  <span className="ml-2 text-gray-600">{file.chunk_count || 0}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Created:</span>
                  <span className="ml-2 text-gray-600">
                    {file.created_at ? new Date(file.created_at).toLocaleDateString() : 'Unknown'}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Updated:</span>
                  <span className="ml-2 text-gray-600">
                    {file.updated_at ? new Date(file.updated_at).toLocaleDateString() : 'Unknown'}
                  </span>
                </div>
                {file.tags && file.tags.length > 0 && (
                  <div>
                    <span className="font-medium text-gray-700">Tags:</span>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {file.tags.map((tag, index) => (
                        <span key={index} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {file.summary && (
                  <div>
                    <span className="font-medium text-gray-700">Summary:</span>
                    <p className="mt-1 text-gray-600 text-xs">{file.summary}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 bg-red-50 border-t border-red-200">
            <div className="flex items-center">
              <AlertTriangle className="h-5 w-5 text-red-500 mr-2" />
              <span className="text-sm text-red-700">{error}</span>
            </div>
          </div>
        )}

        {/* Footer */}
        {isEditing && (
          <div className="flex items-center justify-between p-6 border-t bg-gray-50">
            <button
              onClick={handleCancel}
              className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <div className="flex space-x-3">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
