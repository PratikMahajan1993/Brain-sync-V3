/**
 * Batch Processing Component
 * Provides UI for batch embedding generation and processing
 */

import React, { useState } from 'react';
import { EmbeddingService } from '../services/EmbeddingService';
import { PerformanceMonitoringService } from '../services/PerformanceMonitoringService';

interface BatchProcessingProps {
  projectId: string;
  onComplete?: (results: any[]) => void;
}

export const BatchProcessingComponent: React.FC<BatchProcessingProps> = ({
  projectId,
  onComplete
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleBatchProcess = async () => {
    setIsProcessing(true);
    setProgress(0);
    setError(null);
    setResults([]);

    try {
      // Get files that need processing
      const { data: files } = await supabase
        .from('knowledge_files')
        .select('id, title, content')
        .eq('project_id', projectId)
        .is('embedding_small', null)
        .not('embedding', 'is', null);

      if (!files || files.length === 0) {
        setError('No files need batch processing');
        return;
      }

      const timer = PerformanceMonitoringService.startTimer('batch_processing');

      // Process files in batches of 5
      const batchSize = 5;
      const batches = [];
      for (let i = 0; i < files.length; i += batchSize) {
        batches.push(files.slice(i, i + batchSize));
      }

      const allResults = [];
      for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        setProgress((i / batches.length) * 100);

        // Process batch
        const batchResults = await Promise.all(
          batch.map(async (file) => {
            try {
              const embeddingResult = await EmbeddingService.generateEmbedding(file.content);

              // Update file with dual-track embeddings
              await supabase
                .from('knowledge_files')
                .update({
                  embedding: embeddingResult.embedding,
                  embedding_small: embeddingResult.embeddingSmall,
                  embedding_dimensions: 3072
                })
                .eq('id', file.id);

              return {
                id: file.id,
                title: file.title,
                status: 'success',
                embeddingDimensions: embeddingResult.embedding.length
              };
            } catch (error) {
              return {
                id: file.id,
                title: file.title,
                status: 'error',
                error: error.message
              };
            }
          })
        );

        allResults.push(...batchResults);

        // Small delay between batches
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      timer();
      setResults(allResults);
      setProgress(100);
      onComplete?.(allResults);

    } catch (error) {
      setError(error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-lg">
      <h3 className="text-lg font-semibold mb-4">Batch Processing</h3>

      {!isProcessing && (
        <button
          onClick={handleBatchProcess}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Start Batch Processing
        </button>
      )}

      {isProcessing && (
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-sm text-gray-600">{Math.round(progress)}%</span>
          </div>
          <p className="text-sm text-gray-600">Processing files...</p>
        </div>
      )}

      {error && (
        <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {results.length > 0 && (
        <div className="mt-6">
          <h4 className="font-medium mb-2">Processing Results:</h4>
          <div className="space-y-2">
            {results.map((result) => (
              <div key={result.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <span className="text-sm">{result.title}</span>
                <span className={`text-xs px-2 py-1 rounded ${result.status === 'success'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                  }`}>
                  {result.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
