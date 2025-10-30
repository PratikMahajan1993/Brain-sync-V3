/**
 * Knowledge Processing Service
 * Handles knowledge file processing, chunking, and embedding generation
 */

import { ContentDeduplicationService } from './ContentDeduplicationService';
import { EmbeddingService } from './EmbeddingService';
import { supabase } from './supabase';

export interface KnowledgeFile {
  id: string;
  project_id: string;
  title: string;
  content: string;
  file_type: string | null;
  file_size: number | null;
  processing_status: string | null;
  chunk_count: number | null;
  embedding_model: string | null;
  embedding_dimensions: number | null;
  tags: string[] | null;
  summary: string | null;
  last_accessed_at: string | null;
  created_by: string;
  created_at: string | null;
  updated_at: string | null;
  file_path: string | null;
  file_hash: string | null;
  embedding: string | null;
  metadata: any | null;
}

export interface KnowledgeChunk {
  id: string;
  knowledge_file_id: string;
  chunk_index: number;
  content: string;
  embedding: string | null;
  metadata: any | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface ProcessFileData {
  project_id: string;
  title: string;
  content: string;
  file_type: string;
  file_size: number;
  tags?: string[];
  metadata?: Record<string, any>;
}

export interface ProcessFileOptions {
  onProgress?: (progress: number) => void;
  analyzeRelevance?: boolean;
  autoMerge?: boolean;
}

export interface FileAnalysisResult {
  relevanceScore: number;
  suggestedMerges: string[];
  contentSummary: string;
  extractedTags: string[];
  knowledgeType: 'technical' | 'process' | 'reference' | 'tutorial' | 'other';
}

export interface ChunkingOptions {
  chunkSize?: number;
  chunkOverlap?: number;
  minChunkSize?: number;
  preserveStructure?: boolean;
}

export class KnowledgeProcessingService {
  private static readonly DEFAULT_CHUNK_SIZE = 1000; // characters
  private static readonly DEFAULT_CHUNK_OVERLAP = 200; // characters
  private static readonly MIN_CHUNK_SIZE = 100; // characters
  private static readonly MAX_CHUNK_SIZE = 2000; // characters

  /**
   * Process a knowledge file (upload, chunk, and embed)
   */
  static async processFile(
    data: ProcessFileData,
    chunkingOptions: ChunkingOptions = {}
  ): Promise<KnowledgeFile> {
    try {
      // Step 1: Check for exact duplicates
      const exactDuplicate = await ContentDeduplicationService.checkExactDuplicate(
        data.content,
        data.project_id
      );

      if (exactDuplicate) {
        throw new Error(`Exact duplicate of file ${exactDuplicate} detected`);
      }

      // Step 2: Calculate SimHash for near-duplicate detection
      const simhash = ContentDeduplicationService.calculateSimHash(data.content);
      const nearDuplicates = await ContentDeduplicationService.findNearDuplicates(
        simhash,
        data.project_id,
        8 // Hamming distance threshold
      );

      if (nearDuplicates.length > 0) {
        console.warn('Near-duplicate detected:', nearDuplicates[0]);
        // Optionally prompt user or auto-merge
      }

      // Step 3: Create knowledge file record with dedup metadata
      const knowledgeFile = await this.createKnowledgeFile({
        ...data,
        metadata: {
          ...data.metadata,
          simhash: simhash.toString()
        }
      });

      // Update status to processing
      await this.updateProcessingStatus(knowledgeFile.id, 'processing');

      try {
        // Generate summary
        const summary = await this.generateSummary(data.content);

        // Create chunks
        const chunks = await this.createChunks(
          knowledgeFile.id,
          data.content,
          data.metadata || {},
          chunkingOptions
        );

        // Generate embeddings for chunks
        await this.generateChunkEmbeddings(chunks);

        // Update file with completion status
        await this.updateKnowledgeFile(knowledgeFile.id, {
          processing_status: 'completed',
          chunk_count: chunks.length,
          summary
        });

        const result = await this.getKnowledgeFile(knowledgeFile.id);
        if (!result) throw new Error('Failed to retrieve knowledge file');
        return result;
      } catch (error) {
        // Update status to failed
        await this.updateProcessingStatus(knowledgeFile.id, 'failed');
        throw error;
      }
    } catch (error) {
      console.error('KnowledgeProcessingService.processFile error:', error);
      throw error;
    }
  }

