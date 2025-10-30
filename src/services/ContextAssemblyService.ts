/**
 * Context Assembly Service
 * Handles intelligent context selection and assembly for AI agents
 */

import { PerformanceMonitoringService } from './PerformanceMonitoringService';
import { SearchCacheService } from './SearchCacheService';
import { supabase } from './supabase';

export interface ContextSource {
  type: 'knowledge' | 'conversation' | 'cross_agent' | 'project';
  source_id: string;
  content: string;
  relevance_score: number;
  metadata: Record<string, any>;
}

export interface AssembledContext {
  sources: ContextSource[];
  totalTokens: number;
  maxTokens: number;
  assemblyStrategy: string;
  qualityScore: number;
}

export interface ContextAssemblyOptions {
  maxTokens?: number;
  includeKnowledge?: boolean;
  includeConversation?: boolean;
  includeCrossAgent?: boolean;
  includeProject?: boolean;
  knowledgeLimit?: number;
  conversationLimit?: number;
  crossAgentLimit?: number;
  minRelevanceScore?: number;
  agentType?: 'synapse' | 'other'; // New: Specify agent type for search strategy
}

export class ContextAssemblyService {
  private static readonly DEFAULT_MAX_TOKENS = 4000;
  private static readonly DEFAULT_KNOWLEDGE_LIMIT = 5;
  private static readonly DEFAULT_CONVERSATION_LIMIT = 10;
  private static readonly DEFAULT_CROSS_AGENT_LIMIT = 3;
  private static readonly DEFAULT_MIN_RELEVANCE_SCORE = 0.3; // Lowered from 0.7 to be more inclusive

  /**
   * Assemble context for an AI agent
   */
  static async assembleContext(
    query: string,
    projectId: string,
    agentId: string,
    conversationId: string,
    options: ContextAssemblyOptions = {}
  ): Promise<AssembledContext> {
    try {
      const maxTokens = options.maxTokens || this.DEFAULT_MAX_TOKENS;
      const sources: ContextSource[] = [];
      let totalTokens = 0;

      // 1. Get knowledge context (agent-specific)
      if (options.includeKnowledge !== false) {
        const knowledgeSources = await this.getKnowledgeContext(
          query,
          projectId,
          options.knowledgeLimit || this.DEFAULT_KNOWLEDGE_LIMIT,
          options.minRelevanceScore || this.DEFAULT_MIN_RELEVANCE_SCORE,
          options.agentType || 'other' // Default to chunk-level search
        );

        console.log('Knowledge sources found:', knowledgeSources.length);
        console.log('Knowledge sources:', knowledgeSources);

        sources.push(...knowledgeSources);
        totalTokens += this.calculateTokens(knowledgeSources);
      }

      // 2. Get conversation context
      if (options.includeConversation !== false) {
        const conversationSources = await this.getConversationContext(
          conversationId,
          options.conversationLimit || this.DEFAULT_CONVERSATION_LIMIT
        );
        sources.push(...conversationSources);
        totalTokens += this.calculateTokens(conversationSources);
      }

      // 3. Get cross-agent context
      if (options.includeCrossAgent !== false) {
        const crossAgentSources = await this.getCrossAgentContext(
          agentId,
          projectId,
          options.crossAgentLimit || this.DEFAULT_CROSS_AGENT_LIMIT
        );
        sources.push(...crossAgentSources);
        totalTokens += this.calculateTokens(crossAgentSources);
      }

      // 4. Get project context
      if (options.includeProject !== false) {
        const projectSources = await this.getProjectContext(projectId);
        sources.push(...projectSources);
        totalTokens += this.calculateTokens(projectSources);
      }

      // 5. Optimize context if it exceeds token limit
      const optimizedSources = this.optimizeContext(sources, maxTokens);
      const finalTokens = this.calculateTokens(optimizedSources);

      // 6. Calculate quality score
      const qualityScore = this.calculateQualityScore(optimizedSources, query);

      return {
        sources: optimizedSources,
        totalTokens: finalTokens,
        maxTokens,
        assemblyStrategy: this.determineStrategy(options),
        qualityScore
      };
    } catch (error) {
      console.error('ContextAssemblyService.assembleContext error:', error);
      throw error;
    }
  }

