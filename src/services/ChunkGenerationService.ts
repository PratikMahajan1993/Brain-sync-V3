import type { ChunkData } from '../types/qna-bootstrap';
import { supabase } from './supabase';

export class ChunkGenerationService {
  /**
   * Stream chunk generation for a knowledge file using Server-Sent Events
   */
  static async streamChunkGeneration(
    knowledgeFileId: string,
    onProgress: (status: string, progress: number) => void,
    onChunk: (chunk: ChunkData, index: number, total: number) => void,
    onComplete: (chunks: ChunkData[]) => void,
    onError: (error: Error) => void,
    forceRegenerate: boolean = false
  ): Promise<void> {
    try {
      onProgress('Starting chunk generation...', 0);

      // Call the Edge Function for streaming chunk generation
      const { data, error } = await supabase.functions.invoke('generate-chunks-stream', {
        body: {
          knowledgeFileId,
          forceRegenerate
        }
      });

      if (error) {
        throw new Error(`Edge Function error: ${error.message}`);
      }

      // Handle Server-Sent Events response
      if (data instanceof ReadableStream) {
        const reader = data.getReader();
        const decoder = new TextDecoder();
        const chunks: ChunkData[] = [];

        try {
          while (true) {
            const { done, value } = await reader.read();

            if (done) break;

            const chunk = decoder.decode(value);
            const lines = chunk.split('\n');

            for (const line of lines) {
              if (line.startsWith('event: ')) {
                const eventType = line.substring(7);
                continue;
              }

              if (line.startsWith('data: ')) {
                const eventData = line.substring(6);

                try {
                  const data = JSON.parse(eventData);

                  switch (data.status || data.type) {
                    case 'analyzing':
                    case 'chunking':
                    case 'ai_chunking':
                    case 'deterministic_chunking':
                    case 'generating_embeddings':
                      onProgress(data.status, data.progress);
                      break;

                    case 'chunk':
                      const chunkData: ChunkData = {
                        index: data.index,
                        content: data.content,
                        metadata: data.metadata
                      };
                      chunks.push(chunkData);
                      onChunk(chunkData, data.index, chunks.length);
                      break;

                    case 'complete':
                      onComplete(chunks);
                      return;

                    case 'error':
                      throw new Error(data.error || 'Unknown error occurred');
                  }
                } catch (parseError) {
                  console.warn('Failed to parse SSE data:', parseError);
                }
              }
            }
          }
        } finally {
          reader.releaseLock();
        }
      } else {
        // Fallback for non-streaming response
        throw new Error('Expected streaming response but got non-streaming data');
      }

    } catch (error) {
      console.error('Error in streamChunkGeneration:', error);
      onError(error as Error);
    }
  }

  /**
   * Save chunks to database using the confirm-chunks Edge Function
   */
  static async saveChunksToDatabase(
    knowledgeFileId: string,
    chunks: ChunkData[]
  ): Promise<void> {
    try {
      const { data, error } = await supabase.functions.invoke('confirm-chunks', {
        body: {
          knowledgeFileId,
          chunks: chunks.map(chunk => ({
            chunk_index: chunk.index,
            content: chunk.content,
            metadata: chunk.metadata
          }))
        }
      });

      if (error) {
        throw new Error(`Edge Function error: ${error.message}`);
      }

      if (!data.success) {
        throw new Error(data.error || 'Failed to save chunks');
      }

      console.log(`Successfully saved ${data.chunksCreated} chunks to database`);
    } catch (error) {
      console.error('Error saving chunks to database:', error);
      throw error;
    }
  }

  /**
   * Get existing chunks for a knowledge file
   */
  static async getChunksForFile(knowledgeFileId: string): Promise<ChunkData[]> {
    try {
      const { data, error } = await supabase
        .from('knowledge_chunks')
        .select('*')
        .eq('knowledge_file_id', knowledgeFileId)
        .order('chunk_index');

      if (error) {
        throw new Error(`Failed to fetch chunks: ${error.message}`);
      }

      return data.map(chunk => ({
        index: chunk.chunk_index,
        content: chunk.content,
        metadata: chunk.metadata || {}
      }));
    } catch (error) {
      console.error('Error getting chunks for file:', error);
      throw error;
    }
  }

  /**
   * Delete all chunks for a knowledge file
   */
  static async deleteChunksForFile(knowledgeFileId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('knowledge_chunks')
        .delete()
        .eq('knowledge_file_id', knowledgeFileId);

      if (error) {
        throw new Error(`Failed to delete chunks: ${error.message}`);
      }
    } catch (error) {
      console.error('Error deleting chunks for file:', error);
      throw error;
    }
  }

  /**
   * Update a specific chunk
   */
  static async updateChunk(
    knowledgeFileId: string,
    chunkIndex: number,
    updatedChunk: ChunkData
  ): Promise<void> {
    try {
      const { error } = await supabase
        .from('knowledge_chunks')
        .update({
          content: updatedChunk.content,
          metadata: updatedChunk.metadata
        })
        .eq('knowledge_file_id', knowledgeFileId)
        .eq('chunk_index', chunkIndex);

      if (error) {
        throw new Error(`Failed to update chunk: ${error.message}`);
      }
    } catch (error) {
      console.error('Error updating chunk:', error);
      throw error;
    }
  }

  /**
   * Regenerate chunks for a file (delete existing and create new ones)
   */
  static async regenerateChunks(
    knowledgeFileId: string,
    onProgress: (status: string, progress: number) => void,
    onChunk: (chunk: ChunkData, index: number, total: number) => void,
    onComplete: (chunks: ChunkData[]) => void,
    onError: (error: Error) => void
  ): Promise<void> {
    return this.streamChunkGeneration(
      knowledgeFileId,
      onProgress,
      onChunk,
      onComplete,
      onError,
      true // forceRegenerate = true
    );
  }
}