  /**
   * Create knowledge file record
   */
  private static async createKnowledgeFile(data: ProcessFileData): Promise<KnowledgeFile> {
    try {
      const { data: knowledgeFile, error } = await supabase
        .from('knowledge_files')
        .insert({
          project_id: data.project_id,
          title: data.title,
          content: data.content,
          file_type: data.file_type,
          file_size: data.file_size,
          processing_status: 'pending',
          chunk_count: 0,
          embedding_model: 'gemini-embedding-001',
          embedding_dimensions: 3072, // Updated from 1536
          tags: data.tags || [],
          summary: null,
          last_accessed_at: null,
          created_by: (await supabase.auth.getUser()).data.user?.id || ''
        })
        .select()
        .single();

      if (error) {
        console.error('KnowledgeProcessingService.createKnowledgeFile error:', error);
        throw new Error(`Failed to create knowledge file: ${error.message}`);
      }

      return knowledgeFile as KnowledgeFile;
    } catch (error) {
      console.error('KnowledgeProcessingService.createKnowledgeFile error:', error);
      throw error;
    }
  }

  /**
   * Create chunks from content
   */
  private static async createChunks(
    knowledgeFileId: string,
    content: string,
    metadata: Record<string, any>,
    options: ChunkingOptions = {}
  ): Promise<KnowledgeChunk[]> {
    try {
      const chunkSize = Math.min(options.chunkSize || this.DEFAULT_CHUNK_SIZE, this.MAX_CHUNK_SIZE);
      const chunkOverlap = options.chunkOverlap || this.DEFAULT_CHUNK_OVERLAP;
      const minChunkSize = options.minChunkSize || this.MIN_CHUNK_SIZE;

      // Split content into chunks
      const chunks = this.splitIntoChunks(content, chunkSize, chunkOverlap, minChunkSize);

      // Create chunk records
      const chunkRecords: KnowledgeChunk[] = [];

      for (let i = 0; i < chunks.length; i++) {
        const chunkData = {
          knowledge_file_id: knowledgeFileId,
          chunk_index: i,
          content: chunks[i],
          metadata: {
            ...metadata,
            chunk_size: chunks[i].length,
            chunk_position: i,
            total_chunks: chunks.length
          }
        };

        const { data: chunk, error } = await supabase
          .from('knowledge_chunks')
          .insert(chunkData)
          .select()
          .single();

        if (error) {
          console.error('KnowledgeProcessingService.createChunks error:', error);
          throw new Error(`Failed to create chunk ${i}: ${error.message}`);
        }

        chunkRecords.push({
          ...chunk,
          embedding: null // Will be populated later
        });
      }

      return chunkRecords;
    } catch (error) {
      console.error('KnowledgeProcessingService.createChunks error:', error);
      throw error;
    }
  }

  /**
   * Generate embeddings for chunks
   */
  private static async generateChunkEmbeddings(chunks: KnowledgeChunk[]): Promise<void> {
    try {
      for (const chunk of chunks) {
        try {
          // Generate dual-track embeddings
          const embeddingResult = await EmbeddingService.generateChunkEmbedding(
            chunk.content,
            chunk.metadata || {}
          );

          // Store BOTH embeddings
          const { error } = await supabase
            .from('knowledge_chunks')
            .update({
              embedding: JSON.stringify(embeddingResult.embedding),        // 3072-dim
              embedding_small: JSON.stringify(embeddingResult.embeddingSmall), // 1024-dim
              updated_at: new Date().toISOString()
            })
            .eq('id', chunk.id);

          if (error) {
            console.error('KnowledgeProcessingService.generateChunkEmbeddings error:', error);
            throw new Error(`Failed to update chunk embedding: ${error.message}`);
          }
        } catch (error) {
          console.error(`Failed to generate embedding for chunk ${chunk.chunk_index}:`, error);
          // Continue with other chunks
        }
      }
    } catch (error) {
      console.error('KnowledgeProcessingService.generateChunkEmbeddings error:', error);
      throw error;
    }
  }