  /**
   * Get knowledge context using agent-specific search strategy
   */
  private static async getKnowledgeContext(
    query: string,
    projectId: string,
    limit: number,
    minRelevanceScore: number,
    agentType: 'synapse' | 'other' = 'other'
  ): Promise<ContextSource[]> {
    try {
      if (agentType === 'synapse') {
        // Synapse Agent: Use file-level search for document categorization
        return await this.getFileLevelKnowledgeContext(query, projectId, limit, minRelevanceScore);
      } else {
        // Other Agents: Use chunk-level search for precise content retrieval
        return await this.getChunkLevelKnowledgeContext(query, projectId, limit, minRelevanceScore);
      }
    } catch (error) {
      console.error('ContextAssemblyService.getKnowledgeContext error:', error);
      return [];
    }
  }

  /**
   * Get file-level knowledge context (for Synapse Agent)
   */
  private static async getFileLevelKnowledgeContext(
    query: string,
    projectId: string,
    limit: number,
    minRelevanceScore: number
  ): Promise<ContextSource[]> {
    try {
      // Generate query embeddings (full and small for ANN)
      const queryEmbedding = await this.generateQueryEmbedding(query);
      const queryEmbeddingSmall = Array.isArray(queryEmbedding) ? queryEmbedding.slice(0, 1024) : queryEmbedding;

      // Use hybrid search for file-level: ANN on small, rerank by full 3072
      const { data, error } = await supabase
        .rpc('search_knowledge_files_hybrid', {
          query_embedding: queryEmbedding,
          query_embedding_small: queryEmbeddingSmall,
          project_id_param: projectId,
          similarity_threshold: minRelevanceScore,
          final_k: limit
        });

      if (error) {
        console.error('File-level search error:', error);
        return [];
      }

      // Get full file data
      const fileIds = data.map((item: any) => item.file_id);
      const { data: files, error: filesError } = await supabase
        .from('knowledge_files')
        .select('*')
        .in('id', fileIds);

      if (filesError) {
        console.error('Error fetching knowledge files:', filesError);
        return [];
      }

      return files.map((file: any) => ({
        type: 'knowledge' as const,
        source_id: file.id,
        content: `# ${file.title}\n\n${file.summary || file.content.substring(0, 500)}...`,
        relevance_score: this.calculateRelevanceScore(query, file.title + ' ' + file.summary),
        metadata: {
          file_id: file.id,
          file_type: 'document',
          search_type: 'file-level',
          tags: file.tags || [],
          created_at: file.created_at
        }
      }));
    } catch (error) {
      console.error('File-level knowledge context error:', error);
      return [];
    }
  }

  /**
   * Get chunk-level knowledge context (for Other Agents)
   */
  private static async getChunkLevelKnowledgeContext(
    query: string,
    projectId: string,
    limit: number,
    minRelevanceScore: number
  ): Promise<ContextSource[]> {
    const timer = PerformanceMonitoringService.startTimer('chunk_level_search');

    try {
      // Check cache first
      const cacheKey = SearchCacheService.getCacheKey(query, projectId, { limit, minRelevanceScore });
      const cachedResult = SearchCacheService.get(cacheKey);

      if (cachedResult) {
        console.log('📦 Cache hit for chunk-level search');
        timer();
        return cachedResult;
      }

      // Generate dual-track query embeddings
      const embeddingResult = await this.generateQueryEmbedding(query);
      const queryEmbeddingSmall = Array.isArray(embeddingResult) ? embeddingResult.slice(0, 1024) : embeddingResult;

          // Use optimized hybrid search (works within pgvector's 2000-dim limit)
          const { data, error } = await supabase
            .rpc('search_knowledge_hybrid_optimized', {
              query_text: query,
              query_embedding_small: queryEmbeddingSmall,
              project_id_param: projectId,
              semantic_weight: 0.6,
              keyword_weight: 0.3,
              recency_weight: 0.1,
              similarity_threshold: minRelevanceScore,
              ann_k: 50,
              final_k: limit
            });

      if (error) {
        console.error('Hybrid search error:', error);
        timer();
        return [];
      }

      const results = data.map((result: any) => ({
        type: 'knowledge' as const,
        source_id: result.chunk_id,
        content: result.content,
        relevance_score: result.combined_score,
        metadata: {
          file_id: result.file_id,
          file_title: result.title,
          search_type: 'hybrid',
          semantic_score: result.semantic_score,
          keyword_score: result.keyword_score,
          recency_score: result.recency_score,
          rank: result.rank
        }
      }));

      // Cache the results
      SearchCacheService.set(cacheKey, results);
      timer();

      return results;
    } catch (error) {
      console.error('Chunk-level knowledge context error:', error);
      timer();
      return [];
    }
  }

