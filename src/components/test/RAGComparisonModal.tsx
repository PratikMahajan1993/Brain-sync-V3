import { Award, BarChart3, FileText, Minus, Target, X, Zap } from 'lucide-react';
import React, { useState } from 'react';
import type { ComparisonAnalysis, StrategyResult } from '../../types/rag-testing';
import { RAG_STRATEGIES } from './types';

interface RAGComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  strategyResults?: StrategyResult[];
  aiComparisonAnalysis?: ComparisonAnalysis;
}

type ScreenType =
  | 'ai-comparison'
  | 'query-variation'
  | 'semantic-understanding'
  | 'retrieval-quality'
  | 'response-generation'
  | 'edge-cases'
  | 'negative-testing';

interface Screen {
  id: ScreenType;
  name: string;
  icon: React.ReactNode;
}

const screens: Screen[] = [
  { id: 'ai-comparison', name: 'AI Comparison', icon: <Award size={18} /> },
  { id: 'query-variation', name: 'Query Variation', icon: <FileText size={18} /> },
  { id: 'semantic-understanding', name: 'Semantic Understanding', icon: <Target size={18} /> },
  { id: 'retrieval-quality', name: 'Retrieval Quality', icon: <Zap size={18} /> },
  { id: 'response-generation', name: 'Response Generation', icon: <BarChart3 size={18} /> },
  { id: 'edge-cases', name: 'Edge Cases', icon: <Minus size={18} /> },
  { id: 'negative-testing', name: 'Negative Testing', icon: <Minus size={18} /> }
];