  /**
   * Split content into chunks
   */
  private static splitIntoChunks(
    content: string,
    chunkSize: number,
    chunkOverlap: number,
    minChunkSize: number
  ): string[] {
    const chunks: string[] = [];
    let start = 0;

    while (start < content.length) {
      let end = Math.min(start + chunkSize, content.length);

      // Try to break at sentence boundary
      if (end < content.length) {
        const lastSentenceEnd = content.lastIndexOf('.', end);
        const lastNewline = content.lastIndexOf('\n', end);
        const breakPoint = Math.max(lastSentenceEnd, lastNewline);

        if (breakPoint > start + minChunkSize) {
          end = breakPoint + 1;
        }
      }

      const chunk = content.slice(start, end).trim();
      if (chunk.length >= minChunkSize) {
        chunks.push(chunk);
      }

      start = end - chunkOverlap;
      if (start >= content.length) break;
    }

      return chunks;
  }

  /**
   * Generate summary for content
   */
  private static async generateSummary(content: string): Promise<string> {
    try {
      // For now, create a simple summary
      // TODO: Use AI to generate better summaries
      const words = content.split(/\s+/);
      const summary = words.slice(0, 50).join(' ');
      return summary.length < content.length ? summary + '...' : summary;
    } catch (error) {
      console.error('KnowledgeProcessingService.generateSummary error:', error);
      return content.slice(0, 200) + '...';
    }
  }

  /**
   * Update processing status
   */
  private static async updateProcessingStatus(
    knowledgeFileId: string,
    status: 'pending' | 'processing' | 'completed' | 'failed'
  ): Promise<void> {
    try {
      const { error } = await supabase
        .from('knowledge_files')
        .update({
          processing_status: status,
          updated_at: new Date().toISOString()
        })
        .eq('id', knowledgeFileId);

      if (error) {
        console.error('KnowledgeProcessingService.updateProcessingStatus error:', error);
        throw new Error(`Failed to update processing status: ${error.message}`);
      }
    } catch (error) {
      console.error('KnowledgeProcessingService.updateProcessingStatus error:', error);
      throw error;
    }
  }

  /**
   * Update knowledge file
   */
  private static async updateKnowledgeFile(
    knowledgeFileId: string,
    updates: any
  ): Promise<void> {
    try {
      const { error } = await supabase
        .from('knowledge_files')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', knowledgeFileId);

      if (error) {
        console.error('KnowledgeProcessingService.updateKnowledgeFile error:', error);
        throw new Error(`Failed to update knowledge file: ${error.message}`);
      }
    } catch (error) {
      console.error('KnowledgeProcessingService.updateKnowledgeFile error:', error);
      throw error;
    }
  }

  /**
   * Get knowledge file by ID
   */
  static async getKnowledgeFile(knowledgeFileId: string): Promise<KnowledgeFile | null> {
    try {
      const { data: knowledgeFile, error } = await supabase
        .from('knowledge_files')
        .select('*')
        .eq('id', knowledgeFileId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null;
        }
        console.error('KnowledgeProcessingService.getKnowledgeFile error:', error);
        throw new Error(`Failed to get knowledge file: ${error.message}`);
      }

      return knowledgeFile as KnowledgeFile;
    } catch (error) {
      console.error('KnowledgeProcessingService.getKnowledgeFile error:', error);
      throw error;
    }
  }

