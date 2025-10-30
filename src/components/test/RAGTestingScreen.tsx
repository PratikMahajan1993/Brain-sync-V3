import { ArrowLeft, BarChart3, Bot, Play, Trash2 } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigation } from '../../contexts/NavigationContext';
import { useProject } from '../../contexts/ProjectContext';
import { RAG_TEST_QUERIES } from '../../data/ragTestQueries';
import { RAGComparisonAIService } from '../../services/RAGComparisonAIService';
import { RAGQueryLibraryService } from '../../services/RAGQueryLibraryService';
import { RAGTestService } from '../../services/RAGTestService';
import type { ComparisonAnalysis, StrategyResult } from '../../types/rag-testing';
import { QueryBotModal } from './QueryBotModal';
import { QuerySelectionPanel } from './QuerySelectionPanel';
import { RAGChatWindow } from './RAGChatWindow';
import { RAGComparisonModal } from './RAGComparisonModal';
import type { ChatMessage, RAGWindowState } from './types';
import { RAG_STRATEGIES } from './types';

export const RAGTestingScreen: React.FC = () => {
  const { currentProject } = useProject();
  const { navigateToWorkspace } = useNavigation();
  const [selectedQuery, setSelectedQuery] = useState('');
  const [queryCategory, setQueryCategory] = useState('');
  const [querySubcategory, setQuerySubcategory] = useState('');
  const [activeTab, setActiveTab] = useState<string>('simple-file');
  const [showPerformanceModal, setShowPerformanceModal] = useState(false);
  const [showQueryBot, setShowQueryBot] = useState(false);
  const processingRef = useRef(false);
  const [strategyResults, setStrategyResults] = useState<StrategyResult[]>([]);
  const [aiComparisonAnalysis, setAiComparisonAnalysis] = useState<ComparisonAnalysis | null>(null);

  const [windows, setWindows] = useState<Record<string, RAGWindowState>>({
    'simple-file': {
      id: 'simple-file',
      name: RAG_STRATEGIES['simple-file'].name,
      description: RAG_STRATEGIES['simple-file'].description,
      messages: [],
      isLoading: false,
      hasResponse: false
    },
    'file-hybrid': {
      id: 'file-hybrid',
      name: RAG_STRATEGIES['file-hybrid'].name,
      description: RAG_STRATEGIES['file-hybrid'].description,
      messages: [],
      isLoading: false,
      hasResponse: false
    },
    'chunk-optimized': {
      id: 'chunk-optimized',
      name: RAG_STRATEGIES['chunk-optimized'].name,
      description: RAG_STRATEGIES['chunk-optimized'].description,
      messages: [],
      isLoading: false,
      hasResponse: false
    },
    'chunk-advanced': {
      id: 'chunk-advanced',
      name: RAG_STRATEGIES['chunk-advanced'].name,
      description: RAG_STRATEGIES['chunk-advanced'].description,
      messages: [],
      isLoading: false,
      hasResponse: false
    }
  });

  const allWindowsHaveResponses = Object.values(windows).every(w => w.hasResponse);
  const atLeastTwoResponses = Object.values(windows).filter(w => w.hasResponse).length >= 2;

  // Initialize predefined queries on mount
  useEffect(() => {
    const initializeQueries = async () => {
      if (!currentProject) return;
      try {
        await RAGQueryLibraryService.initializePredefinedQueries(
          currentProject.id,
          RAG_TEST_QUERIES
        );
      } catch (error) {
        console.error('Error initializing predefined queries:', error);
      }
    };
    initializeQueries();
  }, [currentProject]);

  const handleSelectQuery = useCallback((query: string, category: string, subcategory?: string) => {
    setSelectedQuery(query);
    setQueryCategory(category);
    setQuerySubcategory(subcategory || '');
    setStrategyResults([]); // Clear previous results
    setAiComparisonAnalysis(null); // Clear previous analysis

    // Clear chat windows but don't clear the selected query
    setWindows(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(key => {
        updated[key].messages = [];
        updated[key].isLoading = false;
        updated[key].hasResponse = false;
      });
      return updated;
    });
  }, []);

  const handleUseQueryFromBot = useCallback((query: string, category: string, subcategory: string) => {
    handleSelectQuery(query, category, subcategory);
  }, [handleSelectQuery]);

  const handleClearAll = () => {
    setWindows(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(key => {
        updated[key].messages = [];
        updated[key].isLoading = false;
        updated[key].hasResponse = false;
      });
      return updated;
    });
    setSelectedQuery('');
  };

  const handleRunTest = useCallback(async () => {
    if (!selectedQuery || !currentProject || processingRef.current) return;
    processingRef.current = true;
    const timestamp = Date.now();

    const userMessages: Record<string, ChatMessage> = {};
    Object.keys(windows).forEach(strategyId => {
      userMessages[strategyId] = {
        id: `${timestamp}-${strategyId}-user`,
        role: 'user',
        content: selectedQuery,
        timestamp: new Date()
      };
    });

    setWindows(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(key => {
        if (!updated[key].messages.some(m => m.id === userMessages[key].id)) {
          updated[key].messages = [...updated[key].messages, userMessages[key]];
        }
        updated[key].isLoading = true;
        updated[key].hasResponse = false;
      });
      return updated;
    });

    const strategies = ['simple-file', 'file-hybrid', 'chunk-optimized', 'chunk-advanced'];
    for (const strategyId of strategies) {
      try {
        const contextStartTime = performance.now();
        let context = '';
        let filesRetrieved = 0;
        let chunksRetrieved = 0;
        let relevanceScores: number[] = [];

        switch (strategyId) {
          case 'simple-file':
            const simpleResult = await RAGTestService.getSimpleFileContext(
              selectedQuery,
              currentProject.id,
              strategyId
            );
            context = simpleResult.context;
            filesRetrieved = simpleResult.files.length;
            relevanceScores = simpleResult.files.map(f => f.relevance_score || 0);
            break;
          case 'file-hybrid':
            const fileResult = await RAGTestService.getFileHybridContext(
              selectedQuery,
              currentProject.id,
              strategyId
            );
            context = fileResult.context;
            filesRetrieved = fileResult.sources.length;
            relevanceScores = fileResult.sources.map(s => s.relevance_score || 0);
            break;
          case 'chunk-optimized':
            const chunkResult = await RAGTestService.getChunkOptimizedContext(
              selectedQuery,
              currentProject.id,
              strategyId
            );
            context = chunkResult.context;
            chunksRetrieved = chunkResult.chunks.length;
            relevanceScores = chunkResult.chunks.map(c => c.relevance_score || 0);
            break;
          case 'chunk-advanced':
            const advancedResult = await RAGTestService.getChunkAdvancedContext(
              selectedQuery,
              currentProject.id,
              strategyId
            );
            context = advancedResult.context;
            chunksRetrieved = advancedResult.chunks.length;
            relevanceScores = advancedResult.chunks.map((c: any) =>
              (c.semantic_score || 0) + (c.keyword_score || 0) + (c.recency_score || 0)
            );
            break;
        }

        const contextRetrievalTime = performance.now() - contextStartTime;
        const aiStartTime = performance.now();
        const averageRelevance = relevanceScores.length > 0
          ? (relevanceScores.reduce((a, b) => a + b, 0) / relevanceScores.length)
          : 0;

        const assistantMessageId = `${timestamp}-${strategyId}-assistant`;
        let assistantMessageContent = '';

        const response = await RAGTestService.generateResponse(
          selectedQuery,
          context,
          [{ role: 'user' as const, content: selectedQuery }],
          { name: currentProject.name, description: currentProject.description || '' },
          strategyId,
          (chunk) => {
            assistantMessageContent += chunk;
            setWindows(prev => {
              const updated = { ...prev };
              const existingMessages = updated[strategyId].messages;
              const existingIndex = existingMessages.findIndex(
                m => m.id === assistantMessageId && m.role === 'assistant'
              );
              const newMessages = [...existingMessages];
              if (existingIndex === -1) {
                newMessages.push({
                  id: assistantMessageId,
                  role: 'assistant',
                  content: assistantMessageContent,
                  timestamp: new Date()
                });
              } else {
                newMessages[existingIndex] = {
                  ...newMessages[existingIndex],
                  content: assistantMessageContent
                };
              }
              updated[strategyId].messages = newMessages;
              return updated;
            });
          }
        );

        const aiResponseTime = performance.now() - aiStartTime;

        // Store strategy result
        const strategyResult: StrategyResult = {
          strategyId,
          strategyName: RAG_STRATEGIES[strategyId as keyof typeof RAG_STRATEGIES]?.name || strategyId,
          response,
          metrics: {
            contextRetrievalTime,
            aiResponseTime,
            totalTime: contextRetrievalTime + aiResponseTime,
            chunksRetrieved,
            filesRetrieved,
            relevanceScores,
            averageRelevanceScore: averageRelevance,
            tokenCount: Math.ceil(response.length / 4),
            responseLength: response.length
          },
          retrievedContext: { chunks: [], files: [] }
        };

        setStrategyResults(prev => {
          const filtered = prev.filter(r => r.strategyId !== strategyId);
          return [...filtered, strategyResult];
        });

        setWindows(prev => ({
          ...prev,
          [strategyId]: {
            ...prev[strategyId],
            isLoading: false,
            hasResponse: true
          }
        }));
      } catch (error) {
        console.error(`Error in strategy ${strategyId}:`, error);
        setWindows(prev => ({
          ...prev,
          [strategyId]: {
            ...prev[strategyId],
            isLoading: false,
            hasResponse: false
          }
        }));
      }
    }

    processingRef.current = false;
  }, [selectedQuery, currentProject]);

  // Run AI comparison after results are stored (require at least 2 strategies)
  useEffect(() => {
    if (strategyResults.length >= 2 && atLeastTwoResponses) {
      const runComparison = async () => {
        try {
          const comparison = await RAGComparisonAIService.analyzeResponses(
            selectedQuery,
            strategyResults
          );
          setAiComparisonAnalysis(comparison);
        } catch (error) {
          console.error('Error running AI comparison:', error);
        }
      };
      runComparison();
    }
  }, [strategyResults, atLeastTwoResponses, selectedQuery]);

  if (!currentProject) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500">Please select a project to test RAG strategies</p>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-gray-50">
      <div className="w-80 flex-shrink-0">
        <QuerySelectionPanel
          selectedQuery={selectedQuery}
          onSelectQuery={handleSelectQuery}
        />
      </div>
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={navigateToWorkspace}
                className="flex items-center space-x-2 px-3 py-2 rounded-lg font-medium transition-colors bg-gray-100 text-gray-700 hover:bg-gray-200"
              >
                <ArrowLeft size={16} />
                <span>Back</span>
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">RAG Strategy Testing</h1>
                <p className="text-sm text-gray-600 mt-1">Project: {currentProject.name}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowQueryBot(true)}
                className="flex items-center space-x-2 px-4 py-2 rounded-lg font-semibold transition-colors bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700"
              >
                <Bot size={20} />
                <span>Query Bot</span>
              </button>
              <button
                onClick={handleClearAll}
                className="flex items-center space-x-2 px-4 py-2 rounded-lg font-semibold transition-colors bg-red-600 text-white hover:bg-red-700"
              >
                <Trash2 size={20} />
                <span>Clear</span>
              </button>
              <button
                onClick={() => setShowPerformanceModal(true)}
                disabled={!atLeastTwoResponses}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-semibold transition-colors ${atLeastTwoResponses
                  ? 'bg-green-600 text-white hover:bg-green-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                title={atLeastTwoResponses ? 'Compare strategy results' : 'Need at least 2 strategy responses'}
              >
                <BarChart3 size={20} />
                <span>Compare ({Object.values(windows).filter(w => w.hasResponse).length}/4)</span>
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              {selectedQuery ? (
                <div>
                  <p className="text-sm text-gray-600 mb-1">Selected Query:</p>
                  <p className="text-gray-800 font-medium">{selectedQuery}</p>
                  {(queryCategory || querySubcategory) && (
                    <p className="text-xs text-gray-500 mt-1">
                      {queryCategory}{querySubcategory ? ` > ${querySubcategory}` : ''}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-gray-500">Select a query from the left panel to begin testing</p>
              )}
            </div>
            <button
              onClick={handleRunTest}
              disabled={!selectedQuery || processingRef.current || allWindowsHaveResponses}
              className={`flex items-center space-x-2 px-6 py-2 rounded-lg font-semibold transition-colors ${selectedQuery && !processingRef.current && !allWindowsHaveResponses
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
            >
              <Play size={20} />
              <span>Run Test</span>
            </button>
          </div>
        </div>

        <div className="bg-white border-b border-gray-200 px-6">
          <div className="flex space-x-1">
            {Object.keys(windows).map(key => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`px-4 py-2 font-medium transition-colors ${activeTab === key
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-800'
                  }`}
              >
                {windows[key].name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 p-6 overflow-hidden">
          {Object.keys(windows).map(key => (
            <div
              key={key}
              className={`h-full ${activeTab === key ? 'block' : 'hidden'}`}
            >
              <RAGChatWindow
                strategyId={key}
                strategyName={windows[key].name}
                strategyDescription={windows[key].description}
                messages={windows[key].messages}
                isLoading={windows[key].isLoading}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Performance Modal */}
      <RAGComparisonModal
        isOpen={showPerformanceModal}
        onClose={() => setShowPerformanceModal(false)}
        strategyResults={strategyResults}
        aiComparisonAnalysis={aiComparisonAnalysis || undefined}
      />

      {/* Query Bot Modal */}
      <QueryBotModal
        isOpen={showQueryBot}
        onClose={() => setShowQueryBot(false)}
        onUseQuery={handleUseQueryFromBot}
      />
    </div>
  );
};

