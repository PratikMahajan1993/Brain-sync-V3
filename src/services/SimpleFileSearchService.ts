import { supabase } from './supabase';

export interface SimpleFileSearchResult {
  file_id: string;
  title: string;
  summary: string;
  content: string;
  relevance_score: number;
}

export class SimpleFileSearchService {
  /**
   * Simple text-based search on file titles, summaries, and content
   * Enhanced with multi-word support and fallback logic
   */
  static async searchFiles(
    query: string,
    projectId: string,
    limit: number = 5
  ): Promise<SimpleFileSearchResult[]> {
    const startTime = performance.now();

    try {
      console.log(`[SimpleFileSearch] Searching for: "${query}" in project: ${projectId}`);

      // Extract individual words from query for better matching
      const queryWords = query.toLowerCase().split(/\s+/).filter(word => word.length > 2);
      const fullPattern = `%${query}%`;

      // Try full query match first
      let { data, error } = await supabase
        .from('knowledge_files')
        .select('id, title, summary, content')
        .eq('project_id', projectId)
        .or(`title.ilike.${fullPattern},summary.ilike.${fullPattern},content.ilike.${fullPattern}`)
        .limit(limit * 2); // Get more for better filtering

      if (error) {
        console.error('[SimpleFileSearch] Error:', error);
        throw error;
      }

      // If no results, try individual word matching
      if (!data || data.length === 0) {
        console.log(`[SimpleFileSearch] No full match found, trying individual words...`);

        const wordPatterns = queryWords.map(word => `title.ilike.%${word}%,summary.ilike.%${word}%,content.ilike.%${word}%`).join(',');

        const wordResult = await supabase
          .from('knowledge_files')
          .select('id, title, summary, content')
          .eq('project_id', projectId)
          .or(wordPatterns)
          .limit(limit * 2);

        if (!wordResult.error) {
          data = wordResult.data;
        }
      }

      // Still no results? Get any files from the project as fallback
      if (!data || data.length === 0) {
        console.log(`[SimpleFileSearch] No word matches, returning recent files as fallback...`);

        const fallbackResult = await supabase
          .from('knowledge_files')
          .select('id, title, summary, content')
          .eq('project_id', projectId)
          .order('updated_at', { ascending: false })
          .limit(limit);

        if (!fallbackResult.error) {
          data = fallbackResult.data;
        }
      }

      const endTime = performance.now();
      console.log(`[SimpleFileSearch] Found ${data?.length || 0} files in ${(endTime - startTime).toFixed(2)}ms`);

      if (!data || data.length === 0) {
        return [];
      }

      // Calculate relevance score based on multiple factors
      const results = data.map(file => {
        const title = file.title?.toLowerCase() || '';
        const summary = file.summary?.toLowerCase() || '';
        const content = file.content?.toLowerCase() || '';
        const queryLower = query.toLowerCase();

        // Count full query matches
        const titleFullMatches = (title.match(new RegExp(queryLower, 'g')) || []).length;
        const summaryFullMatches = (summary.match(new RegExp(queryLower, 'g')) || []).length;
        const contentFullMatches = (content.match(new RegExp(queryLower, 'g')) || []).length;

        // Count individual word matches
        let wordMatchCount = 0;
        queryWords.forEach(word => {
          if (title.includes(word)) wordMatchCount += 3;
          if (summary.includes(word)) wordMatchCount += 2;
          if (content.includes(word)) wordMatchCount += 1;
        });

        // Calculate relevance score (0-1 range)
        const fullMatchScore = (titleFullMatches * 5 + summaryFullMatches * 3 + contentFullMatches * 1) / 20;
        const wordMatchScore = wordMatchCount / (queryWords.length * 10);
        const relevanceScore = Math.min((fullMatchScore * 0.7 + wordMatchScore * 0.3), 1.0);

        return {
          file_id: file.id,
          title: file.title || 'Untitled',
          summary: file.summary || '',
          content: file.content?.substring(0, 500) || '', // First 500 chars
          relevance_score: relevanceScore
        };
      });

      // Sort by relevance and return top results
      return results
        .sort((a, b) => b.relevance_score - a.relevance_score)
        .slice(0, limit);

    } catch (error) {
      console.error('[SimpleFileSearch] Error:', error);
      throw error;
    }
  }
}

