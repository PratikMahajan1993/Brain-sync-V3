import React, { useEffect, useRef, useState } from 'react';
import { StreamingAIService } from '../../services/StreamingAIService';
import type { ChunkData } from '../../types/qna-bootstrap';
import { StreamingMarkdownRenderer } from '../common/StreamingMarkdownRenderer';

interface ChunkRefinementChatStreamProps {
  chunk: ChunkData;
  onApply: (refinedContent: string) => void;
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
}

export const ChunkRefinementChatStream: React.FC<ChunkRefinementChatStreamProps> = ({
  chunk,
  onApply,
  onClose
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [refinedContent, setRefinedContent] = useState(chunk.content);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initialize with system message
    const systemMessage: ChatMessage = {
      id: 'system',
      role: 'assistant',
      content: `I'm here to help you refine this knowledge chunk. I can help you:

- Improve clarity and readability
- Fix grammar and structure
- Enhance technical accuracy
- Adjust tone and style
- Add missing context or details
- Reorganize content for better flow

What would you like me to help you improve about this chunk?`,
      timestamp: new Date()
    };
    setMessages([systemMessage]);
  }, [chunk]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isStreaming) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsStreaming(true);

    // Create streaming message
    const streamingMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isStreaming: true
    };

    setMessages(prev => [...prev, streamingMessage]);

    try {
      const prompt = `You are an expert content editor helping to refine a knowledge chunk.

Original chunk content:
"""
${chunk.content}
"""

User request: ${inputMessage}

Please provide specific suggestions and improvements for this chunk. Be detailed and actionable. If the user asks for a complete rewrite, provide the improved version.

Focus on:
- Clarity and readability
- Technical accuracy
- Logical flow and structure
- Completeness of information
- Appropriate level of detail

Provide your response in a helpful, constructive tone.`;

      await StreamingAIService.streamQnAContent(
        prompt,
        (chunk) => {
          setMessages(prev => prev.map(msg =>
            msg.id === streamingMessage.id
              ? { ...msg, content: msg.content + chunk }
              : msg
          ));
        },
        (fullContent) => {
          setMessages(prev => prev.map(msg =>
            msg.id === streamingMessage.id
              ? { ...msg, content: fullContent, isStreaming: false }
              : msg
          ));
          setIsStreaming(false);
        },
        (error) => {
          console.error('Error in chunk refinement:', error);
          setMessages(prev => prev.map(msg =>
            msg.id === streamingMessage.id
              ? { ...msg, content: 'Sorry, I encountered an error. Please try again.', isStreaming: false }
              : msg
          ));
          setIsStreaming(false);
        }
      );
    } catch (error) {
      console.error('Error sending message:', error);
      setIsStreaming(false);
    }
  };

  const handleApplyRefinement = () => {
    onApply(refinedContent);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleQuickRefinement = async (type: string) => {
    const quickPrompts = {
      'clarity': 'Please improve the clarity and readability of this chunk. Make it easier to understand.',
      'structure': 'Please improve the structure and organization of this chunk. Make it flow better.',
      'detail': 'Please add more detail and context to this chunk. Make it more comprehensive.',
      'concise': 'Please make this chunk more concise while keeping all important information.',
      'technical': 'Please improve the technical accuracy and precision of this chunk.'
    };

    const prompt = quickPrompts[type as keyof typeof quickPrompts];
    if (prompt) {
      setInputMessage(prompt);
      await handleSendMessage();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full mx-4 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">
              AI Chunk Refinement
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Chat Panel */}
          <div className="flex-1 flex flex-col border-r border-gray-200">
            {/* Quick Actions */}
            <div className="p-4 border-b border-gray-200">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Quick Refinements</h3>
              <div className="flex flex-wrap gap-2">
                {['clarity', 'structure', 'detail', 'concise', 'technical'].map((type) => (
                  <button
                    key={type}
                    onClick={() => handleQuickRefinement(type)}
                    disabled={isStreaming}
                    className="px-3 py-1 bg-blue-100 text-blue-700 text-sm rounded-md hover:bg-blue-200 disabled:opacity-50 disabled:cursor-not-allowed capitalize"
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${message.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                      }`}
                  >
                    <div className="prose prose-sm max-w-none">
                      <StreamingMarkdownRenderer
                        content={message.content}
                        isStreaming={message.isStreaming || false}
                      />
                    </div>
                    {message.isStreaming && (
                      <div className="flex items-center mt-2">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce mr-1" />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce mr-1" style={{ animationDelay: '0.1s' }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask me to help refine this chunk..."
                  disabled={isStreaming}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim() || isStreaming}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isStreaming ? 'Sending...' : 'Send'}
                </button>
              </div>
            </div>
          </div>

          {/* Preview Panel */}
          <div className="flex-1 flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <h3 className="text-sm font-medium text-gray-700">Refined Content Preview</h3>
            </div>

            <div className="flex-1 p-4 overflow-y-auto">
              <div className="prose prose-sm max-w-none">
                <StreamingMarkdownRenderer
                  content={refinedContent}
                  isStreaming={false}
                />
              </div>
            </div>

            <div className="p-4 border-t border-gray-200">
              <div className="flex space-x-3">
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApplyRefinement}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Apply Refinement
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
