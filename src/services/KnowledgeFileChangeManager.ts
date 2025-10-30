/**
 * Knowledge File Change Manager
 * Handles updates, deletions, and chunk management for knowledge files
 */

import { ContentDeduplicationService } from './ContentDeduplicationService';
import { EmbeddingService } from './EmbeddingService';
import { SearchCacheService } from './SearchCacheService';
import { supabase } from './supabase';

export interface FileChange {
  id: string;
  fileId: string;
  changeType: 'content_update' | 'metadata_update' | 'deletion' | 'restoration';
  oldContent?: string;
  newContent?: string;
  changeSummary: string;
  timestamp: string;
  userId: string;
}

export interface ChunkUpdate {
  chunkId: string;
  action: 'update' | 'delete' | 'create';
  oldContent?: string;
  newContent?: string;
  embedding?: number[];
  embeddingSmall?: number[];
}

export class KnowledgeFileChangeManager {

  /**
   * Updates a knowledge file and manages all related chunks
   */
  static async updateKnowledgeFile(
    fileId: string,
    newContent: string,
    changeSummary: string,
    userId: string
  ): Promise<{ success: boolean; chunksUpdated: number; error?: string }> {
    try {
      console.log(`🔄 Updating knowledge file ${fileId}`);

      // Get current file
      const { data: currentFile, error: fetchError } = await supabase
        .from('knowledge_files')
        .select('*')
        .eq('id', fileId)
        .single();

      if (fetchError) throw fetchError;
      if (!currentFile) throw new Error('File not found');

      // Check for content changes
      const hasContentChanged = currentFile.content !== newContent;

      if (!hasContentChanged) {
        console.log('📝 No content changes detected');
        return { success: true, chunksUpdated: 0 };
      }

      // Check for duplicates before updating
      const duplicateCheck = await ContentDeduplicationService.checkExactDuplicate(
        newContent,
        currentFile.project_id
      );

      if (duplicateCheck && duplicateCheck !== fileId) {
        throw new Error(`Content is identical to existing file ${duplicateCheck}`);
      }

      // Record the change
      await this.recordFileChange({
        fileId,
        changeType: 'content_update',
        oldContent: currentFile.content,
        newContent,
        changeSummary,
        timestamp: new Date().toISOString(),
        userId
      });

      // Update the file
      const { error: updateError } = await supabase
        .from('knowledge_files')
        .update({
          content: newContent,
          file_size: newContent.length,
          updated_at: new Date().toISOString(),
          metadata: {
            ...currentFile.metadata,
            last_change_summary: changeSummary,
            last_changed_by: userId,
            last_changed_at: new Date().toISOString()
          }
        })
        .eq('id', fileId);

      if (updateError) throw updateError;

      // Update chunks based on content changes
      const chunksUpdated = await this.updateChunksForContentChange(
        fileId,
        currentFile.content,
        newContent
      );

      // Update file embedding
      await this.updateFileEmbedding(fileId, newContent);

      // Invalidate cache
      SearchCacheService.invalidateFile(fileId);

      console.log(`✅ File updated successfully, ${chunksUpdated} chunks processed`);
      return { success: true, chunksUpdated };

    } catch (error) {
      console.error('❌ Error updating knowledge file:', error);
      return { success: false, chunksUpdated: 0, error: error.message };
    }
  }

  /**
   * Updates chunks based on content changes using intelligent diff
   */
  private static async updateChunksForContentChange(
    fileId: string,
    oldContent: string,
    newContent: string
  ): Promise<number> {
    try {
      console.log('🧩 Analyzing content changes for chunk updates...');

      // Get current chunks
      const { data: currentChunks, error: chunksError } = await supabase
        .from('knowledge_chunks')
        .select('*')
        .eq('knowledge_file_id', fileId)
        .order('chunk_index');

      if (chunksError) throw chunksError;

      // Simple strategy: if content changed significantly, regenerate all chunks
      const contentSimilarity = this.calculateContentSimilarity(oldContent, newContent);

      if (contentSimilarity < 0.7) {
        console.log('🔄 Significant content change detected, regenerating all chunks');
        return await this.regenerateAllChunks(fileId, newContent);
      } else {
        console.log('🔄 Minor content change detected, updating affected chunks');
        return await this.updateAffectedChunks(fileId, oldContent, newContent, currentChunks);
      }

    } catch (error) {
      console.error('❌ Error updating chunks:', error);
      return 0;
    }
  }

  /**
   * Calculates similarity between old and new content
   */
  private static calculateContentSimilarity(oldContent: string, newContent: string): number {
    const oldWords = oldContent.split(/\s+/);
    const newWords = newContent.split(/\s+/);

    const oldSet = new Set(oldWords);
    const newSet = new Set(newWords);

    const intersection = new Set([...oldSet].filter(x => newSet.has(x)));
    const union = new Set([...oldSet, ...newSet]);

    return intersection.size / union.size;
  }

