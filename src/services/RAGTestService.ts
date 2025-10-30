import { ContextAssemblyService } from './ContextAssemblyService';
import { PerformanceTrackingService } from './PerformanceTrackingService';
import { SimpleFileSearchService } from './SimpleFileSearchService';
import { StreamingAIService } from './StreamingAIService';
import { supabase } from './supabase';

export type RAGStrategy = 'simple-file' | 'file-hybrid' | 'chunk-optimized' | 'chunk-advanced';

export interface RAGTestContext {
  projectId: string;
  conversationId: string;
  query: string;
}

/**
 * Generate query embedding helper
 */
async function generateQueryEmbedding(query: string): Promise<number[]> {
  const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!geminiApiKey) {
    throw new Error('Gemini API key not found');
  }

  const requestBody = {
    model: 'models/gemini-embedding-001',
    content: { parts: [{ text: query.trim() }] },
    taskType: 'RETRIEVAL_QUERY' as const
  };

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${geminiApiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Embedding API error: ${errorData.error?.message || response.statusText}`);
  }

  const data = await response.json();
  if (!data.embedding?.values) {
    throw new Error('No embedding returned from API');
  }

  return data.embedding.values;
}

export class RAGTestService {
  /**
   * Strategy 1: Simple file-level text search
   */
  static async getSimpleFileContext(
    query: string,
    projectId: string,
    strategyId: string
  ): Promise<{ context: string; files: any[] }> {
    const startTime = PerformanceTrackingService.startTracking(strategyId);

    PerformanceTrackingService.addDebugLog(strategyId, {
      level: 'info',
      message: 'Starting simple file search',
      data: { query, projectId }
    });

    try {
      const files = await SimpleFileSearchService.searchFiles(query, projectId, 3);

      const contextRetrievalTime = performance.now() - startTime;

      PerformanceTrackingService.addDebugLog(strategyId, {
        level: 'success',
        message: `Retrieved ${files.length} files`,
        data: { files: files.map(f => ({ title: f.title, score: f.relevance_score })), time: contextRetrievalTime }
      });

      // Format context
      let context = '## Knowledge Base (Simple File Search)\n\n';
      files.forEach((file, idx) => {
        context += `### File ${idx + 1}: ${file.title}\n`;
        context += `**Summary:** ${file.summary}\n`;
        context += `**Relevance Score:** ${file.relevance_score.toFixed(2)}\n`;
        context += `**Content Preview:** ${file.content}\n\n`;
      });

      return { context, files };

    } catch (error) {
      const errorDetails = error instanceof Error ? {
        message: error.message,
        stack: error.stack,
        name: error.name
      } : { error: String(error) };

      PerformanceTrackingService.addDebugLog(strategyId, {
        level: 'error',
        message: 'Error in simple file search',
        data: errorDetails
      });
      throw error;
    }
  }

  /**
   * Strategy 2: File-level hybrid search
   */
  static async getFileHybridContext(
    query: string,
    projectId: string,
    strategyId: string
  ): Promise<{ context: string; sources: any[] }> {
    const startTime = PerformanceTrackingService.startTracking(strategyId);

    PerformanceTrackingService.addDebugLog(strategyId, {
      level: 'info',
      message: 'Starting file-level hybrid search',
      data: { query, projectId }
    });

    try {
      const context = await ContextAssemblyService.assembleContext(
        query,
        projectId,
        'test-agent',
        'test-conversation',
        {
          maxTokens: 6000,
          includeKnowledge: true,
          includeConversation: false,
          includeCrossAgent: false,
          includeProject: true,
          agentType: 'synapse' // Use file-level search
        }
      );

      const contextRetrievalTime = performance.now() - startTime;

      PerformanceTrackingService.addDebugLog(strategyId, {
        level: 'success',
        message: `Retrieved context with ${context.sources.length} sources`,
        data: {
          sources: context.sources.map(s => ({ type: s.type, score: s.relevance_score })),
          time: contextRetrievalTime,
          tokens: context.totalTokens
        }
      });

      return { context: ContextAssemblyService.formatContextForAI(context), sources: context.sources };

    } catch (error) {
      const errorDetails = error instanceof Error ? {
        message: error.message,
        stack: error.stack,
        name: error.name
      } : { error: String(error) };

      PerformanceTrackingService.addDebugLog(strategyId, {
        level: 'error',
        message: 'Error in file hybrid search',
        data: errorDetails
      });
      throw error;
    }
  }

  /**
   * Strategy 3: Chunk-level optimized search
   */
  static async getChunkOptimizedContext(
    query: string,
    projectId: string,
    strategyId: string
  ): Promise<{ context: string; chunks: any[] }> {
    const startTime = PerformanceTrackingService.startTracking(strategyId);

    PerformanceTrackingService.addDebugLog(strategyId, {
      level: 'info',
      message: 'Starting chunk-level optimized search',
      data: { query, projectId }
    });

    try {
      const context = await ContextAssemblyService.assembleContext(
        query,
        projectId,
        'test-agent',
        'test-conversation',
        {
          maxTokens: 6000,
          includeKnowledge: true,
          includeConversation: false,
          includeCrossAgent: false,
          includeProject: true,
          agentType: 'other' // Use chunk-level search (optimized)
        }
      );

      const contextRetrievalTime = performance.now() - startTime;

      PerformanceTrackingService.addDebugLog(strategyId, {
        level: 'success',
        message: `Retrieved context with ${context.sources.length} chunks`,
        data: {
          chunks: context.sources.map(s => ({ score: s.relevance_score })),
          time: contextRetrievalTime,
          tokens: context.totalTokens
        }
      });

      return { context: ContextAssemblyService.formatContextForAI(context), chunks: context.sources };

    } catch (error) {
      const errorDetails = error instanceof Error ? {
        message: error.message,
        stack: error.stack,
        name: error.name
      } : { error: String(error) };

      PerformanceTrackingService.addDebugLog(strategyId, {
        level: 'error',
        message: 'Error in chunk optimized search',
        data: errorDetails
      });
      throw error;
    }
  }

  /**
   * Strategy 4: Chunk-level advanced search
   */
  static async getChunkAdvancedContext(
    query: string,
    projectId: string,
    strategyId: string
  ): Promise<{ context: string; chunks: any[] }> {
    const startTime = PerformanceTrackingService.startTracking(strategyId);

    PerformanceTrackingService.addDebugLog(strategyId, {
      level: 'info',
      message: 'Starting chunk-level advanced search',
      data: { query, projectId }
    });

    try {
      // Generate embeddings
      const queryEmbedding = await generateQueryEmbedding(query);
      const queryEmbeddingSmall = queryEmbedding.slice(0, 1024);

      PerformanceTrackingService.addDebugLog(strategyId, {
        level: 'info',
        message: 'Generated query embeddings',
        data: {
          fullDimensions: queryEmbedding.length,
          smallDimensions: queryEmbeddingSmall.length
        }
      });

      // Call advanced search directly
      const { data, error } = await supabase.rpc('search_knowledge_hybrid_advanced', {
        query_text: query,
        query_embedding_full: queryEmbedding,
        query_embedding_small: queryEmbeddingSmall,
        project_id_param: projectId,
        semantic_weight: 0.6,
        keyword_weight: 0.3,
        recency_weight: 0.1,
        similarity_threshold: 0.3,
        ann_k: 50,
        final_k: 5
      });

      if (error) {
        PerformanceTrackingService.addDebugLog(strategyId, {
          level: 'error',
          message: 'Database RPC call failed',
          data: {
            errorCode: error.code,
            errorMessage: error.message,
            errorDetails: error.details,
            errorHint: error.hint
          }
        });
        throw new Error(`RPC Error: ${error.message} (Code: ${error.code})`);
      }

      const contextRetrievalTime = performance.now() - startTime;

      // Calculate summary statistics
      const totalChunks = data?.length || 0;
      const avgScore = totalChunks > 0
        ? data.reduce((sum: number, d: any) => sum + d.combined_score, 0) / totalChunks
        : 0;
      const avgSemantic = totalChunks > 0
        ? data.reduce((sum: number, d: any) => sum + d.semantic_score, 0) / totalChunks
        : 0;
      const avgKeyword = totalChunks > 0
        ? data.reduce((sum: number, d: any) => sum + d.keyword_score, 0) / totalChunks
        : 0;
      const avgRecency = totalChunks > 0
        ? data.reduce((sum: number, d: any) => sum + d.recency_score, 0) / totalChunks
        : 0;

      PerformanceTrackingService.addDebugLog(strategyId, {
        level: 'success',
        message: `Retrieved ${totalChunks} chunks with advanced search`,
        data: {
          duration: contextRetrievalTime,
          chunksRetrieved: totalChunks,
          avgScore: avgScore.toFixed(3),
          avgSemantic: avgSemantic.toFixed(3),
          avgKeyword: avgKeyword.toFixed(3),
          avgRecency: avgRecency.toFixed(3)
        }
      });

      // Format context
      let context = '## Knowledge Base (Advanced Hybrid Search)\n\n';
      (data || []).forEach((chunk: any, idx: number) => {
        context += `### Chunk ${idx + 1}: ${chunk.title}\n`;
        context += `**Combined Score:** ${chunk.combined_score.toFixed(3)} `;
        context += `(Semantic: ${chunk.semantic_score.toFixed(2)}, `;
        context += `Keyword: ${chunk.keyword_score.toFixed(2)}, `;
        context += `Recency: ${chunk.recency_score.toFixed(2)})\n`;
        context += `${chunk.content}\n\n`;
      });

      return { context, chunks: data || [] };

    } catch (error) {
      const errorDetails = error instanceof Error ? {
        message: error.message,
        stack: error.stack,
        name: error.name
      } : { error: String(error) };

      PerformanceTrackingService.addDebugLog(strategyId, {
        level: 'error',
        message: 'Error in chunk advanced search',
        data: errorDetails
      });
      throw error;
    }
  }

  /**
   * Generate AI response with context
   */
  static async generateResponse(
    query: string,
    context: string,
    conversationHistory: Array<{ role: string; content: string }>,
    projectContext: { name: string; description: string },
    strategyId: string,
    onChunk: (chunk: string) => void
  ): Promise<string> {
    const startTime = performance.now();

    PerformanceTrackingService.addDebugLog(strategyId, {
      level: 'info',
      message: 'Starting AI response generation',
      data: { query, contextLength: context.length }
    });

    const prompt = `You are a helpful AI assistant for the project "${projectContext.name}".

${context}

## Project Context
${projectContext.description}

## Conversation History
${conversationHistory.map(m => `${m.role}: ${m.content}`).join('\n')}

## User Query
${query}

Please provide a helpful, accurate response based on the knowledge base and conversation history.`;

    return new Promise((resolve, reject) => {
      let fullResponse = '';

      StreamingAIService.streamText(
        prompt,
        (chunk) => {
          fullResponse += chunk;
          onChunk(chunk);
        },
        (complete) => {
          const responseTime = performance.now() - startTime;

          PerformanceTrackingService.addDebugLog(strategyId, {
            level: 'success',
            message: 'AI response completed',
            data: {
              responseLength: complete.length,
              time: responseTime,
              tokenEstimate: Math.ceil(complete.length / 4)
            }
          });

          resolve(complete);
        },
        (error) => {
          const errorDetails = error instanceof Error ? {
            message: error.message,
            stack: error.stack,
            name: error.name
          } : { error: String(error) };

          PerformanceTrackingService.addDebugLog(strategyId, {
            level: 'error',
            message: 'AI response generation failed',
            data: errorDetails
          });
          reject(error);
        },
        8000
      );
    });
  }
}

