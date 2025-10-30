import { ArrowLeft, BarChart3, Send, Trash2 } from 'lucide-react';
import React, { useCallback, useRef, useState } from 'react';
import { useNavigation } from '../../contexts/NavigationContext';
import { useProject } from '../../contexts/ProjectContext';
import { PerformanceTrackingService } from '../../services/PerformanceTrackingService';
import { RAGTestService } from '../../services/RAGTestService';
import { RAGChatWindow } from './RAGChatWindow';
import { RAGPerformanceModal } from './RAGPerformanceModal';
import { ChatMessage, RAG_STRATEGIES, RAGWindowState } from './types';

export const RAGTestDashboard: React.FC = () => {
  const { currentProject } = useProject();
  const { navigateToWorkspace } = useNavigation();
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<string>('simple-file');
  const [showPerformanceModal, setShowPerformanceModal] = useState(false);
  const processingRef = useRef(false);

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

    // Clear debug logs
    Object.keys(windows).forEach(strategyId => {
      PerformanceTrackingService.clearLogs(strategyId);
    });

  };

  const handleSendQuery = useCallback(async () => {
    console.log('[RAGTestDashboard] handleSendQuery called', {
      query,
      processing: processingRef.current,
      hasQuery: !!query.trim(),
      hasProject: !!currentProject
    });

    if (!query.trim() || !currentProject) {
      console.log('[RAGTestDashboard] Early return - missing query or project');
      return;
    }

    // ROBUST guard with ref - this prevents double calls even in StrictMode
    if (processingRef.current) {
      console.log('[RAGTestDashboard] BLOCKED - Already processing!');
      return;
    }

    // SET IMMEDIATELY - before any async operations
    processingRef.current = true;
    const timestamp = Date.now();
    console.log('[RAGTestDashboard] PROCESSING START', { timestamp, query });

    // Create unique user message for EACH window to prevent duplicate keys
    const userMessages: Record<string, ChatMessage> = {};
    Object.keys(windows).forEach(strategyId => {
      userMessages[strategyId] = {
        id: `${timestamp}-${strategyId}-user`,
        role: 'user',
        content: query,
        timestamp: new Date()
      };
    });

    // Add user message to ALL windows at once (single state update)
    // CRITICAL: Check for duplicates BEFORE adding
    setWindows(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(key => {
        const beforeCount = updated[key].messages.length;
        const existingMessages = updated[key].messages.map(m => ({ id: m.id, role: m.role }));
        const newMessageId = userMessages[key].id;

        // CHECK FOR DUPLICATE
        const alreadyExists = updated[key].messages.some(m => m.id === newMessageId);

        console.log(`[RAGTestDashboard] ${key}: Before count=${beforeCount}, Already exists=${alreadyExists}, IDs:`, existingMessages.map(m => m.id));

        if (!alreadyExists) {
          updated[key].messages = [...updated[key].messages, userMessages[key]];
          console.log(`[RAGTestDashboard] ADDED ${newMessageId} to ${key}, count: ${beforeCount} -> ${updated[key].messages.length}`);
        } else {
          console.log(`[RAGTestDashboard] SKIPPED ${newMessageId} to ${key} - duplicate detected!`);
        }

        updated[key].isLoading = true;
        updated[key].hasResponse = false;
      });
      return updated;
    });

    setQuery('');

    // Process each strategy SEQUENTIALLY to avoid race conditions
    // Get strategies from the actual current state
    const strategies = ['simple-file', 'file-hybrid', 'chunk-optimized', 'chunk-advanced'];
    console.log('[RAGTestDashboard] Processing strategies:', strategies);

    for (const strategyId of strategies) {
      console.log(`[RAGTestDashboard] Processing strategy: ${strategyId}`);
      try {

        const contextStartTime = performance.now();

        // Get context based on strategy
        let context = '';
        let filesRetrieved = 0;
        let chunksRetrieved = 0;
        let relevanceScores: number[] = [];

        switch (strategyId) {
          case 'simple-file':
            const simpleResult = await RAGTestService.getSimpleFileContext(
              userMessages[strategyId].content,
              currentProject.id,
              strategyId
            );
            context = simpleResult.context;
            filesRetrieved = simpleResult.files.length;
            relevanceScores = simpleResult.files.map(f => f.relevance_score || 0);
            break;
          case 'file-hybrid':
            const fileResult = await RAGTestService.getFileHybridContext(
              userMessages[strategyId].content,
              currentProject.id,
              strategyId
            );
            context = fileResult.context;
            filesRetrieved = fileResult.sources.length;
            relevanceScores = fileResult.sources.map(s => s.relevance_score || 0);
            break;
          case 'chunk-optimized':
            const chunkResult = await RAGTestService.getChunkOptimizedContext(
              userMessages[strategyId].content,
              currentProject.id,
              strategyId
            );
            context = chunkResult.context;
            chunksRetrieved = chunkResult.chunks.length;
            relevanceScores = chunkResult.chunks.map(c => c.relevance_score || 0);
            break;
          case 'chunk-advanced':
            const advancedResult = await RAGTestService.getChunkAdvancedContext(
              userMessages[strategyId].content,
              currentProject.id,
              strategyId
            );
            context = advancedResult.context;
            chunksRetrieved = advancedResult.chunks.length;
            // Calculate average score from chunk scores
            relevanceScores = advancedResult.chunks.map((c: any) =>
              (c.semantic_score || 0) + (c.keyword_score || 0) + (c.recency_score || 0)
            );
            break;
        }

        const contextRetrievalTime = performance.now() - contextStartTime;
        const aiStartTime = performance.now();

        // Calculate average relevance
        const averageRelevance = relevanceScores.length > 0
          ? (relevanceScores.reduce((a, b) => a + b, 0) / relevanceScores.length) * 100
          : 0;

        // Generate AI response - use only the user message for conversation history
        const conversationHistory = [{
          role: 'user' as const,
          content: userMessages[strategyId].content
        }];

        // Create unique assistant message ID
        const assistantMessageId = `${timestamp}-${strategyId}`;
        let assistantMessageContent = '';

        const response = await RAGTestService.generateResponse(
          userMessages[strategyId].content,
          context,
          conversationHistory,
          { name: currentProject.name, description: currentProject.description || '' },
          strategyId,
          (chunk) => {
            assistantMessageContent += chunk;
            // Update message in real-time - fully immutable
            setWindows(prev => {
              const updated = { ...prev };
              const existingMessages = updated[strategyId].messages;

              // Find index of existing assistant message
              const existingIndex = existingMessages.findIndex(
                m => m.id === assistantMessageId && m.role === 'assistant'
              );

              const newMessages = [...existingMessages];

              if (existingIndex === -1) {
                // Create new assistant message
                newMessages.push({
                  id: assistantMessageId,
                  role: 'assistant',
                  content: assistantMessageContent,
                  timestamp: new Date()
                });
              } else {
                // Update existing assistant message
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

        // Record metrics with real data
        PerformanceTrackingService.recordMetrics(strategyId, {
          strategyName: RAG_STRATEGIES[strategyId as keyof typeof RAG_STRATEGIES]?.name || strategyId,
          contextRetrievalTime,
          aiResponseTime,
          totalTime: contextRetrievalTime + aiResponseTime,
          chunksRetrieved: chunksRetrieved,
          filesRetrieved: filesRetrieved,
          relevanceScores: relevanceScores,
          averageRelevanceScore: averageRelevance / 100, // Convert percentage to decimal
          tokenCount: Math.ceil(response.length / 4),
          responseLength: response.length,
          timestamp: new Date()
        });

        // Debug logging for metrics
        console.log(`[Metrics] ${strategyId}:`, {
          itemsRetrieved: chunksRetrieved + filesRetrieved,
          chunksRetrieved,
          filesRetrieved,
          relevanceScores: relevanceScores.map(s => s.toFixed(3)),
          averageRelevance: `${averageRelevance.toFixed(1)}%`,
          contextTime: contextRetrievalTime.toFixed(0) + 'ms',
          aiTime: aiResponseTime.toFixed(0) + 'ms',
          totalTime: (contextRetrievalTime + aiResponseTime).toFixed(0) + 'ms'
        });

        // Mark as complete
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
        PerformanceTrackingService.addDebugLog(strategyId, {
          level: 'error',
          message: 'Failed to complete query',
          data: { error: error instanceof Error ? error.message : 'Unknown error' }
        });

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

    console.log('[RAGTestDashboard] All strategies processed');
    processingRef.current = false;
  }, [query, currentProject]);

  if (!currentProject) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500">Please select a project to test RAG strategies</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={navigateToWorkspace}
              className="flex items-center space-x-2 px-3 py-2 rounded-lg font-medium transition-colors bg-gray-100 text-gray-700 hover:bg-gray-200"
            >
              <ArrowLeft size={16} />
              <span>Back to Workspace</span>
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">RAG Strategy Testing</h1>
              <p className="text-sm text-gray-600 mt-1">
                Project: {currentProject.name}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleClearAll}
              className="flex items-center space-x-2 px-4 py-2 rounded-lg font-semibold transition-colors bg-red-600 text-white hover:bg-red-700"
            >
              <Trash2 size={20} />
              <span>Clear All</span>
            </button>
            <button
              onClick={() => setShowPerformanceModal(true)}
              disabled={!allWindowsHaveResponses}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-semibold transition-colors ${allWindowsHaveResponses
                ? 'bg-purple-600 text-white hover:bg-purple-700'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
            >
              <BarChart3 size={20} />
              <span>Compare Performance</span>
            </button>
          </div>
        </div>
      </div>

      {/* Query Input */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex space-x-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.repeat) {
                e.preventDefault();
                handleSendQuery();
              }
            }}
            placeholder="Enter your query to test all RAG strategies..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleSendQuery}
            disabled={!query.trim() || processingRef.current}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
          >
            <Send size={20} />
            <span>Send to All</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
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

      {/* Chat Window */}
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

      {/* Performance Modal */}
      <RAGPerformanceModal
        isOpen={showPerformanceModal}
        onClose={() => setShowPerformanceModal(false)}
        strategyIds={Object.keys(windows)}
      />
    </div>
  );
};

