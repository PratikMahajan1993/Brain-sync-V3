import type { ChunkData } from '../components/synapse/bootstrap-steps/ChunkPreviewPanel';
import type { BootstrapKnowledgeFile } from '../types/bootstrap';
import { supabase } from './supabase';

export class ChunkStreamService {
  /**
   * Stream chunk generation for a knowledge file
   * Calls generate-chunks-stream Edge Function via SSE
   */
  static async streamChunkGeneration(
    knowledgeFileId: string,
    onProgress: (status: string, progress: number) => void,
    onChunk: (chunk: ChunkData, index: number, total: number) => void,
    onComplete: (chunks: ChunkData[]) => void,
    onError: (error: Error) => void
  ): Promise<void> {
    try {
      // Get the Supabase function URL
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('No active session');
      }

      const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-chunks-stream`;

      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          knowledgeFileId,
          forceRegenerate: false
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to start chunk generation');
      }

      if (!response.body) {
        throw new Error('Response body is null');
      }

      // Read the stream
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const allChunks: ChunkData[] = [];

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');

        // Keep the last incomplete line in the buffer
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim() || line.startsWith(':')) continue;

          if (line.startsWith('event:')) {
            // Skip event line, we'll get the data next
            continue;
          }

          if (line.startsWith('data:')) {
            const dataStr = line.slice(5).trim();

            try {
              const data = JSON.parse(dataStr);

              if (data.error) {
                onError(new Error(data.error));
                return;
              }

              // Handle different event types based on data structure
              if (data.status && data.progress !== undefined) {
                // Progress event
                onProgress(data.status, data.progress);
              } else if (data.index !== undefined && data.content) {
                // Chunk event
                const chunk: ChunkData = {
                  index: data.index,
                  content: data.content,
                  metadata: data.metadata || {}
                };
                allChunks.push(chunk);
                onChunk(chunk, data.index, allChunks.length);
              } else if (data.totalChunks !== undefined && data.success !== undefined) {
                // Complete event
                if (data.success) {
                  onComplete(allChunks);
                } else {
                  onError(new Error('Chunk generation completed with errors'));
                }
              }
            } catch (parseError) {
              console.error('Error parsing SSE data:', parseError, dataStr);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error in streamChunkGeneration:', error);
      onError(error as Error);
    }
  }

  /**
   * Save knowledge file to database (bootstrap context)
   * Creates a temporary project-less file that will be associated with project later
   */
  static async saveKnowledgeFile(
    tempProjectId: string,
    fileData: BootstrapKnowledgeFile,
    content: string
  ): Promise<string> {
    try {
      console.log('📝 Saving knowledge file to database:', fileData.title);

      // Get current user ID
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('No authenticated user found');
      }

      const { data, error } = await supabase
        .from('knowledge_files')
        .insert({
          project_id: tempProjectId, // Use temporary project ID for bootstrap
          title: fileData.title,
          content: content,
          file_type: 'text/markdown',
          processing_status: 'pending', // Will be updated during chunk generation
          chunk_count: 0,
          embedding_model: 'gemini-embedding-001',
          embedding_dimensions: 3072,
          tags: [fileData.category],
          summary: fileData.description,
          created_by: user.id, // Use actual user ID
          metadata: {
            slug: fileData.slug,
            category: fileData.category,
            frontmatter: fileData.frontmatter,
            bootstrapContext: true,
            createdAt: new Date().toISOString()
          }
        })
        .select()
        .single();

      if (error) {
        console.error('Error saving knowledge file:', error);
        throw error;
      }

      if (!data) {
        throw new Error('No data returned from knowledge file insert');
      }

      console.log('✅ Knowledge file saved successfully:', data.id);
      return data.id;
    } catch (error) {
      console.error('Error in saveKnowledgeFile:', error);
      throw error;
    }
  }

  /**
   * Check if chunks exist for a file
   */
  static async checkChunksExist(knowledgeFileId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('knowledge_chunks')
        .select('id')
        .eq('knowledge_file_id', knowledgeFileId)
        .limit(1);

      if (error) {
        console.error('Error checking chunks:', error);
        return false;
      }

      return data && data.length > 0;
    } catch (error) {
      console.error('Error in checkChunksExist:', error);
      return false;
    }
  }

  /**
   * Get chunk count for a file
   */
  static async getChunkCount(knowledgeFileId: string): Promise<number> {
    try {
      const { data, error } = await supabase
        .from('knowledge_files')
        .select('chunk_count')
        .eq('id', knowledgeFileId)
        .single();

      if (error || !data) {
        return 0;
      }

      return data.chunk_count || 0;
    } catch (error) {
      console.error('Error in getChunkCount:', error);
      return 0;
    }
  }

  /**
   * Load existing chunks for a file
   */
  static async loadChunks(knowledgeFileId: string): Promise<ChunkData[]> {
    try {
      const { data, error } = await supabase
        .from('knowledge_chunks')
        .select('*')
        .eq('knowledge_file_id', knowledgeFileId)
        .order('chunk_index', { ascending: true });

      if (error) {
        console.error('Error loading chunks:', error);
        throw error;
      }

      if (!data) {
        return [];
      }

      return data.map(chunk => ({
        index: chunk.chunk_index,
        content: chunk.content,
        metadata: chunk.metadata || {}
      }));
    } catch (error) {
      console.error('Error in loadChunks:', error);
      return [];
    }
  }

  /**
   * Create a temporary project for bootstrap files
   * Returns a temp project ID that will be replaced with actual project ID later
   */
  static async createTempBootstrapProject(userId: string, sessionId: string): Promise<string> {
    try {
      const { data, error } = await supabase
        .from('projects')
        .insert({
          name: `Bootstrap Temp ${sessionId}`,
          description: 'Temporary project for bootstrap session',
          owner_id: userId
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      if (!data) {
        throw new Error('No data returned from temp project creation');
      }

      console.log('✅ Created temporary bootstrap project:', data.id);
      return data.id;
    } catch (error) {
      console.error('Error creating temp bootstrap project:', error);
      throw error;
    }
  }

  /**
   * Save chunks to database
   */
  static async saveChunksToDatabase(knowledgeFileId: string, chunks: ChunkData[]): Promise<void> {
    try {
      console.log(`💾 Saving ${chunks.length} chunks to database for file ${knowledgeFileId}`);

      // Get current user ID
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('No authenticated user found');
      }

      const chunkInserts = chunks.map(chunk => ({
        knowledge_file_id: knowledgeFileId,
        chunk_index: chunk.index,
        content: chunk.content,
        metadata: chunk.metadata,
        created_by: user.id
      }));

      const { error } = await supabase
        .from('knowledge_chunks')
        .insert(chunkInserts);

      if (error) {
        console.error('Error saving chunks:', error);
        throw error;
      }

      console.log(`✅ Successfully saved ${chunks.length} chunks to database`);
    } catch (error) {
      console.error('Error in saveChunksToDatabase:', error);
      throw error;
    }
  }

  /**
   * Update file processing status
   */
  static async updateFileStatus(
    knowledgeFileId: string,
    status: 'pending' | 'processing' | 'completed' | 'failed',
    chunkCount?: number
  ): Promise<void> {
    try {
      const updates: any = { processing_status: status };
      if (chunkCount !== undefined) {
        updates.chunk_count = chunkCount;
      }

      const { error } = await supabase
        .from('knowledge_files')
        .update(updates)
        .eq('id', knowledgeFileId);

      if (error) {
        console.error('Error updating file status:', error);
        throw error;
      }
    } catch (error) {
      console.error('Error in updateFileStatus:', error);
      throw error;
    }
  }
}