  /**
   * Regenerates all chunks for a file
   */
  private static async regenerateAllChunks(fileId: string, content: string): Promise<number> {
    try {
      // Delete existing chunks
      await supabase
        .from('knowledge_chunks')
        .delete()
        .eq('knowledge_file_id', fileId);

      // Create new chunks using semantic chunking
      const chunks = await this.createSemanticChunks(content);

      // Insert new chunks with embeddings
      let chunkCount = 0;
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];

        // Generate embeddings
        const embeddingResult = await EmbeddingService.generateEmbedding(chunk.content);

        const { error: insertError } = await supabase
          .from('knowledge_chunks')
          .insert({
            knowledge_file_id: fileId,
            chunk_index: i,
            content: chunk.content,
            embedding: embeddingResult.embedding,
            embedding_small: embeddingResult.embeddingSmall,
            metadata: {
              ...chunk.metadata,
              chunkType: 'regenerated',
              regenerated_at: new Date().toISOString()
            }
          });

        if (insertError) {
          console.error(`❌ Error inserting chunk ${i}:`, insertError);
        } else {
          chunkCount++;
        }
      }

      // Update chunk count
      await supabase
        .from('knowledge_files')
        .update({ chunk_count: chunkCount })
        .eq('id', fileId);

      return chunkCount;

    } catch (error) {
      console.error('❌ Error regenerating chunks:', error);
      return 0;
    }
  }

  /**
   * Updates only affected chunks based on content diff
   */
  private static async updateAffectedChunks(
    fileId: string,
    oldContent: string,
    newContent: string,
    currentChunks: any[]
  ): Promise<number> {
    try {
      let updatedCount = 0;

      // Simple approach: check each chunk for changes
      for (const chunk of currentChunks) {
        const chunkStart = chunk.chunk_index * 2000; // Approximate chunk boundaries
        const chunkEnd = Math.min(chunkStart + 2000, oldContent.length);

        const oldChunkContent = oldContent.slice(chunkStart, chunkEnd);
        const newChunkContent = newContent.slice(chunkStart, chunkEnd);

        if (oldChunkContent !== newChunkContent) {
          // Update this chunk
          const embeddingResult = await EmbeddingService.generateEmbedding(newChunkContent);

          const { error: updateError } = await supabase
            .from('knowledge_chunks')
            .update({
              content: newChunkContent,
              embedding: embeddingResult.embedding,
              embedding_small: embeddingResult.embeddingSmall,
              updated_at: new Date().toISOString(),
              metadata: {
                ...chunk.metadata,
                last_updated: new Date().toISOString(),
                update_reason: 'content_change'
              }
            })
            .eq('id', chunk.id);

          if (updateError) {
            console.error(`❌ Error updating chunk ${chunk.chunk_index}:`, updateError);
          } else {
            updatedCount++;
          }
        }
      }

      return updatedCount;

    } catch (error) {
      console.error('❌ Error updating affected chunks:', error);
      return 0;
    }
  }

  /**
   * Creates semantic chunks using the same logic as the Edge Function
   */
  private static async createSemanticChunks(content: string): Promise<any[]> {
    // Simplified chunking - in production, use the same logic as Edge Function
    const chunks = [];
    const maxChunkSize = 2000;

    for (let i = 0; i < content.length; i += maxChunkSize) {
      chunks.push({
        content: content.slice(i, i + maxChunkSize),
        metadata: {
          chunkType: 'semantic',
          chunkSize: Math.min(maxChunkSize, content.length - i),
          created_at: new Date().toISOString()
        }
      });
    }

    return chunks;
  }

  /**
   * Updates file-level embedding
   */
  private static async updateFileEmbedding(fileId: string, content: string): Promise<void> {
    try {
      const embeddingResult = await EmbeddingService.generateEmbedding(content);

      await supabase
        .from('knowledge_files')
        .update({
          embedding: embeddingResult.embedding,
          embedding_small: embeddingResult.embeddingSmall,
          embedding_dimensions: 3072
        })
        .eq('id', fileId);

    } catch (error) {
      console.error('❌ Error updating file embedding:', error);
    }
  }

  /**
   * Records file changes for audit trail
   */
  private static async recordFileChange(change: FileChange): Promise<void> {
    try {
      await supabase
        .from('knowledge_file_changes')
        .insert({
          file_id: change.fileId,
          change_type: change.changeType,
          old_content: change.oldContent,
          new_content: change.newContent,
          change_summary: change.changeSummary,
          created_by: change.userId,
          metadata: {
            timestamp: change.timestamp,
            change_id: change.id
          }
        });
    } catch (error) {
      console.error('❌ Error recording file change:', error);
    }
  }

  /**
   * Deletes a knowledge file and all related data
   */
  static async deleteKnowledgeFile(fileId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      console.log(`🗑️ Deleting knowledge file ${fileId}`);

      // Record deletion
      await this.recordFileChange({
        id: crypto.randomUUID(),
        fileId,
        changeType: 'deletion',
        changeSummary: 'File deleted',
        timestamp: new Date().toISOString(),
        userId
      });

      // Delete chunks first (foreign key constraint)
      await supabase
        .from('knowledge_chunks')
        .delete()
        .eq('knowledge_file_id', fileId);

      // Delete the file
      const { error: deleteError } = await supabase
        .from('knowledge_files')
        .delete()
        .eq('id', fileId);

      if (deleteError) throw deleteError;

      // Invalidate cache
      SearchCacheService.invalidateFile(fileId);

      console.log('✅ File deleted successfully');
      return { success: true };

    } catch (error) {
      console.error('❌ Error deleting knowledge file:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Gets change history for a file
   */
  static async getFileChangeHistory(fileId: string): Promise<FileChange[]> {
    try {
      const { data, error } = await supabase
        .from('knowledge_file_changes')
        .select('*')
        .eq('file_id', fileId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return data || [];

    } catch (error) {
      console.error('❌ Error getting file change history:', error);
      return [];
    }
  }
}
