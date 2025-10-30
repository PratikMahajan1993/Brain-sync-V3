/**
 * QueryBotService - AI-powered query generation for RAG testing
 * Uses project knowledge base to create relevant, context-aware test queries
 */

import type { QueryGenerationOptions, QueryGenerationResult } from '../types/query-bot';
import { StreamingAIService } from './StreamingAIService';
import { supabase } from './supabase';

// Generate embedding for query goal using Gemini embedding model
async function generateQueryEmbedding(query: string): Promise<number[]> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key not found');
  }

  const requestBody = {
    model: 'models/gemini-embedding-001',
    content: { parts: [{ text: query.trim() }] },
    taskType: 'RETRIEVAL_QUERY' as const,
    outputDimensionality: 3072 // Request full 3072-dimensional embedding
  };

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${apiKey}`,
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

export class QueryBotService {
  /**
   * Generate a test query based on user's goal
   * Uses advanced hybrid search to gather context from project knowledge
   */
  static async generateQueryWithStreaming(
    options: QueryGenerationOptions,
    onChunk: (chunk: string) => void,
    onComplete: (result: QueryGenerationResult) => void,
    onError: (error: Error) => void
  ): Promise<void> {
    const startTime = performance.now();

    try {
      // Step 1: Get relevant context using advanced hybrid search
      const contextResult = await this.getRelevantContext(
        options.goal,
        options.projectId,
        options.annK || 100,
        options.contextChunks || 15
      );

      if (contextResult.chunks.length === 0) {
        throw new Error('No relevant context found in knowledge base. Please add knowledge files first.');
      }

      // Step 2: Build specialized prompt for query generation
      const prompt = this.buildQueryGenerationPrompt(
        options.goal,
        contextResult.context,
        contextResult.chunks
      );

      // Step 3: Stream AI response
      let fullQuery = '';

      await StreamingAIService.streamText(
        prompt,
        (chunk) => {
          fullQuery += chunk;
          onChunk(chunk);
        },
        (complete) => {
          const generationTime = performance.now() - startTime;

          // Calculate average scores
          const avgSemantic = contextResult.chunks.reduce(
            (sum, c) => sum + (c.semantic_score || 0),
            0
          ) / contextResult.chunks.length;

          const avgKeyword = contextResult.chunks.reduce(
            (sum, c) => sum + (c.keyword_score || 0),
            0
          ) / contextResult.chunks.length;

          const result: QueryGenerationResult = {
            query: complete.trim(),
            context: contextResult.context,
            chunks: contextResult.chunks,
            metadata: {
              chunksUsed: contextResult.chunks.length,
              generationTime,
              avgSemanticScore: avgSemantic,
              avgKeywordScore: avgKeyword
            }
          };

          onComplete(result);
        },
        (error) => {
          onError(error);
        },
        2000 // Max tokens for query generation
      );
    } catch (error) {
      console.error('QueryBotService error:', error);
      onError(error instanceof Error ? error : new Error('Unknown error in query generation'));
    }
  }

  /**
   * Get relevant context from knowledge base using advanced hybrid search
   */
  private static async getRelevantContext(
    goal: string,
    projectId: string,
    annK: number = 100,
    limit: number = 15
  ): Promise<{ context: string; chunks: any[] }> {
    try {
      // Generate embeddings for the goal
      const embedding = await generateQueryEmbedding(goal);
      const embeddingFull = embedding;
      const embeddingSmall = embedding.slice(0, 1024);

      // Call advanced hybrid search
      const { data, error } = await supabase.rpc('search_knowledge_hybrid_advanced', {
        query_text: goal,
        query_embedding_full: embeddingFull,
        query_embedding_small: embeddingSmall,
        project_id_param: projectId,
        semantic_weight: 0.7,
        keyword_weight: 0.2,
        recency_weight: 0.1,
        similarity_threshold: 0.2,
        ann_k: annK,
        final_k: limit
      });

      if (error) {
        console.error('Advanced search error:', error);
        throw new Error(`Search error: ${error.message}`);
      }

      if (!data || data.length === 0) {
        return { context: '', chunks: [] };
      }

      // Format context
      let context = '## Relevant Knowledge Base Content\n\n';
      data.forEach((chunk: any, idx: number) => {
        context += `### Chunk ${idx + 1}: ${chunk.title}\n`;
        context += `**Scores** - Semantic: ${chunk.semantic_score?.toFixed(2) || 'N/A'}, `;
        context += `Keyword: ${chunk.keyword_score?.toFixed(2) || 'N/A'}, `;
        context += `Recency: ${chunk.recency_score?.toFixed(2) || 'N/A'}\n\n`;
        context += `${chunk.content}\n\n`;
        context += '---\n\n';
      });

      return { context, chunks: data };
    } catch (error) {
      console.error('Error getting relevant context:', error);
      throw error;
    }
  }

  /**
   * Build specialized prompt for query generation
   */
  private static buildQueryGenerationPrompt(
    goal: string,
    context: string,
    chunks: any[]
  ): string {
    // Extract distinctive terms from chunks for reference
    const titles = chunks.map(c => c.title).filter(Boolean).slice(0, 5);
    const titleList = titles.length > 0 ? titles.join(', ') : 'N/A';

    return `You are a RAG Testing Query Expert. Your job is to create high-quality test queries that validate RAG (Retrieval-Augmented Generation) system capabilities.

## User's Testing Goal
${goal}

## Available Knowledge Base Content
${context}

## Key Files/Topics Available
${titleList}

## Instructions

Based on the testing goal and the knowledge base content provided, generate ONE specific, testable query that:

1. **Directly Tests the Goal**: The query should clearly test what the user wants to validate (e.g., ANN search, keyword matching, semantic understanding)

2. **Uses Real Content**: Incorporate actual terms, concepts, functions, tables, or topics from the knowledge base above

3. **Is Realistic**: The query should sound like a real user question, not artificial or contrived

4. **Is Challenging**: The query should be sophisticated enough to differentiate between good and poor RAG implementations

5. **Is Measurable**: The query should have clear success criteria (can be answered from the knowledge base)

## Query Design Guidelines

- **For ANN/Semantic Tests**: Use concepts and ideas from the knowledge base, but express them differently (paraphrase, use synonyms)
- **For Keyword Tests**: Use exact technical terms, function names, table names, or identifiers from the knowledge base
- **For Edge Cases**: Combine multiple concepts, use ambiguous phrasing, or ask multi-part questions
- **For Negative Tests**: Ask about topics that are related but not covered in the knowledge base

## Output Format

Generate ONLY the query text. Do NOT include:
- Explanations
- Preambles like "Here's a query..."
- Quotation marks around the query
- Multiple query options

Make it 1-3 sentences maximum. Be concise and direct.

Query:`;
  }

  /**
   * Refine an existing query based on refinement instruction
   */
  static async refineQueryWithStreaming(
    originalQuery: string,
    refinementInstruction: string,
    context: string,
    onChunk: (chunk: string) => void,
    onComplete: (refinedQuery: string) => void,
    onError: (error: Error) => void
  ): Promise<void> {
    const prompt = `You are refining a RAG test query based on user feedback.

## Original Query
${originalQuery}

## Refinement Instruction
${refinementInstruction}

## Knowledge Base Context
${context}

## Instructions
Revise the original query according to the refinement instruction. The refined query should:
1. Maintain the original intent
2. Incorporate the requested changes
3. Still be testable and realistic
4. Use terminology from the knowledge base

Output ONLY the refined query text, nothing else.

Refined Query:`;

    await StreamingAIService.streamText(
      prompt,
      onChunk,
      onComplete,
      onError,
      1500
    );
  }
}

