/**
 * Search Cache Service
 * Implements LRU cache with TTL for search results
 */

export class SearchCacheService {
  private static cache = new Map<string, { result: any; timestamp: number }>();
  private static readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  private static readonly MAX_CACHE_SIZE = 100;

  static getCacheKey(query: string, projectId: string, options: any): string {
    // Simple hash function for browser compatibility
    const str = JSON.stringify({ query, projectId, options });
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return hash.toString(36);
  }

  static get(key: string): any | null {
    const cached = this.cache.get(key);
    if (!cached) return null;

    // Check if expired
    if (Date.now() - cached.timestamp > this.CACHE_TTL) {
      this.cache.delete(key);
      return null;
    }

    return cached.result;
  }

  static set(key: string, result: any): void {
    // Implement LRU eviction
    if (this.cache.size >= this.MAX_CACHE_SIZE) {
      const oldestKey = this.cache.keys().next().value;
      this.cache.delete(oldestKey);
    }

    this.cache.set(key, {
      result,
      timestamp: Date.now()
    });
  }

  static invalidate(projectId: string): void {
    // Invalidate all caches for a project when new content is added
    const keysToDelete: string[] = [];
    for (const [key, value] of this.cache.entries()) {
      if (key.includes(projectId)) {
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach(key => this.cache.delete(key));
    console.log(`🗑️ Invalidated ${keysToDelete.length} cache entries for project ${projectId}`);
  }

  static invalidateFile(fileId: string): void {
    // Invalidate caches when a specific file is updated
    const keysToDelete: string[] = [];
    for (const [key, value] of this.cache.entries()) {
      if (key.includes(fileId)) {
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach(key => this.cache.delete(key));
    console.log(`🗑️ Invalidated ${keysToDelete.length} cache entries for file ${fileId}`);
  }

  static clear(): void {
    this.cache.clear();
  }

  static getStats(): { size: number; hitRate: number } {
    return {
      size: this.cache.size,
      hitRate: 0 // Would need to track hits/misses for accurate hit rate
    };
  }
}
