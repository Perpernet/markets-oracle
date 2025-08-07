import { SearchResult, SearchFilters } from './LlamaIndexManager';

export interface SearchOptions {
  limit?: number;
  threshold?: number;
  includeMetadata?: boolean;
  sortBy?: 'relevance' | 'date' | 'size' | 'name';
  sortOrder?: 'asc' | 'desc';
}

export interface SearchMetrics {
  totalResults: number;
  searchTime: number;
  semanticResults: number;
  keywordResults: number;
  filteredResults: number;
  cacheHit: boolean;
}

export interface SearchResponse {
  results: SearchResult[];
  metrics: SearchMetrics;
  suggestions?: string[];
  facets?: Record<string, string[]>;
}

/**
 * Advanced Hybrid Search Engine
 * 
 * Features:
 * - Semantic search using vector similarity
 * - Keyword search using TF-IDF
 * - Intelligent result ranking
 * - Advanced filtering
 * - Search suggestions
 * - Faceted search
 * - Performance optimization
 * - Industry-standard RAG integration
 */
export class SearchEngine {
  private static instance: SearchEngine;
  private cache: Map<string, { results: SearchResult[]; timestamp: number }> = new Map();
  private cacheTimeout = 5 * 60 * 1000; // 5 minutes

  private constructor() {}

  public static getInstance(): SearchEngine {
    if (!SearchEngine.instance) {
      SearchEngine.instance = new SearchEngine();
    }
    return SearchEngine.instance;
  }

  /**
   * Perform hybrid search with advanced features
   */
  public async search(
    query: string,
    filters?: SearchFilters,
    options: SearchOptions = {}
  ): Promise<SearchResponse> {
    const startTime = Date.now();
    const cacheKey = this.generateCacheKey(query, filters, options);

    // Check cache first
    const cached = this.getCachedResults(cacheKey);
    if (cached) {
      return {
        results: cached.results,
        metrics: {
          totalResults: cached.results.length,
          searchTime: Date.now() - startTime,
          semanticResults: 0,
          keywordResults: 0,
          filteredResults: cached.results.length,
          cacheHit: true,
        },
      };
    }

    try {
      console.log(`🔍 Performing hybrid search: "${query}"`);

      // Import LlamaIndex manager
      const { LlamaIndexManager } = await import('./LlamaIndexManager');
      const llamaindexManager = LlamaIndexManager.getInstance();

      // Perform hybrid search
      const results = await llamaindexManager.hybridSearch(
        query,
        filters,
        options.limit || 20
      );

      // Apply advanced ranking
      const rankedResults = this.advancedRanking(results, query, options);

      // Generate search suggestions
      const suggestions = this.generateSuggestions(query, results);

      // Generate facets
      const facets = this.generateFacets(results);

      const searchTime = Date.now() - startTime;

      // Cache results
      this.cacheResults(cacheKey, rankedResults);

      const metrics: SearchMetrics = {
        totalResults: rankedResults.length,
        searchTime,
        semanticResults: results.filter(r => r.score > 0.5).length,
        keywordResults: results.filter(r => r.score <= 0.5).length,
        filteredResults: rankedResults.length,
        cacheHit: false,
      };

      console.log(`✅ Search completed: ${rankedResults.length} results (${searchTime}ms)`);

      return {
        results: rankedResults,
        metrics,
        suggestions,
        facets,
      };
    } catch (error) {
      console.error('❌ Search failed:', error);
      throw error;
    }
  }

  /**
   * Search by document type
   */
  public async searchByType(
    query: string,
    fileType: string,
    options: SearchOptions = {}
  ): Promise<SearchResponse> {
    const filters: SearchFilters = { fileType };
    return this.search(query, filters, options);
  }

  /**
   * Search by tags
   */
  public async searchByTags(
    query: string,
    tags: string[],
    options: SearchOptions = {}
  ): Promise<SearchResponse> {
    const filters: SearchFilters = { tags };
    return this.search(query, filters, options);
  }

  /**
   * Search by date range
   */
  public async searchByDateRange(
    query: string,
    startDate: Date,
    endDate: Date,
    options: SearchOptions = {}
  ): Promise<SearchResponse> {
    const filters: SearchFilters = { dateRange: { start: startDate, end: endDate } };
    return this.search(query, filters, options);
  }

