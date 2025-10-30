/**
 * Embedding Service
 * Handles text embedding generation using gemini-embedding-001
 */

import { ApiKeyService } from './ApiKeyService';

export interface EmbeddingResult {
  embedding: number[];
  embeddingSmall: number[];
  dimensions: number;
  model: string;
  tokenCount: number;
}

export interface EmbeddingOptions {
  model?: 'gemini-embedding-001';
  dimensions?: 768 | 1536 | 3072;
  batchSize?: number;
}

export class EmbeddingService {
  private static readonly DEFAULT_MODEL = 'gemini-embedding-001';
  private static readonly DEFAULT_DIMENSIONS = 3072;
  private static readonly MAX_BATCH_SIZE = 100;
  private static readonly MAX_TEXT_LENGTH = 8000; // tokens

  /**
   * Generate embedding for a single text
   */
  static async generateEmbedding(
    text: string,
    options: EmbeddingOptions = {}
  ): Promise<EmbeddingResult> {
    try {
      const model = options.model || this.DEFAULT_MODEL;

      // Validate text length
      if (text.length > this.MAX_TEXT_LENGTH * 4) { // Rough token estimation
        throw new Error(`Text too long. Maximum ${this.MAX_TEXT_LENGTH} tokens allowed.`);
      }

      // Get API key
      const apiKey = await ApiKeyService.getDefaultGeminiKey();
      if (!apiKey) {
        throw new Error('No Gemini API key available');
      }

      // Always generate full 3072-dim embedding
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: `models/${model}`,
            content: { parts: [{ text: text.trim() }] },
            taskType: 'RETRIEVAL_DOCUMENT',
            outputDimensionality: 3072 // Explicitly request full dimensions
          })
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

      const fullEmbedding = data.embedding.values; // 3072-dim

      // Derive small embedding (first 1024 dimensions)
      const smallEmbedding = fullEmbedding.slice(0, 1024);

      return {
        embedding: fullEmbedding,
        embeddingSmall: smallEmbedding, // NEW: Return both
        dimensions: fullEmbedding.length,
        model,
        tokenCount: this.estimateTokenCount(text)
      };
    } catch (error) {
      console.error('EmbeddingService.generateEmbedding error:', error);
      throw error;
    }
  }

  /**
   * Generate embeddings for multiple texts (batch processing)
   */
  static async generateEmbeddings(
    texts: string[],
    options: EmbeddingOptions = {}
  ): Promise<EmbeddingResult[]> {
    try {
      const batchSize = 10; // Gemini can handle ~10 concurrent requests
      const results: EmbeddingResult[] = [];

      // Process in parallel batches
      for (let i = 0; i < texts.length; i += batchSize) {
        const batch = texts.slice(i, i + batchSize);

        // Parallel execution within batch
        const batchPromises = batch.map(text =>
          this.generateEmbedding(text, options)
            .catch(err => {
              console.error('Batch embedding error:', err);
              return null;
            })
        );

        const batchResults = await Promise.all(batchPromises);
        results.push(...batchResults.filter(r => r !== null) as EmbeddingResult[]);
      }

      return results;
    } catch (error) {
      console.error('EmbeddingService.generateEmbeddings error:', error);
      throw error;
    }
  }

  /**
   * Generate embedding for a knowledge chunk
   */
  static async generateChunkEmbedding(
    content: string,
    metadata: Record<string, any> = {},
    options: EmbeddingOptions = {}
  ): Promise<EmbeddingResult> {
    try {
      // Preprocess content for better embedding
      const processedContent = this.preprocessContent(content, metadata);

      return await this.generateEmbedding(processedContent, options);
    } catch (error) {
      console.error('EmbeddingService.generateChunkEmbedding error:', error);
      throw error;
    }
  }

  /**
   * Calculate similarity between two embeddings
   */
  static calculateSimilarity(embedding1: number[], embedding2: number[]): number {
    if (embedding1.length !== embedding2.length) {
      throw new Error('Embeddings must have the same dimensions');
    }

    // Calculate cosine similarity
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i];
      norm1 += embedding1[i] * embedding1[i];
      norm2 += embedding2[i] * embedding2[i];
    }

    norm1 = Math.sqrt(norm1);
    norm2 = Math.sqrt(norm2);

    if (norm1 === 0 || norm2 === 0) {
      return 0;
    }

    return dotProduct / (norm1 * norm2);
  }

  /**
   * Preprocess content for better embedding quality
   */
  private static preprocessContent(content: string, metadata: Record<string, any>): string {
    // Remove extra whitespace
    let processed = content.replace(/\s+/g, ' ').trim();

    // Add metadata context if available
    if (metadata.title) {
      processed = `Title: ${metadata.title}\n\n${processed}`;
    }

    if (metadata.file_type) {
      processed = `Type: ${metadata.file_type}\n\n${processed}`;
    }

    if (metadata.tags && Array.isArray(metadata.tags)) {
      processed = `Tags: ${metadata.tags.join(', ')}\n\n${processed}`;
    }

    return processed;
  }

  /**
   * Estimate token count for text
   */
  private static estimateTokenCount(text: string): number {
    // Rough estimation: 1 token ≈ 4 characters for English text
    return Math.ceil(text.length / 4);
  }

  /**
   * Validate embedding dimensions
   */
  static validateEmbeddingDimensions(embedding: number[], expectedDimensions: number): boolean {
    return embedding.length === expectedDimensions;
  }

  /**
   * Normalize embedding vector
   */
  static normalizeEmbedding(embedding: number[]): number[] {
    const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
    if (magnitude === 0) return embedding;
    return embedding.map(val => val / magnitude);
  }

  /**
   * Get embedding model info
   */
  static getModelInfo(model: string = this.DEFAULT_MODEL): {
    name: string;
    maxDimensions: number;
    maxTokens: number;
    supportedDimensions: number[];
  } {
    const models = {
      'gemini-embedding-001': {
        name: 'Gemini Embedding 001',
        maxDimensions: 3072,
        maxTokens: 8000,
        supportedDimensions: [768, 1536, 3072]
      }
    };

    return models[model as keyof typeof models] || models['gemini-embedding-001'];
  }

  /**
   * Test embedding service connectivity
   */
  static async testConnection(): Promise<boolean> {
    try {
      const testText = "This is a test embedding.";
      await this.generateEmbedding(testText);
      return true;
    } catch (error) {
      console.error('EmbeddingService.testConnection error:', error);
      return false;
    }
  }
}

