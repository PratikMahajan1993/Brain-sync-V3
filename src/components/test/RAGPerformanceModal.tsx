import { Clock, Target, X, Zap } from 'lucide-react';
import React from 'react';
import { PerformanceTrackingService } from '../../services/PerformanceTrackingService';
import { RAG_STRATEGIES } from './types';

interface RAGPerformanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  strategyIds: string[];
}

export const RAGPerformanceModal: React.FC<RAGPerformanceModalProps> = ({
  isOpen,
  onClose,
  strategyIds
}) => {
  if (!isOpen) return null;

  const { fastest, mostRelevant, mostEfficient, comparison } =
    PerformanceTrackingService.compareMetrics(strategyIds);

  const formatTime = (ms: number) => `${ms.toFixed(0)}ms`;

  const getStrategyName = (id: string) => {
    return RAG_STRATEGIES[id as keyof typeof RAG_STRATEGIES]?.name || id;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-800">Performance Comparison</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Winners */}
        <div className="p-6 grid grid-cols-3 gap-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Clock className="text-blue-600" size={20} />
              <h3 className="font-semibold text-blue-900">Fastest</h3>
            </div>
            <p className="text-2xl font-bold text-blue-600">{getStrategyName(fastest)}</p>
            <p className="text-sm text-blue-700 mt-1">
              {comparison[fastest] ? formatTime(comparison[fastest]!.totalTime) : 'N/A'}
            </p>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Target className="text-green-600" size={20} />
              <h3 className="font-semibold text-green-900">Most Relevant</h3>
            </div>
            <p className="text-2xl font-bold text-green-600">{getStrategyName(mostRelevant)}</p>
            <p className="text-sm text-green-700 mt-1">
              {comparison[mostRelevant] ?
                `${(comparison[mostRelevant]!.averageRelevanceScore * 100).toFixed(1)}% relevance` :
                'N/A'}
            </p>
          </div>

          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Zap className="text-purple-600" size={20} />
              <h3 className="font-semibold text-purple-900">Most Efficient</h3>
            </div>
            <p className="text-2xl font-bold text-purple-600">{getStrategyName(mostEfficient)}</p>
            <p className="text-sm text-purple-700 mt-1">Best relevance/time ratio</p>
          </div>
        </div>

        {/* Detailed Comparison Table */}
        <div className="px-6 pb-6">
          <h3 className="text-lg font-semibold mb-4">Detailed Metrics</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 px-4 py-2 text-left">Strategy</th>
                  <th className="border border-gray-300 px-4 py-2 text-right">Context Time</th>
                  <th className="border border-gray-300 px-4 py-2 text-right">AI Time</th>
                  <th className="border border-gray-300 px-4 py-2 text-right">Total Time</th>
                  <th className="border border-gray-300 px-4 py-2 text-right">Items Retrieved</th>
                  <th className="border border-gray-300 px-4 py-2 text-right">Avg Relevance</th>
                  <th className="border border-gray-300 px-4 py-2 text-right">Tokens</th>
                  <th className="border border-gray-300 px-4 py-2 text-right">Response Length</th>
                </tr>
              </thead>
              <tbody>
                {strategyIds.map(id => {
                  const metrics = comparison[id];
                  return (
                    <tr key={id} className="hover:bg-gray-50">
                      <td className="border border-gray-300 px-4 py-2 font-medium">
                        {getStrategyName(id)}
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-right">
                        {metrics ? formatTime(metrics.contextRetrievalTime) : '-'}
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-right">
                        {metrics ? formatTime(metrics.aiResponseTime) : '-'}
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-right font-semibold">
                        {metrics ? formatTime(metrics.totalTime) : '-'}
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-right">
                        {metrics ? `${metrics.chunksRetrieved + metrics.filesRetrieved}` : '-'}
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-right">
                        {metrics ? `${(metrics.averageRelevanceScore * 100).toFixed(1)}%` : '-'}
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-right">
                        {metrics ? metrics.tokenCount : '-'}
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-right">
                        {metrics ? `${metrics.responseLength} chars` : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