  /**
   * Get knowledge files for a project
   */
  static async getProjectKnowledgeFiles(projectId: string): Promise<KnowledgeFile[]> {
    try {
      const { data: knowledgeFiles, error } = await supabase
        .from('knowledge_files')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('KnowledgeProcessingService.getProjectKnowledgeFiles error:', error);
        throw new Error(`Failed to get project knowledge files: ${error.message}`);
      }

      return (knowledgeFiles || []) as KnowledgeFile[];
    } catch (error) {
      console.error('KnowledgeProcessingService.getProjectKnowledgeFiles error:', error);
      throw error;
    }
  }

  /**
   * Delete knowledge file and all its chunks (legacy method)
   */
  static async deleteKnowledgeFileLegacy(knowledgeFileId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('knowledge_files')
        .delete()
        .eq('id', knowledgeFileId);

      if (error) {
        console.error('KnowledgeProcessingService.deleteKnowledgeFileLegacy error:', error);
        throw new Error(`Failed to delete knowledge file: ${error.message}`);
      }
    } catch (error) {
      console.error('KnowledgeProcessingService.deleteKnowledgeFileLegacy error:', error);
      throw error;
    }
  }

  /**
   * Search knowledge chunks using vector similarity
   */
  static async searchKnowledgeChunks(
    query: string,
    projectId: string,
    options: {
      similarityThreshold?: number;
      maxResults?: number;
      fileTypes?: string[];
      tags?: string[];
    } = {}
  ): Promise<KnowledgeChunk[]> {
    try {
      // Generate query embedding
      const queryEmbedding = await EmbeddingService.generateEmbedding(query);

      // Use database function for vector search
      const { data, error } = await supabase
        .rpc('search_knowledge_chunks', {
          query_embedding: JSON.stringify(queryEmbedding.embedding),
          project_id_param: projectId,
          similarity_threshold: options.similarityThreshold || 0.7,
          max_results: options.maxResults || 10
        });

      if (error) {
        console.error('KnowledgeProcessingService.searchKnowledgeChunks error:', error);
        throw new Error(`Failed to search knowledge chunks: ${error.message}`);
      }

      // Get full chunk data
      const chunkIds = data.map((item: any) => item.chunk_id);
      const { data: chunks, error: chunksError } = await supabase
        .from('knowledge_chunks')
        .select('*')
        .in('id', chunkIds);

      if (chunksError) {
        console.error('KnowledgeProcessingService.searchKnowledgeChunks chunks error:', chunksError);
        throw new Error(`Failed to get chunk details: ${chunksError.message}`);
      }

      return chunks || [];
    } catch (error) {
      console.error('KnowledgeProcessingService.searchKnowledgeChunks error:', error);
      throw error;
    }
  }

  /**
   * Enhanced file processing with AI analysis and smart merging
   */
  static async processFileWithAnalysis(
    file: File,
    projectId: string,
    options: ProcessFileOptions = {}
  ): Promise<KnowledgeFile> {
    try {
      console.log('KnowledgeProcessingService.processFile: Processing file', file.name);

      // Step 1: Extract content based on file type
      const content = await this.extractFileContent(file);
      options.onProgress?.(20);

      // Step 2: Analyze content for relevance and merging opportunities
      let analysis: FileAnalysisResult | null = null;
      if (options.analyzeRelevance !== false) {
        analysis = await this.analyzeFileContent(content, projectId);
        options.onProgress?.(40);
      }

      // Step 3: Check for existing similar content
      const similarFiles = await this.findSimilarKnowledgeFiles(content, projectId);
      options.onProgress?.(60);

      // Step 4: Determine if we should merge or create new file
      let shouldMerge = false;
      let mergeTargetId: string | null = null;

      if (analysis && similarFiles.length > 0) {
        const bestMatch = similarFiles[0];
        if (bestMatch.relevanceScore > 0.7) {
          shouldMerge = true;
          mergeTargetId = bestMatch.fileId;
        }
      }

      // Step 5: Create or update knowledge file
      let knowledgeFile: KnowledgeFile;

      if (shouldMerge && mergeTargetId) {
        console.log('KnowledgeProcessingService.processFile: Merging with existing file', mergeTargetId);
        knowledgeFile = await this.mergeWithExistingFile(mergeTargetId, content, analysis);
      } else {
        console.log('KnowledgeProcessingService.processFile: Creating new knowledge file');
        knowledgeFile = await this.createKnowledgeFile({
          project_id: projectId,
          title: this.generateFileTitle(file.name, analysis),
          content: this.convertToMarkdown(content, file.type),
          file_type: file.type,
          file_size: file.size,
          tags: analysis?.extractedTags || [],
          metadata: {
            originalFileName: file.name,
            knowledgeType: analysis?.knowledgeType || 'other',
            relevanceScore: analysis?.relevanceScore || 0,
            processingTimestamp: new Date().toISOString()
          }
        });
      }

      options.onProgress?.(80);

      // Step 6: Process chunks and embeddings
      await this.processFileChunks(knowledgeFile.id, knowledgeFile.content);
      options.onProgress?.(100);

      console.log('KnowledgeProcessingService.processFile: File processed successfully', knowledgeFile.id);
      return knowledgeFile;

    } catch (error) {
      console.error('KnowledgeProcessingService.processFile error:', error);
      throw error;
    }
  }

  /**
   * Extract content from different file types
   */
  private static async extractFileContent(file: File): Promise<string> {
    const fileType = file.type;

    if (fileType.startsWith('text/')) {
      return await file.text();
    } else if (fileType === 'application/pdf') {
      // TODO: Implement PDF text extraction
      return `[PDF Content: ${file.name}]\n\nThis PDF file needs to be processed for text extraction.`;
    } else if (fileType.startsWith('image/')) {
      // TODO: Implement image OCR and analysis
      return `[Image: ${file.name}]\n\nThis image file needs to be processed for content extraction.`;
    } else {
      throw new Error(`Unsupported file type: ${fileType}`);
    }
  }

  /**
   * Analyze file content for relevance and merging opportunities
   */
  private static async analyzeFileContent(content: string, projectId: string): Promise<FileAnalysisResult> {
    try {
      // TODO: Implement AI-powered content analysis using Synapse agent
      // For now, return a basic analysis
      return {
        relevanceScore: 0.5,
        suggestedMerges: [],
        contentSummary: content.substring(0, 200) + '...',
        extractedTags: this.extractBasicTags(content),
        knowledgeType: this.determineKnowledgeType(content)
      };
    } catch (error) {
      console.error('KnowledgeProcessingService.analyzeFileContent error:', error);
      return {
        relevanceScore: 0,
        suggestedMerges: [],
        contentSummary: content.substring(0, 200) + '...',
        extractedTags: [],
        knowledgeType: 'other'
      };
    }
  }

  /**
   * Find similar knowledge files in the project
   */
  private static async findSimilarKnowledgeFiles(content: string, projectId: string): Promise<Array<{fileId: string, relevanceScore: number}>> {
    try {
      // TODO: Implement semantic similarity search using embeddings
      // For now, return empty array
      return [];
    } catch (error) {
      console.error('KnowledgeProcessingService.findSimilarKnowledgeFiles error:', error);
      return [];
    }
  }

  /**
   * Merge content with existing knowledge file
   */
  private static async mergeWithExistingFile(fileId: string, newContent: string, analysis: FileAnalysisResult | null): Promise<KnowledgeFile> {
    try {
      const existingFile = await this.getKnowledgeFile(fileId);
      if (!existingFile) {
        throw new Error('Existing file not found');
      }

      // TODO: Implement smart merging logic
      const mergedContent = `${existingFile.content}\n\n---\n\n## New Content\n\n${newContent}`;

      const { data: updatedFile, error } = await supabase
        .from('knowledge_files')
        .update({
          content: mergedContent,
          updated_at: new Date().toISOString(),
          metadata: {
            ...existingFile.metadata,
            mergedAt: new Date().toISOString(),
            mergeAnalysis: analysis
          }
        })
        .eq('id', fileId)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to merge file: ${error.message}`);
      }

      return updatedFile as KnowledgeFile;
    } catch (error) {
      console.error('KnowledgeProcessingService.mergeWithExistingFile error:', error);
      throw error;
    }
  }

  /**
   * Convert content to structured Markdown
   */
  private static convertToMarkdown(content: string, fileType: string): string {
    if (fileType === 'text/markdown') {
      return content;
    }

    // Convert plain text to Markdown
    const lines = content.split('\n');
    let markdown = '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.length === 0) {
        markdown += '\n';
      } else if (trimmed.match(/^#{1,6}\s/)) {
        // Already a header
        markdown += line + '\n';
      } else if (trimmed.match(/^\d+\.\s/)) {
        // Numbered list
        markdown += line + '\n';
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        // Bullet list
        markdown += line + '\n';
      } else if (trimmed.length > 50) {
        // Regular paragraph
        markdown += line + '\n';
      } else {
        // Short line, might be a header
        markdown += `## ${line}\n`;
      }
    }

    return markdown;
  }

  /**
   * Generate a meaningful title for the file
   */
  private static generateFileTitle(fileName: string, analysis: FileAnalysisResult | null): string {
    const baseName = fileName.replace(/\.[^/.]+$/, '');

    if (analysis?.knowledgeType) {
      const typePrefix = analysis.knowledgeType.charAt(0).toUpperCase() + analysis.knowledgeType.slice(1);
      return `${typePrefix}: ${baseName}`;
    }

    return baseName;
  }

  /**
   * Extract basic tags from content
   */
  private static extractBasicTags(content: string): string[] {
    const tags: string[] = [];
    const words = content.toLowerCase().match(/\b\w{4,}\b/g) || [];
    const wordCount: Record<string, number> = {};

    words.forEach(word => {
      wordCount[word] = (wordCount[word] || 0) + 1;
    });

    // Get most frequent words as tags
    Object.entries(wordCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .forEach(([word]) => {
        if (word.length > 3) {
          tags.push(word);
        }
      });

    return tags;
  }

  /**
   * Determine knowledge type from content
   */
  private static determineKnowledgeType(content: string): 'technical' | 'process' | 'reference' | 'tutorial' | 'other' {
    const lowerContent = content.toLowerCase();

    if (lowerContent.includes('how to') || lowerContent.includes('tutorial') || lowerContent.includes('guide')) {
      return 'tutorial';
    } else if (lowerContent.includes('process') || lowerContent.includes('workflow') || lowerContent.includes('procedure')) {
      return 'process';
    } else if (lowerContent.includes('api') || lowerContent.includes('code') || lowerContent.includes('technical')) {
      return 'technical';
    } else if (lowerContent.includes('reference') || lowerContent.includes('documentation') || lowerContent.includes('specification')) {
      return 'reference';
    }

    return 'other';
  }

  /**
   * Delete a knowledge file and all its related data
   * This will cascade delete:
   * - All knowledge chunks
   * - All vector embeddings
   * - All agent knowledge access records
   * - All synapse suggestions referencing this file
   */
  static async deleteKnowledgeFile(knowledgeFileId: string): Promise<void> {
    try {
      console.log('KnowledgeProcessingService.deleteKnowledgeFile: Starting deletion for', knowledgeFileId);

      // First, get the file info for logging
      const { data: fileData, error: fetchError } = await supabase
        .from('knowledge_files')
        .select('id, title, project_id, chunk_count')
        .eq('id', knowledgeFileId)
        .single();

      if (fetchError) {
        console.error('KnowledgeProcessingService.deleteKnowledgeFile: Error fetching file data:', fetchError);
        throw new Error(`Failed to fetch knowledge file: ${fetchError.message}`);
      }

      console.log('KnowledgeProcessingService.deleteKnowledgeFile: Deleting file:', {
        id: fileData.id,
        title: fileData.title,
        project_id: fileData.project_id,
        chunk_count: fileData.chunk_count
      });

      // Delete the knowledge file (this will cascade delete chunks and embeddings)
      const { error: deleteError } = await supabase
        .from('knowledge_files')
        .delete()
        .eq('id', knowledgeFileId);

      if (deleteError) {
        console.error('KnowledgeProcessingService.deleteKnowledgeFile: Error deleting file:', deleteError);
        throw new Error(`Failed to delete knowledge file: ${deleteError.message}`);
      }

      console.log('KnowledgeProcessingService.deleteKnowledgeFile: Successfully deleted knowledge file and all related data');

      // Note: The following deletions are handled by CASCADE constraints:
      // - knowledge_chunks (CASCADE DELETE)
      // - agent_knowledge_access (CASCADE DELETE)
      // - synapse_suggestions (CASCADE DELETE)
      // - Vector embeddings are stored in knowledge_chunks, so they're also deleted

    } catch (error) {
      console.error('KnowledgeProcessingService.deleteKnowledgeFile: Error:', error);
      throw error;
    }
  }

  /**
   * Update knowledge file content
   */
  static async updateKnowledgeFileContent(knowledgeFileId: string, newContent: string): Promise<void> {
    try {
      console.log('KnowledgeProcessingService.updateKnowledgeFileContent: Updating content for', knowledgeFileId);

      const { error } = await supabase
        .from('knowledge_files')
        .update({
          content: newContent,
          updated_at: new Date().toISOString()
        })
        .eq('id', knowledgeFileId);

      if (error) {
        console.error('KnowledgeProcessingService.updateKnowledgeFileContent: Error updating content:', error);
        throw new Error(`Failed to update knowledge file content: ${error.message}`);
      }

      console.log('KnowledgeProcessingService.updateKnowledgeFileContent: Successfully updated content');
    } catch (error) {
      console.error('KnowledgeProcessingService.updateKnowledgeFileContent: Error:', error);
      throw error;
    }
  }

  /**
   * Handle file change (placeholder for future implementation)
   */
  static async handleFileChange(knowledgeFileId: string, changeData: any): Promise<void> {
    try {
      console.log('KnowledgeProcessingService.handleFileChange: Handling change for', knowledgeFileId);
      // TODO: Implement file change management
      // This would trigger chunk regeneration, version tracking, etc.
      console.log('KnowledgeProcessingService.handleFileChange: Change handled (placeholder)');
    } catch (error) {
      console.error('KnowledgeProcessingService.handleFileChange: Error:', error);
      throw error;
    }
  }

  /**
   * Delete multiple knowledge files
   */
  static async deleteKnowledgeFiles(knowledgeFileIds: string[]): Promise<void> {
    try {
      console.log('KnowledgeProcessingService.deleteKnowledgeFiles: Starting batch deletion for', knowledgeFileIds.length, 'files');

      const { error: deleteError } = await supabase
        .from('knowledge_files')
        .delete()
        .in('id', knowledgeFileIds);

      if (deleteError) {
        console.error('KnowledgeProcessingService.deleteKnowledgeFiles: Error deleting files:', deleteError);
        throw new Error(`Failed to delete knowledge files: ${deleteError.message}`);
      }

      console.log('KnowledgeProcessingService.deleteKnowledgeFiles: Successfully deleted', knowledgeFileIds.length, 'knowledge files and all related data');

    } catch (error) {
      console.error('KnowledgeProcessingService.deleteKnowledgeFiles: Error:', error);
      throw error;
    }
  }

  /**
   * Get knowledge file deletion impact analysis
   * Returns information about what will be deleted
   */
  static async getDeletionImpact(knowledgeFileId: string): Promise<{
    file: KnowledgeFile;
    chunkCount: number;
    agentAccessCount: number;
    synapseSuggestionsCount: number;
  }> {
    try {
      // Get the knowledge file
      const { data: file, error: fileError } = await supabase
        .from('knowledge_files')
        .select('*')
        .eq('id', knowledgeFileId)
        .single();

      if (fileError) {
        throw new Error(`Failed to fetch knowledge file: ${fileError.message}`);
      }

      // Get chunk count
      const { count: chunkCount, error: chunkError } = await supabase
        .from('knowledge_chunks')
        .select('*', { count: 'exact', head: true })
        .eq('knowledge_file_id', knowledgeFileId);

      if (chunkError) {
        console.warn('KnowledgeProcessingService.getDeletionImpact: Error counting chunks:', chunkError);
      }

      // Get agent access count
      const { count: agentAccessCount, error: agentError } = await supabase
        .from('agent_knowledge_access')
        .select('*', { count: 'exact', head: true })
        .eq('knowledge_file_id', knowledgeFileId);

      if (agentError) {
        console.warn('KnowledgeProcessingService.getDeletionImpact: Error counting agent access:', agentError);
      }

      // Get synapse suggestions count
      const { count: synapseSuggestionsCount, error: synapseError } = await supabase
        .from('synapse_suggestions')
        .select('*', { count: 'exact', head: true })
        .eq('target_file_id', knowledgeFileId);

      if (synapseError) {
        console.warn('KnowledgeProcessingService.getDeletionImpact: Error counting synapse suggestions:', synapseError);
      }

      return {
        file: file as KnowledgeFile,
        chunkCount: chunkCount || 0,
        agentAccessCount: agentAccessCount || 0,
        synapseSuggestionsCount: synapseSuggestionsCount || 0
      };

    } catch (error) {
      console.error('KnowledgeProcessingService.getDeletionImpact: Error:', error);
      throw error;
    }
  }

  /**
   * Regenerate chunks for a knowledge file using generate-chunks-stream Edge Function
   */
  static async regenerateChunks(knowledgeFileId: string): Promise<void> {
    try {
      console.log('KnowledgeProcessingService.regenerateChunks: Starting regeneration for', knowledgeFileId);

      // Get the knowledge file
      const { data: file, error: fileError } = await supabase
        .from('knowledge_files')
        .select('*')
        .eq('id', knowledgeFileId)
        .single();

      if (fileError || !file) {
        throw new Error(`Failed to fetch knowledge file: ${fileError?.message || 'File not found'}`);
      }

      // Update file status to processing
      await supabase
        .from('knowledge_files')
        .update({
          processing_status: 'processing',
          chunk_count: 0
        })
        .eq('id', knowledgeFileId);

      // Call the new regenerate-chunks Edge Function
      console.log('Calling regenerate-chunks Edge Function...');

      const { data: processResult, error: processError } = await supabase.functions.invoke('regenerate-chunks', {
        body: {
          knowledgeFileId: knowledgeFileId
        }
      });

      if (processError) {
        throw new Error(`Edge Function error: ${processError.message}`);
      }

      if (!processResult || !processResult.success) {
        throw new Error(`Edge Function failed: ${processResult?.error || 'Unknown error'}`);
      }

      console.log('KnowledgeProcessingService.regenerateChunks: Successfully regenerated chunks');

    } catch (error) {
      console.error('KnowledgeProcessingService.regenerateChunks: Error:', error);

      // Mark file as failed
      await supabase
        .from('knowledge_files')
        .update({ processing_status: 'failed' })
        .eq('id', knowledgeFileId);

      throw error;
    }
  }

  /**
   * Generate file hash for deduplication
   */
  private static async generateFileHash(content: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(content);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
}
