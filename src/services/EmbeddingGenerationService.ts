/**
 * Embedding Generation Service
 * Handles batch generation of embeddings for existing knowledge files
 */

import { supabase } from './supabase';

export interface EmbeddingGenerationProgress {
  totalFiles: number;
  processedFiles: number;
  currentFile: string;
  status: 'idle' | 'processing' | 'completed' | 'error';
  error?: string;
}

export interface EmbeddingGenerationOptions {
  batchSize?: number;
  delayBetweenRequests?: number;
  onProgress?: (progress: EmbeddingGenerationProgress) => void;
}

export class EmbeddingGenerationService {
  private static readonly DEFAULT_BATCH_SIZE = 5;
  private static readonly DEFAULT_DELAY = 1000; // 1 second between requests
  private static readonly GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

  /**
   * Generate embeddings for all knowledge files that don't have them
   */
  static async generateMissingEmbeddings(
    projectId: string,
    options: EmbeddingGenerationOptions = {}
  ): Promise<void> {
    try {
      const batchSize = options.batchSize || this.DEFAULT_BATCH_SIZE;
      const delay = options.delayBetweenRequests || this.DEFAULT_DELAY;

      if (!this.GEMINI_API_KEY) {
        throw new Error('Gemini API key not found in environment variables');
      }

      // Get all knowledge files without embeddings
      const { data: knowledgeFiles, error } = await supabase
        .from('knowledge_files')
        .select('*')
        .eq('project_id', projectId)
        .or('embedding.is.null,embedding_dimensions.neq.3072');

      if (error) {
        throw new Error(`Failed to fetch knowledge files: ${error.message}`);
      }

      if (!knowledgeFiles || knowledgeFiles.length === 0) {
        console.log('✅ No knowledge files need embedding generation');
        return;
      }

      console.log(`📝 Found ${knowledgeFiles.length} knowledge files needing embeddings`);

      // Process files in batches
      for (let i = 0; i < knowledgeFiles.length; i += batchSize) {
        const batch = knowledgeFiles.slice(i, i + batchSize);

        options.onProgress?.({
          totalFiles: knowledgeFiles.length,
          processedFiles: i,
          currentFile: batch[0]?.title || 'Unknown',
          status: 'processing'
        });

        // Process batch
        await this.processBatch(batch, delay);

        // Update progress
        options.onProgress?.({
          totalFiles: knowledgeFiles.length,
          processedFiles: Math.min(i + batchSize, knowledgeFiles.length),
          currentFile: batch[batch.length - 1]?.title || 'Unknown',
          status: 'processing'
        });
      }

      options.onProgress?.({
        totalFiles: knowledgeFiles.length,
        processedFiles: knowledgeFiles.length,
        currentFile: 'Completed',
        status: 'completed'
      });

      console.log('✅ Embedding generation completed successfully');

    } catch (error) {
      console.error('❌ Error generating embeddings:', error);
      options.onProgress?.({
        totalFiles: 0,
        processedFiles: 0,
        currentFile: 'Error',
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Process a batch of knowledge files
   */
  private static async processBatch(
    knowledgeFiles: any[],
    delay: number
  ): Promise<void> {
    const promises = knowledgeFiles.map(async (file, index) => {
      // Add delay between requests to avoid rate limiting
      if (index > 0) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }

      await this.generateFileEmbeddings(file);
    });

    await Promise.all(promises);
  }

  /**
   * Generate embeddings for a single knowledge file
   */
  private static async generateFileEmbeddings(knowledgeFile: any): Promise<void> {
    try {
      console.log(`🧠 Generating embeddings for: ${knowledgeFile.title}`);

      // Generate file-level embedding (title + summary + tags)
      const fileTitle = knowledgeFile.title;
      const fileSummary = knowledgeFile.summary || knowledgeFile.content.substring(0, 200) + '...';
      const fileTags = knowledgeFile.tags || [];
      const fileLevelContent = `Title: ${fileTitle}\n\nSummary: ${fileSummary}\n\nTags: ${fileTags.join(', ')}`;

      const fileEmbedding = await this.generateEmbedding(fileLevelContent);

      // Generate chunk-level embedding (content + metadata)
      const chunkMetadata = {
        originalFileName: knowledgeFile.metadata?.originalFileName || knowledgeFile.title,
        originalFileType: knowledgeFile.metadata?.originalFileType || knowledgeFile.file_type,
        processedBy: 'gemini-2.5-flash',
        processingTimestamp: new Date().toISOString()
      };
      const chunkLevelContent = `Content: ${knowledgeFile.content}\n\nMetadata: ${JSON.stringify(chunkMetadata)}`;
      const chunkEmbedding = await this.generateEmbedding(chunkLevelContent);

      // Update knowledge file with file-level embedding
      const { error: fileError } = await supabase
        .from('knowledge_files')
        .update({
          embedding: JSON.stringify(fileEmbedding),
          embedding_model: 'gemini-embedding-001',
          embedding_dimensions: 1536
        })
        .eq('id', knowledgeFile.id);

      if (fileError) {
        throw new Error(`Failed to update knowledge file: ${fileError.message}`);
      }

      // Update or create knowledge chunk with chunk-level embedding
      const { data: existingChunks, error: chunksError } = await supabase
        .from('knowledge_chunks')
        .select('*')
        .eq('knowledge_file_id', knowledgeFile.id);

      if (chunksError) {
        throw new Error(`Failed to fetch chunks: ${chunksError.message}`);
      }

      if (existingChunks && existingChunks.length > 0) {
        // Update existing chunk
        const { error: updateError } = await supabase
          .from('knowledge_chunks')
          .update({
            embedding: JSON.stringify(chunkEmbedding),
            metadata: {
              ...existingChunks[0].metadata,
              ...chunkMetadata
            }
          })
          .eq('id', existingChunks[0].id);

        if (updateError) {
          throw new Error(`Failed to update chunk: ${updateError.message}`);
        }
      } else {
        // Create new chunk
        const { error: createError } = await supabase
          .from('knowledge_chunks')
          .insert({
            knowledge_file_id: knowledgeFile.id,
            chunk_index: 0,
            content: knowledgeFile.content,
            embedding: JSON.stringify(chunkEmbedding),
            metadata: {
              isFullContent: true,
              chunkSize: knowledgeFile.content.length,
              contentType: 'markdown',
              ...chunkMetadata
            }
          });

        if (createError) {
          throw new Error(`Failed to create chunk: ${createError.message}`);
        }
      }

      console.log(`✅ Generated embeddings for: ${knowledgeFile.title}`);

    } catch (error) {
      console.error(`❌ Error generating embeddings for ${knowledgeFile.title}:`, error);
      throw error;
    }
  }

  /**
   * Generate embedding using Gemini Embedding API
   */
  private static async generateEmbedding(text: string): Promise<number[]> {
    try {
      const requestBody = {
        model: 'models/gemini-embedding-001',
        content: {
          parts: [{ text: text.trim() }]
        },
        taskType: 'RETRIEVAL_DOCUMENT',
        title: 'Knowledge Content'
      };

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${this.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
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

      // Return full 3072 dimensions for consistency
      const embedding: number[] = data.embedding.values;
      if (!Array.isArray(embedding) || embedding.length !== 3072) {
        console.warn(`Embedding length ${embedding?.length} unexpected; expected 3072`);
      }
      return embedding;
    } catch (error) {
      console.error('❌ Error generating embedding:', error);
      throw error;
    }
  }

  /**
   * Test embedding generation service
   */
  static async testEmbeddingGeneration(): Promise<boolean> {
    try {
      const testText = "This is a test embedding for Factory Pulse knowledge base.";
      const embedding = await this.generateEmbedding(testText);

      if (embedding.length === 1536) {
        console.log('✅ Embedding generation test passed');
        return true;
      } else {
        console.error(`❌ Embedding generation test failed: expected 1536 dimensions, got ${embedding.length}`);
        return false;
      }
    } catch (error) {
      console.error('❌ Embedding generation test failed:', error);
      return false;
    }
  }

  /**
   * Backfill embedding_small (1024) from existing 3072-d embeddings
   */
  static async backfillSmallEmbeddings(projectId: string): Promise<void> {
    // Fetch files missing small embeddings but having full embeddings
    const { data: files, error } = await supabase
      .from('knowledge_files')
      .select('id, embedding, embedding_small')
      .eq('project_id', projectId)
      .is('embedding_small', null)
      .not('embedding', 'is', null);

    if (error) {
      throw new Error(`Failed to fetch files for small backfill: ${error.message}`);
    }

    for (const f of files || []) {
      const full: number[] = Array.isArray(f.embedding) ? f.embedding : JSON.parse(f.embedding || '[]');
      if (Array.isArray(full) && full.length >= 1024) {
        const small = full.slice(0, 1024);
        await supabase.from('knowledge_files').update({ embedding_small: small }).eq('id', f.id);
      }
    }

    // Chunks
    const { data: chunks, error: chErr } = await supabase
      .from('knowledge_chunks')
      .select('id, embedding, embedding_small')
      .is('embedding_small', null)
      .not('embedding', 'is', null);

    if (chErr) {
      throw new Error(`Failed to fetch chunks for small backfill: ${chErr.message}`);
    }

    for (const c of chunks || []) {
      const full: number[] = Array.isArray(c.embedding) ? c.embedding : JSON.parse(c.embedding || '[]');
      if (Array.isArray(full) && full.length >= 1024) {
        const small = full.slice(0, 1024);
        await supabase.from('knowledge_chunks').update({ embedding_small: small }).eq('id', c.id);
      }
    }
  }

  /**
   * Get embedding generation status for a project
   */
  static async getEmbeddingStatus(projectId: string): Promise<{
    totalFiles: number;
    filesWithEmbeddings: number;
    filesWithoutEmbeddings: number;
    completionPercentage: number;
  }> {
    try {
      const { data: allFiles, error: allError } = await supabase
        .from('knowledge_files')
        .select('id, embedding')
        .eq('project_id', projectId);

      if (allError) {
        throw new Error(`Failed to fetch files: ${allError.message}`);
      }

      const totalFiles = allFiles?.length || 0;
      const filesWithEmbeddings = allFiles?.filter(file => file.embedding !== null).length || 0;
      const filesWithoutEmbeddings = totalFiles - filesWithEmbeddings;
      const completionPercentage = totalFiles > 0 ? (filesWithEmbeddings / totalFiles) * 100 : 0;

      return {
        totalFiles,
        filesWithEmbeddings,
        filesWithoutEmbeddings,
        completionPercentage
      };
    } catch (error) {
      console.error('❌ Error getting embedding status:', error);
      throw error;
    }
  }
}