  /**
   * Fuzzy search for similar terms
   */
  public async fuzzySearch(
    query: string,
    options: SearchOptions = {}
  ): Promise<SearchResponse> {
    // Generate variations of the query
    const variations = this.generateQueryVariations(query);
    
    const allResults: SearchResult[] = [];
    
    for (const variation of variations) {
      const response = await this.search(variation, undefined, options);
      allResults.push(...response.results);
    }

    // Deduplicate and rank
    const uniqueResults = this.deduplicateResults(allResults);
    const rankedResults = this.advancedRanking(uniqueResults, query, options);

    return {
      results: rankedResults,
      metrics: {
        totalResults: rankedResults.length,
        searchTime: 0, // Will be calculated by individual searches
        semanticResults: 0,
        keywordResults: 0,
        filteredResults: rankedResults.length,
        cacheHit: false,
      },
    };
  }

  /**
   * Advanced ranking algorithm
   */
  private advancedRanking(
    results: SearchResult[],
    query: string,
    options: SearchOptions
  ): SearchResult[] {
    return results
      .map(result => ({
        ...result,
        score: this.calculateAdvancedScore(result, query, options),
      }))
      .sort((a, b) => {
        // Primary: Advanced score
        if (Math.abs(a.score - b.score) > 0.1) {
          return b.score - a.score;
        }

        // Secondary: Sort by specified criteria
        switch (options.sortBy) {
          case 'date':
            const aDate = a.metadata.createdAt || new Date(0);
            const bDate = b.metadata.createdAt || new Date(0);
            return options.sortOrder === 'asc' 
              ? aDate.getTime() - bDate.getTime()
              : bDate.getTime() - aDate.getTime();

          case 'size':
            return options.sortOrder === 'asc'
              ? a.metadata.fileSize - b.metadata.fileSize
              : b.metadata.fileSize - a.metadata.fileSize;

          case 'name':
            return options.sortOrder === 'asc'
              ? a.metadata.filename.localeCompare(b.metadata.filename)
              : b.metadata.filename.localeCompare(a.metadata.filename);

          default: // relevance
            return b.score - a.score;
        }
      });
  }

  /**
   * Calculate advanced relevance score
   */
  private calculateAdvancedScore(
    result: SearchResult,
    query: string,
    options: SearchOptions
  ): number {
    let score = result.score;

    // Boost for exact matches
    const queryTerms = query.toLowerCase().split(/\s+/);
    const content = result.content.toLowerCase();
    
    for (const term of queryTerms) {
      if (content.includes(term)) {
        score += 0.1; // Boost for exact term match
      }
    }

    // Boost for title matches
    const filename = result.metadata.filename.toLowerCase();
    for (const term of queryTerms) {
      if (filename.includes(term)) {
        score += 0.2; // Higher boost for filename match
      }
    }

    // Boost for recent documents
    const daysSinceCreation = (Date.now() - (result.metadata.createdAt?.getTime() || 0)) / (1000 * 60 * 60 * 24);
    if (daysSinceCreation < 7) {
      score += 0.1; // Boost for recent documents
    } else if (daysSinceCreation < 30) {
      score += 0.05; // Small boost for recent documents
    }

    // Boost for shorter, more focused content
    const contentLength = result.content.length;
    if (contentLength < 500) {
      score += 0.1; // Boost for concise content
    } else if (contentLength > 2000) {
      score -= 0.05; // Penalty for very long content
    }

    // Boost for high-quality file types
    const qualityFileTypes = ['pdf', 'document', 'markdown'];
    if (qualityFileTypes.includes(result.metadata.fileType)) {
      score += 0.05;
    }

    return Math.min(score, 1.0); // Cap at 1.0
  }

  /**
   * Generate search suggestions
   */
  private generateSuggestions(query: string, results: SearchResult[]): string[] {
    const suggestions: string[] = [];
    const queryTerms = query.toLowerCase().split(/\s+/);

    // Extract common terms from results
    const termFrequency: Record<string, number> = {};
    
    for (const result of results) {
      const words = result.content.toLowerCase().match(/\b\w+\b/g) || [];
      for (const word of words) {
        if (word.length > 3 && !queryTerms.includes(word)) {
          termFrequency[word] = (termFrequency[word] || 0) + 1;
        }
      }
    }

    // Get top terms
    const topTerms = Object.entries(termFrequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([term]) => term);

    // Generate suggestions
    for (const term of topTerms) {
      suggestions.push(`${query} ${term}`);
    }

    // Add related queries
    const relatedQueries = [
      `${query} examples`,
      `${query} tutorial`,
      `${query} guide`,
      `${query} documentation`,
    ];

    suggestions.push(...relatedQueries);

    return suggestions.slice(0, 10); // Limit to 10 suggestions
  }