  /**
   * Generate query embedding using Gemini Embedding API
   */
  private static async generateQueryEmbedding(query: string): Promise<number[]> {
    try {
      const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (!geminiApiKey) {
        throw new Error('Gemini API key not found');
      }

      const requestBody = {
        model: 'models/gemini-embedding-001',
        content: {
          parts: [{ text: query.trim() }]
        },
        taskType: 'RETRIEVAL_QUERY'
        // Removed title parameter as it's not supported for RETRIEVAL_QUERY
      };

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${geminiApiKey}`,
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

      // Return full 3072 dimensions for consistency with gemini-embedding-001
      return data.embedding.values;
    } catch (error) {
      console.error('Error generating query embedding:', error);
      throw error;
    }
  }

  /**
   * Get conversation context
   */
  private static async getConversationContext(
    conversationId: string,
    limit: number
  ): Promise<ContextSource[]> {
    try {
      const { data, error } = await supabase
        .rpc('get_conversation_context', {
          conversation_id_param: conversationId
        });

      if (error) {
        console.error('ContextAssemblyService.getConversationContext error:', error);
        return [];
      }

      return (Array.isArray(data) ? data : []).map((item: any) => ({
        type: 'conversation' as const,
        source_id: conversationId,
        content: item.context_content,
        relevance_score: 1.0, // Recent conversation is highly relevant
        metadata: {
          context_type: item.context_type,
          priority: item.priority
        }
      }));
    } catch (error) {
      console.error('ContextAssemblyService.getConversationContext error:', error);
      return [];
    }
  }

  /**
   * Get cross-agent context
   */
  private static async getCrossAgentContext(
    currentAgentId: string,
    projectId: string,
    limit: number
  ): Promise<ContextSource[]> {
    try {
      const { data, error } = await supabase
        .rpc('get_cross_agent_insights', {
          current_agent_id: currentAgentId,
          project_id_param: projectId,
          context_types: ['insight', 'constraint', 'requirement', 'decision'],
          max_results: limit
        });

      if (error) {
        console.error('ContextAssemblyService.getCrossAgentContext error:', error);
        return [];
      }

      return (Array.isArray(data) ? data : []).map((item: any) => ({
        type: 'cross_agent' as const,
        source_id: item.reference_id,
        content: item.content,
        relevance_score: item.relevance_score,
        metadata: {
          source_agent: item.source_agent_name,
          reference_type: item.reference_type,
          created_at: item.created_at
        }
      }));
    } catch (error) {
      console.error('ContextAssemblyService.getCrossAgentContext error:', error);
      return [];
    }
  }

  /**
   * Get project context
   */
  private static async getProjectContext(projectId: string): Promise<ContextSource[]> {
    try {
      const { data: project, error } = await supabase
        .from('projects')
        .select('name, description')
        .eq('id', projectId)
        .single();

      if (error) {
        console.error('ContextAssemblyService.getProjectContext error:', error);
        return [];
      }

      const { data: settings, error: settingsError } = await supabase
        .from('project_settings')
        .select('mission_statement, high_level_goals')
        .eq('project_id', projectId)
        .single();

      if (settingsError) {
        console.error('ContextAssemblyService.getProjectContext settings error:', settingsError);
      }

      const sources: ContextSource[] = [];

      if (project) {
        sources.push({
          type: 'project',
          source_id: projectId,
          content: `Project: ${project.name}\nDescription: ${project.description || 'No description'}`,
          relevance_score: 0.8,
          metadata: { type: 'project_info' }
        });
      }

      if (settings) {
        if (settings.mission_statement) {
          sources.push({
            type: 'project',
            source_id: projectId,
            content: `Mission Statement: ${settings.mission_statement}`,
            relevance_score: 0.9,
            metadata: { type: 'mission_statement' }
          });
        }

        if (settings.high_level_goals && settings.high_level_goals.length > 0) {
          sources.push({
            type: 'project',
            source_id: projectId,
            content: `High-Level Goals: ${settings.high_level_goals.join(', ')}`,
            relevance_score: 0.9,
            metadata: { type: 'high_level_goals' }
          });
        }
      }

      return sources;
    } catch (error) {
      console.error('ContextAssemblyService.getProjectContext error:', error);
      return [];
    }
  }

  /**
   * Optimize context to fit within token limit
   */
  private static optimizeContext(sources: ContextSource[], maxTokens: number): ContextSource[] {
    // Sort by relevance score (highest first)
    const sortedSources = [...sources].sort((a, b) => b.relevance_score - a.relevance_score);

    const optimized: ContextSource[] = [];
    let currentTokens = 0;

    for (const source of sortedSources) {
      const sourceTokens = this.estimateTokenCount(source.content);

      if (currentTokens + sourceTokens <= maxTokens) {
        optimized.push(source);
        currentTokens += sourceTokens;
      } else {
        // Try to truncate the source if it's too long
        const remainingTokens = maxTokens - currentTokens;
        if (remainingTokens > 100) { // Only if we have meaningful space left
          const truncatedContent = this.truncateContent(source.content, remainingTokens);
          optimized.push({
            ...source,
            content: truncatedContent
          });
        }
        break;
      }
    }

    return optimized;
  }

  /**
   * Calculate relevance score between query and content
   */
  private static calculateRelevanceScore(query: string, content: string): number {
    // Simple keyword-based relevance scoring
    // TODO: Implement more sophisticated scoring using embeddings
    const queryWords = query.toLowerCase().split(/\s+/);
    const contentWords = content.toLowerCase().split(/\s+/);

    let matches = 0;
    for (const word of queryWords) {
      if (contentWords.includes(word)) {
        matches++;
      }
    }

    return matches / queryWords.length;
  }

  /**
   * Calculate quality score for assembled context
   */
  private static calculateQualityScore(sources: ContextSource[], _query: string): number {
    if (sources.length === 0) return 0;

    const avgRelevance = sources.reduce((sum, source) => sum + source.relevance_score, 0) / sources.length;
    const diversity = new Set(sources.map(s => s.type)).size / 4; // 4 possible types
    const completeness = Math.min(sources.length / 10, 1); // More sources = better completeness

    return (avgRelevance * 0.5) + (diversity * 0.3) + (completeness * 0.2);
  }

  /**
   * Determine assembly strategy used
   */
  private static determineStrategy(options: ContextAssemblyOptions): string {
    const strategies = [];
    if (options.includeKnowledge !== false) strategies.push('knowledge');
    if (options.includeConversation !== false) strategies.push('conversation');
    if (options.includeCrossAgent !== false) strategies.push('cross_agent');
    if (options.includeProject !== false) strategies.push('project');

    return strategies.join('+');
  }

  /**
   * Calculate total tokens for sources
   */
  private static calculateTokens(sources: ContextSource[]): number {
    return sources.reduce((total, source) => total + this.estimateTokenCount(source.content), 0);
  }

  /**
   * Estimate token count for text
   */
  private static estimateTokenCount(text: string): number {
    return Math.ceil(text.length / 4); // Rough estimation
  }

  /**
   * Truncate content to fit within token limit
   */
  private static truncateContent(content: string, maxTokens: number): string {
    const maxChars = maxTokens * 4; // Rough estimation
    if (content.length <= maxChars) return content;

    const truncated = content.slice(0, maxChars);
    const lastSentence = truncated.lastIndexOf('.');

    if (lastSentence > maxChars * 0.8) {
      return truncated.slice(0, lastSentence + 1) + '...';
    }

    return truncated + '...';
  }

  /**
   * Format context for AI consumption
   */
  static formatContextForAI(context: AssembledContext): string {
    const sections: string[] = [];

    // Group sources by type
    const groupedSources = context.sources.reduce((groups, source) => {
      if (!groups[source.type]) groups[source.type] = [];
      groups[source.type].push(source);
      return groups;
    }, {} as Record<string, ContextSource[]>);

    // Add each section
    if (groupedSources.knowledge) {
      sections.push('## Knowledge Base');
      groupedSources.knowledge.forEach((source, index) => {
        sections.push(`### Knowledge ${index + 1}`);
        sections.push(source.content);
        sections.push('');
      });
    }

    if (groupedSources.conversation) {
      sections.push('## Conversation History');
      groupedSources.conversation.forEach((source, index) => {
        sections.push(`### Recent Context ${index + 1}`);
        sections.push(source.content);
        sections.push('');
      });
    }

    if (groupedSources.cross_agent) {
      sections.push('## Cross-Agent Insights');
      groupedSources.cross_agent.forEach((source, _index) => {
        sections.push(`### ${source.metadata.source_agent || 'Other Agent'} - ${source.metadata.reference_type || 'Insight'}`);
        sections.push(source.content);
        sections.push('');
      });
    }

    if (groupedSources.project) {
      sections.push('## Project Context');
      groupedSources.project.forEach((source, _index) => {
        sections.push(`### ${source.metadata.type || 'Project Info'}`);
        sections.push(source.content);
        sections.push('');
      });
    }

    return sections.join('\n');
  }
}
