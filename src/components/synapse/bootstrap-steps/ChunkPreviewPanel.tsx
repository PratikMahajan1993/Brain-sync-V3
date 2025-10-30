import { ChevronDown, ChevronRight, FileText, RotateCcw } from 'lucide-react';
import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export interface ChunkData {
  index: number;
  content: string;
  metadata: {
    title?: string;
    section?: string;
    chunkType?: string;
    wordCount?: number;
    qualityScore?: number;
  };
}

interface ChunkPreviewPanelProps {
  chunks: ChunkData[];
  isGenerating: boolean;
  generationProgress: number;
  streamingChunkIndex: number;
  onRetryGeneration?: () => void;
  error?: string | null;
}

export const ChunkPreviewPanel: React.FC<ChunkPreviewPanelProps> = ({
  chunks,
  isGenerating,
  generationProgress,
  streamingChunkIndex,
  onRetryGeneration,
  error
}) => {
  const [expandedChunks, setExpandedChunks] = useState<Set<number>>(new Set());
  const [expandAll, setExpandAll] = useState(false);

  const toggleChunk = (index: number) => {
    const newExpanded = new Set(expandedChunks);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedChunks(newExpanded);
  };

  const toggleAll = () => {
    if (expandAll) {
      setExpandedChunks(new Set());
    } else {
      setExpandedChunks(new Set(chunks.map((_, i) => i)));
    }
    setExpandAll(!expandAll);
  };

  const getChunkTypeColor = (type?: string) => {
    switch (type) {
      case 'header':
        return 'bg-blue-100 text-blue-700';
      case 'paragraph':
        return 'bg-green-100 text-green-700';
      case 'list':
        return 'bg-purple-100 text-purple-700';
      case 'code':
        return 'bg-gray-100 text-gray-700';
      case 'mixed':
        return 'bg-orange-100 text-orange-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getChunkTypeIcon = (type?: string) => {
    return <FileText className="w-4 h-4" />;
  };

  return (
    <div className="border border-gray-200 rounded-lg bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center space-x-3">
          <h3 className="text-lg font-semibold text-gray-900">
            Generated Chunks {chunks.length > 0 && `(${chunks.length})`}
          </h3>
          {isGenerating && (
            <span className="text-sm text-gray-600">
              • Generating...
            </span>
          )}
        </div>
        {chunks.length > 0 && !isGenerating && (
          <button
            onClick={toggleAll}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors"
          >
            {expandAll ? 'Collapse All' : 'Expand All'}
          </button>
        )}
      </div>

      {/* Generation Progress */}
      {isGenerating && (
        <div className="p-4 bg-blue-50 border-b border-blue-100">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm font-medium text-blue-900">
                Generating chunk {streamingChunkIndex + 1}...
              </span>
            </div>
            <span className="text-sm text-blue-700">
              {Math.round(generationProgress)}%
            </span>
          </div>
          <div className="w-full bg-blue-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${generationProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="p-4 bg-red-50 border-b border-red-200">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <span className="text-sm font-semibold text-red-800">Chunk Generation Failed</span>
              </div>
              <p className="text-sm text-red-700">{error}</p>
            </div>
            {onRetryGeneration && (
              <button
                onClick={onRetryGeneration}
                className="ml-4 flex items-center px-3 py-1 text-sm font-medium text-red-700 bg-white border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
              >
                <RotateCcw className="w-4 h-4 mr-1" />
                Retry
              </button>
            )}
          </div>
        </div>
      )}

      {/* Empty State */}
      {chunks.length === 0 && !isGenerating && !error && (
        <div className="p-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
            <FileText className="w-8 h-8 text-gray-400" />
          </div>
          <h4 className="text-sm font-medium text-gray-900 mb-1">No Chunks Yet</h4>
          <p className="text-sm text-gray-600">
            Chunks will appear here after content is generated and saved
          </p>
        </div>
      )}

      {/* Chunk List */}
      {chunks.length > 0 && (
        <div className="divide-y divide-gray-200">
          {chunks.map((chunk, index) => {
            const isExpanded = expandedChunks.has(index);
            const isStreaming = isGenerating && streamingChunkIndex === index;

            return (
              <div key={index} className="transition-colors hover:bg-gray-50">
                {/* Chunk Header */}
                <button
                  onClick={() => toggleChunk(index)}
                  className="w-full flex items-center justify-between p-4 text-left"
                >
                  <div className="flex items-center space-x-3 flex-1">
                    {isExpanded ? (
                      <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-sm font-medium text-gray-900">
                          {chunk.metadata?.title || `Chunk ${index + 1}`}
                        </span>
                        {isStreaming && (
                          <span className="flex items-center space-x-1 text-xs text-blue-600">
                            <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-pulse" />
                            <span>Generating</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-3 text-xs text-gray-500">
                        {chunk.metadata?.wordCount && (
                          <span>{chunk.metadata.wordCount} words</span>
                        )}
                        {chunk.metadata?.section && (
                          <span>• {chunk.metadata.section}</span>
                        )}
                        {chunk.metadata?.chunkType && (
                          <span className={`px-2 py-0.5 rounded ${getChunkTypeColor(chunk.metadata.chunkType)}`}>
                            {chunk.metadata.chunkType}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>

                {/* Chunk Content (Expanded) */}
                {isExpanded && (
                  <div className="px-4 pb-4">
                    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <div className="prose prose-sm max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 prose-strong:text-gray-900 prose-ul:text-gray-700 prose-ol:text-gray-700 prose-li:text-gray-700 prose-code:text-gray-800 prose-code:bg-gray-100 prose-code:px-1 prose-code:py-0.5 prose-code:rounded">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {chunk.content}
                        </ReactMarkdown>
                      </div>
                      {chunk.metadata?.qualityScore !== undefined && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-gray-600">Quality Score</span>
                            <div className="flex items-center space-x-2">
                              <div className="w-24 bg-gray-200 rounded-full h-1.5">
                                <div
                                  className="bg-green-600 h-1.5 rounded-full"
                                  style={{ width: `${chunk.metadata.qualityScore * 100}%` }}
                                />
                              </div>
                              <span className="text-gray-700 font-medium">
                                {Math.round(chunk.metadata.qualityScore * 100)}%
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};


