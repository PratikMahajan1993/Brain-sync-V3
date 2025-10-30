/**
 * QueryBotModal - AI-powered query generation assistant
 * Helps users create custom RAG test queries based on their testing goals
 */

import { Bot, Check, ChevronDown, ChevronUp, Copy, Sparkles, X, Zap } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useProject } from '../../contexts/ProjectContext';
import { QueryBotService } from '../../services/QueryBotService';
import { RAGQueryLibraryService } from '../../services/RAGQueryLibraryService';
import type { BotMessage, QueryGenerationResult } from '../../types/query-bot';
import { QUERY_TEMPLATES, REFINEMENT_OPTIONS } from '../../types/query-bot';

interface QueryBotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUseQuery: (query: string, category: string, subcategory: string) => void;
}

export const QueryBotModal: React.FC<QueryBotModalProps> = ({
  isOpen,
  onClose,
  onUseQuery
}) => {
  const { currentProject } = useProject();
  const [goal, setGoal] = useState('');
  const [messages, setMessages] = useState<BotMessage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedQuery, setGeneratedQuery] = useState('');
  const [generationResult, setGenerationResult] = useState<QueryGenerationResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [showRefinement, setShowRefinement] = useState(false);
  const [annK, setAnnK] = useState(100);
  const [contextChunks, setContextChunks] = useState(15);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (copied) {
      const timer = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [copied]);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (!goal.trim() || !currentProject) return;

    setIsGenerating(true);
    setGeneratedQuery('');
    setGenerationResult(null);
    setShowRefinement(false);

    // Add user message
    const userMessage: BotMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: goal,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);

    // Add assistant message (streaming)
    const assistantMessage: BotMessage = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isStreaming: true
    };
    setMessages(prev => [...prev, assistantMessage]);

    let streamedContent = '';

    await QueryBotService.generateQueryWithStreaming(
      {
        goal,
        projectId: currentProject.id,
        annK,
        contextChunks
      },
      (chunk) => {
        streamedContent += chunk;
        setMessages(prev => {
          const newMessages = [...prev];
          const lastMessage = newMessages[newMessages.length - 1];
          if (lastMessage.role === 'assistant') {
            lastMessage.content = streamedContent;
          }
          return newMessages;
        });
      },
      (result) => {
        setMessages(prev => {
          const newMessages = [...prev];
          const lastMessage = newMessages[newMessages.length - 1];
          if (lastMessage.role === 'assistant') {
            lastMessage.isStreaming = false;
          }
          return newMessages;
        });
        setGeneratedQuery(result.query);
        setGenerationResult(result);
        setShowRefinement(true);
        setIsGenerating(false);
      },
      (error) => {
        console.error('Query generation error:', error);
        setMessages(prev => {
          const newMessages = [...prev];
          const lastMessage = newMessages[newMessages.length - 1];
          if (lastMessage.role === 'assistant') {
            lastMessage.content = `Error: ${error.message}`;
            lastMessage.isStreaming = false;
          }
          return newMessages;
        });
        setIsGenerating(false);
      }
    );
  };

  const handleRefine = async (refinementId: string) => {
    if (!generatedQuery || !generationResult) return;

    const refinementOption = REFINEMENT_OPTIONS.find(r => r.id === refinementId);
    if (!refinementOption) return;

    setIsGenerating(true);
    setShowRefinement(false);

    // Add refinement request as user message
    const userMessage: BotMessage = {
      id: `user-refine-${Date.now()}`,
      role: 'user',
      content: refinementOption.label,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);

    // Add assistant message (streaming)
    const assistantMessage: BotMessage = {
      id: `assistant-refine-${Date.now()}`,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isStreaming: true
    };
    setMessages(prev => [...prev, assistantMessage]);

    let streamedContent = '';

    await QueryBotService.refineQueryWithStreaming(
      generatedQuery,
      refinementOption.instruction,
      generationResult.context,
      (chunk) => {
        streamedContent += chunk;
        setMessages(prev => {
          const newMessages = [...prev];
          const lastMessage = newMessages[newMessages.length - 1];
          if (lastMessage.role === 'assistant') {
            lastMessage.content = streamedContent;
          }
          return newMessages;
        });
      },
      (refinedQuery) => {
        setMessages(prev => {
          const newMessages = [...prev];
          const lastMessage = newMessages[newMessages.length - 1];
          if (lastMessage.role === 'assistant') {
            lastMessage.isStreaming = false;
          }
          return newMessages;
        });
        setGeneratedQuery(refinedQuery.trim());
        setShowRefinement(true);
        setIsGenerating(false);
      },
      (error) => {
        console.error('Query refinement error:', error);
        setMessages(prev => {
          const newMessages = [...prev];
          const lastMessage = newMessages[newMessages.length - 1];
          if (lastMessage.role === 'assistant') {
            lastMessage.content = `Error: ${error.message}`;
            lastMessage.isStreaming = false;
          }
          return newMessages;
        });
        setIsGenerating(false);
      }
    );
  };

  const handleCopy = () => {
    if (generatedQuery) {
      navigator.clipboard.writeText(generatedQuery);
      setCopied(true);
    }
  };

  const handleUseQuery = async () => {
    if (!generatedQuery || !currentProject) {
      console.error('Missing generatedQuery or currentProject:', { generatedQuery, currentProject });
      return;
    }

    console.log('Attempting to save query:', {
      projectId: currentProject.id,
      query: generatedQuery,
      category: 'Custom Generated',
      subcategory: goal.substring(0, 50)
    });

    try {
      // Save to query library in 'Custom Generated' category
      const savedQuery = await RAGQueryLibraryService.addQuery(
        currentProject.id,
        generatedQuery,
        'Custom Generated',
        goal.substring(0, 50) // Use first 50 chars of goal as subcategory
      );

      console.log('Query saved successfully:', savedQuery);

      // Use the query in testing screen
      onUseQuery(generatedQuery, 'Custom Generated', goal.substring(0, 50));
      onClose();
    } catch (error) {
      console.error('Error saving query to library:', error);
      // Still use the query even if saving fails
      onUseQuery(generatedQuery, 'Custom Generated', goal.substring(0, 50));
      onClose();
    }
  };

  const handleTemplateSelect = (template: typeof QUERY_TEMPLATES[0]) => {
    setGoal(template.goalTemplate);
    setShowTemplates(false);
  };

  const handleReset = () => {
    setMessages([]);
    setGoal('');
    setGeneratedQuery('');
    setGenerationResult(null);
    setShowRefinement(false);
    setShowContext(false);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-4xl h-[700px] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-blue-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-600 rounded-lg">
              <Bot size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800">Query Bot</h2>
              <p className="text-sm text-gray-600">AI-powered test query generator</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Panel - Configuration */}
          <div className="w-80 border-r border-gray-200 p-4 overflow-y-auto bg-gray-50">
            <h3 className="font-semibold text-gray-800 mb-3">Configuration</h3>

            {/* ANN-K Parameter */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ANN Candidates (ann_k)
              </label>
              <input
                type="number"
                value={annK}
                onChange={(e) => setAnnK(Number(e.target.value))}
                min={10}
                max={200}
                step={10}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                Higher values may improve keyword matching
              </p>
            </div>

            {/* Context Chunks */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Context Chunks
              </label>
              <input
                type="number"
                value={contextChunks}
                onChange={(e) => setContextChunks(Number(e.target.value))}
                min={5}
                max={30}
                step={5}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                Number of chunks to use for context
              </p>
            </div>

            {/* Templates */}
            <div className="mb-4">
              <button
                onClick={() => setShowTemplates(!showTemplates)}
                className="w-full flex items-center justify-between px-3 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <span className="text-sm font-medium text-gray-700">Templates</span>
                {showTemplates ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {showTemplates && (
                <div className="mt-2 space-y-2">
                  {QUERY_TEMPLATES.map(template => (
                    <button
                      key={template.id}
                      onClick={() => handleTemplateSelect(template)}
                      className="w-full text-left px-3 py-2 bg-white border border-gray-200 rounded-lg hover:bg-purple-50 hover:border-purple-300 transition-colors"
                    >
                      <div className="font-medium text-sm text-gray-800">{template.name}</div>
                      <div className="text-xs text-gray-600 mt-0.5">{template.description}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Context Preview */}
            {generationResult && (
              <div className="mb-4">
                <button
                  onClick={() => setShowContext(!showContext)}
                  className="w-full flex items-center justify-between px-3 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <span className="text-sm font-medium text-gray-700">
                    Context ({generationResult.chunks.length} chunks)
                  </span>
                  {showContext ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {showContext && (
                  <div className="mt-2 bg-white border border-gray-200 rounded-lg p-3 max-h-64 overflow-y-auto">
                    <div className="space-y-2">
                      <div className="text-xs text-gray-600 mb-2">
                        <div>Avg Semantic: {generationResult.metadata.avgSemanticScore.toFixed(3)}</div>
                        <div>Avg Keyword: {generationResult.metadata.avgKeywordScore.toFixed(3)}</div>
                        <div>Generation Time: {generationResult.metadata.generationTime.toFixed(0)}ms</div>
                      </div>
                      {generationResult.chunks.map((chunk, idx) => (
                        <div key={idx} className="text-xs border-b border-gray-100 pb-2 last:border-0">
                          <div className="font-medium text-gray-800">{chunk.title}</div>
                          <div className="text-gray-600 mt-0.5">
                            Score: {chunk.combined_score?.toFixed(3) || 'N/A'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Reset Button */}
            {messages.length > 0 && (
              <button
                onClick={handleReset}
                className="w-full px-3 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm"
              >
                Reset Conversation
              </button>
            )}
          </div>

          {/* Right Panel - Chat Interface */}
          <div className="flex-1 flex flex-col">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-gray-500">
                  <Sparkles size={48} className="mb-4 text-purple-400" />
                  <p className="text-center text-lg font-medium">
                    Describe your testing goal
                  </p>
                  <p className="text-center text-sm mt-2">
                    I'll generate a custom query using your knowledge base
                  </p>
                </div>
              )}

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg px-4 py-3 ${message.role === 'user'
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-800'
                      }`}
                  >
                    <div className="whitespace-pre-wrap break-words">
                      {message.content}
                      {message.isStreaming && (
                        <span className="inline-block w-2 h-4 bg-current ml-1 animate-pulse" />
                      )}
                    </div>
                    <div className={`text-xs mt-1 ${message.role === 'user' ? 'text-purple-200' : 'text-gray-500'}`}>
                      {message.timestamp.toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Refinement Options */}
            {showRefinement && !isGenerating && (
              <div className="px-6 py-3 bg-blue-50 border-t border-blue-200">
                <div className="text-sm font-medium text-gray-700 mb-2">Refine Query:</div>
                <div className="flex flex-wrap gap-2">
                  {REFINEMENT_OPTIONS.map(option => (
                    <button
                      key={option.id}
                      onClick={() => handleRefine(option.id)}
                      className="px-3 py-1.5 bg-white border border-blue-300 rounded-lg text-sm hover:bg-blue-100 transition-colors flex items-center gap-1"
                    >
                      <Zap size={14} />
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Area */}
            <div className="border-t border-gray-200 p-4 bg-white">
              <div className="flex gap-2">
                <textarea
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleGenerate();
                    }
                  }}
                  placeholder="Describe your testing goal (e.g., 'Test ANN search with technical terms')..."
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                  rows={2}
                  disabled={isGenerating}
                />
                <button
                  onClick={handleGenerate}
                  disabled={!goal.trim() || isGenerating}
                  className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                >
                  {isGenerating ? 'Generating...' : 'Generate'}
                </button>
              </div>

              {/* Action Buttons */}
              {generatedQuery && !isGenerating && (
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    {copied ? <Check size={18} /> : <Copy size={18} />}
                    {copied ? 'Copied!' : 'Copy Query'}
                  </button>
                  <button
                    onClick={handleUseQuery}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                  >
                    <Sparkles size={18} />
                    Use Query & Save to Library
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