  /**
   * Generate search facets
   */
  private generateFacets(results: SearchResult[]): Record<string, string[]> {
    const facets: Record<string, string[]> = {
      fileType: [],
      category: [],
      tags: [],
    };

    for (const result of results) {
      // File type facet
      if (result.metadata.fileType && !facets.fileType.includes(result.metadata.fileType)) {
        facets.fileType.push(result.metadata.fileType);
      }

      // Category facet
      if (result.metadata.category && !facets.category.includes(result.metadata.category)) {
        facets.category.push(result.metadata.category);
      }

      // Tags facet
      if (result.metadata.tags) {
        for (const tag of result.metadata.tags) {
          if (!facets.tags.includes(tag)) {
            facets.tags.push(tag);
          }
        }
      }
    }

    return facets;
  }

  /**
   * Generate query variations for fuzzy search
   */
  private generateQueryVariations(query: string): string[] {
    const variations: string[] = [query];

    // Split into terms
    const terms = query.split(/\s+/);

    // Generate variations by removing terms
    for (let i = 0; i < terms.length; i++) {
      const variation = terms.filter((_, index) => index !== i).join(' ');
      if (variation.trim().length > 0) {
        variations.push(variation);
      }
    }

    // Generate variations by adding common terms
    const commonTerms = ['api', 'code', 'example', 'guide', 'tutorial'];
    for (const term of commonTerms) {
      if (!query.toLowerCase().includes(term)) {
        variations.push(`${query} ${term}`);
      }
    }

    return variations.slice(0, 5); // Limit variations
  }

  /**
   * Deduplicate search results
   */
  private deduplicateResults(results: SearchResult[]): SearchResult[] {
    const seen = new Set<string>();
    const unique: SearchResult[] = [];

    for (const result of results) {
      if (!seen.has(result.id)) {
        seen.add(result.id);
        unique.push(result);
      }
    }

    return unique;
  }

  /**
   * Generate cache key
   */
  private generateCacheKey(
    query: string,
    filters?: SearchFilters,
    options?: SearchOptions
  ): string {
    const parts = [query];
    
    if (filters) {
      if (filters.userId) parts.push(`user:${filters.userId}`);
      if (filters.fileType) parts.push(`type:${filters.fileType}`);
      if (filters.tags) parts.push(`tags:${filters.tags.sort().join(',')}`);
      if (filters.category) parts.push(`category:${filters.category}`);
      if (filters.dateRange) {
        parts.push(`date:${filters.dateRange.start.toISOString()}-${filters.dateRange.end.toISOString()}`);
      }
    }

    if (options) {
      if (options.limit) parts.push(`limit:${options.limit}`);
      if (options.threshold) parts.push(`threshold:${options.threshold}`);
      if (options.sortBy) parts.push(`sort:${options.sortBy}`);
      if (options.sortOrder) parts.push(`order:${options.sortOrder}`);
    }

    return parts.join('|');
  }

  /**
   * Get cached results
   */
  private getCachedResults(cacheKey: string): { results: SearchResult[]; timestamp: number } | null {
    const cached = this.cache.get(cacheKey);
    if (!cached) return null;

    // Check if cache is still valid
    if (Date.now() - cached.timestamp > this.cacheTimeout) {
      this.cache.delete(cacheKey);
      return null;
    }

    return cached;
  }

  /**
   * Cache search results
   */
  private cacheResults(cacheKey: string, results: SearchResult[]): void {
    this.cache.set(cacheKey, {
      results,
      timestamp: Date.now(),
    });

    // Clean up old cache entries
    this.cleanupCache();
  }

  /**
   * Clean up expired cache entries
   */
  private cleanupCache(): void {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (now - value.timestamp > this.cacheTimeout) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Clear all cache
   */
  public clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  public getCacheStats(): {
    size: number;
    hitRate: number;
    totalHits: number;
    totalRequests: number;
  } {
    return {
      size: this.cache.size,
      hitRate: 0, // Would need to track hits/requests
      totalHits: 0,
      totalRequests: 0,
    };
  }
}

// Export singleton instance
export const searchEngine = SearchEngine.getInstance(); 