export const RAGComparisonModal: React.FC<RAGComparisonModalProps> = ({
  isOpen,
  onClose,
  strategyResults = [],
  aiComparisonAnalysis
}) => {
  const [activeScreen, setActiveScreen] = useState<ScreenType>('ai-comparison');

  if (!isOpen) return null;

  const getStrategyName = (id: string) => {
    return RAG_STRATEGIES[id as keyof typeof RAG_STRATEGIES]?.name || id;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] flex overflow-hidden">
        {/* Left Navigation */}
        <div className="w-64 border-r border-gray-200 bg-gray-50 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-800">Analysis</h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            {screens.map(screen => (
              <button
                key={screen.id}
                onClick={() => setActiveScreen(screen.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 text-left transition-colors ${activeScreen === screen.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                  }`}
              >
                {screen.icon}
                <span className="font-medium">{screen.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-800">
              {screens.find(s => s.id === activeScreen)?.name}
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Screen Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {activeScreen === 'ai-comparison' && aiComparisonAnalysis && (
              <AIComparisonScreen analysis={aiComparisonAnalysis} />
            )}
            {activeScreen === 'query-variation' && (
              <div className="text-gray-500 text-center py-12">
                <p>Query Variation Strategy Analysis</p>
                <p className="text-sm mt-2">Coming soon...</p>
              </div>
            )}
            {activeScreen === 'semantic-understanding' && (
              <div className="text-gray-500 text-center py-12">
                <p>Semantic Understanding Strategy Analysis</p>
                <p className="text-sm mt-2">Coming soon...</p>
              </div>
            )}
            {activeScreen === 'retrieval-quality' && (
              <div className="text-gray-500 text-center py-12">
                <p>Retrieval Quality Strategy Analysis</p>
                <p className="text-sm mt-2">Coming soon...</p>
              </div>
            )}
            {activeScreen === 'response-generation' && (
              <div className="text-gray-500 text-center py-12">
                <p>Response Generation Strategy Analysis</p>
                <p className="text-sm mt-2">Coming soon...</p>
              </div>
            )}
            {activeScreen === 'edge-cases' && (
              <div className="text-gray-500 text-center py-12">
                <p>Edge Cases Strategy Analysis</p>
                <p className="text-sm mt-2">Coming soon...</p>
              </div>
            )}
            {activeScreen === 'negative-testing' && (
              <div className="text-gray-500 text-center py-12">
                <p>Negative Testing Strategy Analysis</p>
                <p className="text-sm mt-2">Coming soon...</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface AIComparisonScreenProps {
  analysis: ComparisonAnalysis;
}

const AIComparisonScreen: React.FC<AIComparisonScreenProps> = ({ analysis }) => {
  const getStrategyName = (id: string) => {
    return RAG_STRATEGIES[id as keyof typeof RAG_STRATEGIES]?.name || id;
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-green-600';
    if (score >= 70) return 'text-blue-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBg = (score: number) => {
    if (score >= 85) return 'bg-green-50 border-green-200';
    if (score >= 70) return 'bg-blue-50 border-blue-200';
    if (score >= 60) return 'bg-yellow-50 border-yellow-200';
    return 'bg-red-50 border-red-200';
  };

  return (
    <div className="space-y-6">
      {/* Winner Declaration */}
      <div className={`p-6 rounded-lg border-2 ${getScoreBg(analysis.winner.score)}`}>
        <div className="flex items-center space-x-3 mb-3">
          <Award size={24} className={getScoreColor(analysis.winner.score)} />
          <h3 className="text-xl font-bold text-gray-800">Winner</h3>
        </div>
        <div className="flex items-baseline space-x-2">
          <span className="text-3xl font-bold text-gray-900">{getStrategyName(analysis.winner.strategyId)}</span>
          <span className={`text-2xl font-semibold ${getScoreColor(analysis.winner.score)}`}>
            {analysis.winner.score.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Overall Findings */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <h4 className="font-semibold text-gray-800 mb-2">Overall Findings</h4>
        <p className="text-gray-700">{analysis.overallFindings}</p>
      </div>

      {/* Strategy Details */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-800">Strategy Analysis</h3>
        {analysis.strategyAnalyses.map((strategyAnalysis, index) => (
          <div
            key={strategyAnalysis.strategyId}
            className="border border-gray-200 rounded-lg p-5 hover:border-blue-300 transition-colors"
          >
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-lg font-semibold text-gray-800">
                {getStrategyName(strategyAnalysis.strategyId)}
              </h4>
              <div className={`px-3 py-1 rounded-full ${getScoreBg(strategyAnalysis.score)}`}>
                <span className={`font-bold ${getScoreColor(strategyAnalysis.score)}`}>
                  {strategyAnalysis.score.toFixed(1)}
                </span>
              </div>
            </div>

            {/* Score Breakdown */}
            <div className="grid grid-cols-4 gap-3 mb-3 text-sm">
              <div>
                <span className="text-gray-600">Accuracy:</span>
                <span className="ml-2 font-semibold text-gray-800">{strategyAnalysis.accuracy}</span>
              </div>
              <div>
                <span className="text-gray-600">Relevance:</span>
                <span className="ml-2 font-semibold text-gray-800">{strategyAnalysis.relevance}</span>
              </div>
              <div>
                <span className="text-gray-600">Quality:</span>
                <span className="ml-2 font-semibold text-gray-800">{strategyAnalysis.responseQuality}</span>
              </div>
              <div>
                <span className="text-gray-600">Hallucination:</span>
                <span className={`ml-2 font-semibold ${strategyAnalysis.hallucinationDetected ? 'text-red-600' : 'text-green-600'}`}>
                  {strategyAnalysis.hallucinationDetected ? 'Yes' : 'No'}
                </span>
              </div>
            </div>

            {/* Strengths and Weaknesses */}
            <div className="grid grid-cols-2 gap-4 mb-3">
              <div>
                <h5 className="text-sm font-semibold text-green-700 mb-1">Strengths</h5>
                <ul className="text-sm text-gray-700 space-y-1">
                  {strategyAnalysis.strengths.map((strength, i) => (
                    <li key={i} className="flex items-start">
                      <span className="text-green-500 mr-2">+</span>
                      {strength}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h5 className="text-sm font-semibold text-red-700 mb-1">Weaknesses</h5>
                <ul className="text-sm text-gray-700 space-y-1">
                  {strategyAnalysis.weaknesses.map((weakness, i) => (
                    <li key={i} className="flex items-start">
                      <span className="text-red-500 mr-2">-</span>
                      {weakness}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Detailed Analysis */}
            <div className="border-t border-gray-200 pt-3">
              <h5 className="text-sm font-semibold text-gray-700 mb-2">Detailed Analysis</h5>
              <p className="text-sm text-gray-600">{strategyAnalysis.detailedAnalysis}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

