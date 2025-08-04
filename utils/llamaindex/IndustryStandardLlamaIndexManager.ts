// 🧠 Industry Standard LlamaIndex Manager
// Platform AI Agents - Professional semantic search with performance optimization

import { oraicleEmbeddingService } from '../oraicleEmbeddingService';

/**
 * Industry Standard Configuration
 */
const INDUSTRY_CONFIG = {
  // Performance settings
  maxConcurrentEmbeddings: 3,
  embeddingCacheSize: 1000,
  searchTimeout: 2000, // 2 seconds max
  
  // Semantic search settings
  similarityThreshold: 0.7,
  maxResults: 5,
  chunkSize: 512, // Smaller chunks for better precision
  
  // Caching settings
  enableCache: true,
  cacheTimeout: 300000, // 5 minutes
  
  // Fallback settings
  enableFallback: true,
  fallbackThreshold: 0.5
};

/**
 * Document Chunk with Semantic Metadata
 */
interface SemanticChunk {
  id: string;
  content: string;
  embedding: number[];
  metadata: {
    documentId: string;
    filename: string;
    chunkIndex: number;
    startChar: number;
    endChar: number;
    topics: string[];
    entities: string[];
    sentiment: 'positive' | 'neutral' | 'negative';
    importance: number; // 0-1 score
  };
}

/**
 * Semantic Search Result
 */
interface SemanticSearchResult {
  chunk: SemanticChunk;
  score: number;
  relevance: 'high' | 'medium' | 'low';
  matchedConcepts: string[];
  context: string;
}

/**
 * Industry Standard LlamaIndex Manager
 * Fast semantic search with performance optimization
 */
export class IndustryStandardLlamaIndexManager {
  private static instance: IndustryStandardLlamaIndexManager;
  private documents: Map<string, SemanticChunk[]> = new Map();
  private embeddingCache: Map<string, number[]> = new Map();
  private searchCache: Map<string, SemanticSearchResult[]> = new Map();
  private processingQueue: Set<string> = new Set();

  private constructor() {
    console.log('🧠 Industry Standard LlamaIndex Manager initialized');
    this.startCacheCleanup();
  }

  static getInstance(): IndustryStandardLlamaIndexManager {
    if (!IndustryStandardLlamaIndexManager.instance) {
      IndustryStandardLlamaIndexManager.instance = new IndustryStandardLlamaIndexManager();
    }
    return IndustryStandardLlamaIndexManager.instance;
  }

  /**
   * Process document with semantic chunking and embeddings
   */
  async processDocument(
    content: string,
    userId: string,
    documentId: string,
    filename: string
  ): Promise<{
    success: boolean;
    chunks: number;
    embeddings: number;
    processingTime: number;
    semanticTopics: string[];
  }> {
    const startTime = Date.now();
    
    try {
      console.log(`🧠 Processing document with semantic analysis: ${filename}`);
      
      // 1. Create semantic chunks
      const chunks = this.createSemanticChunks(content, documentId, filename);
      console.log(`📄 Created ${chunks.length} semantic chunks`);
      
      // 2. Generate embeddings asynchronously (non-blocking)
      const embeddingPromises = chunks.map(chunk => this.generateEmbeddingAsync(chunk));
      
      // 3. Process embeddings in batches for performance
      const batchSize = INDUSTRY_CONFIG.maxConcurrentEmbeddings;
      const embeddedChunks: SemanticChunk[] = [];
      
      for (let i = 0; i < chunks.length; i += batchSize) {
        const batch = chunks.slice(i, i + batchSize);
        const batchPromises = batch.map((chunk, index) => 
          embeddingPromises[i + index].then(embedding => ({
            ...chunk,
            embedding: embedding || this.generateMockEmbedding(chunk.content)
          }))
        );
        
        const batchResults = await Promise.all(batchPromises);
        embeddedChunks.push(...batchResults);
      }
      
      // 4. Store in memory for fast access
      const storageKey = `${userId}_${documentId}`;
      this.documents.set(storageKey, embeddedChunks);
      
      // 5. Extract semantic topics
      const semanticTopics = this.extractSemanticTopics(embeddedChunks);
      
      const result = {
        success: true,
        chunks: embeddedChunks.length,
        embeddings: embeddedChunks.length,
        processingTime: Date.now() - startTime,
        semanticTopics
      };
      
      console.log(`✅ Document processed with semantic analysis:`, {
        chunks: result.chunks,
        topics: result.semanticTopics.slice(0, 3),
        processingTime: result.processingTime
      });
      
      return result;
      
    } catch (error) {
      console.error('❌ Error processing document with semantic analysis:', error);
      return {
        success: false,
        chunks: 0,
        embeddings: 0,
        processingTime: Date.now() - startTime,
        semanticTopics: []
      };
    }
  }

  /**
   * Fast semantic search with caching and fallback
   */
  async semanticSearch(
    query: string,
    userId: string,
    documentIds: string[]
  ): Promise<{
    results: SemanticSearchResult[];
    searchTime: number;
    method: 'semantic' | 'fallback' | 'hybrid';
    cacheHit: boolean;
  }> {
    const startTime = Date.now();
    
    try {
      // 1. Check cache first
      const cacheKey = `${userId}_${query}_${documentIds.join('_')}`;
      if (INDUSTRY_CONFIG.enableCache) {
        const cached = this.searchCache.get(cacheKey);
        if (cached) {
          console.log('🧠 Semantic search: Cache hit');
          return {
            results: cached,
            searchTime: Date.now() - startTime,
            method: 'semantic',
            cacheHit: true
          };
        }
      }
      
      // 2. Get all relevant chunks
      const allChunks: SemanticChunk[] = [];
      for (const docId of documentIds) {
        const storageKey = `${userId}_${docId}`;
        const chunks = this.documents.get(storageKey) || [];
        allChunks.push(...chunks);
      }
      
      if (allChunks.length === 0) {
        return {
          results: [],
          searchTime: Date.now() - startTime,
          method: 'semantic',
          cacheHit: false
        };
      }
      
      // 3. Generate query embedding
      const queryEmbedding = await this.generateEmbeddingAsync({ content: query });
      
      if (!queryEmbedding) {
        // Fallback to keyword search
        console.log('🧠 Semantic search: Falling back to keyword search');
        const fallbackResults = this.keywordSearchFallback(query, allChunks);
        return {
          results: fallbackResults,
          searchTime: Date.now() - startTime,
          method: 'fallback',
          cacheHit: false
        };
      }
      
      // 4. Calculate semantic similarities
      const similarities = allChunks.map(chunk => ({
        chunk,
        score: this.calculateCosineSimilarity(queryEmbedding, chunk.embedding),
        matchedConcepts: this.extractMatchedConcepts(query, chunk.content)
      }));
      
      // 5. Filter and rank results
      const filteredResults = similarities
        .filter(item => item.score >= INDUSTRY_CONFIG.similarityThreshold)
        .sort((a, b) => b.score - a.score)
        .slice(0, INDUSTRY_CONFIG.maxResults)
        .map(item => ({
          chunk: item.chunk,
          score: item.score,
          relevance: this.calculateRelevance(item.score),
          matchedConcepts: item.matchedConcepts,
          context: this.extractContext(item.chunk.content, query)
        }));
      
      // 6. Cache results
      if (INDUSTRY_CONFIG.enableCache && filteredResults.length > 0) {
        this.searchCache.set(cacheKey, filteredResults);
      }
      
      const result = {
        results: filteredResults,
        searchTime: Date.now() - startTime,
        method: 'semantic',
        cacheHit: false
      };
      
      console.log(`🧠 Semantic search completed:`, {
        results: filteredResults.length,
        searchTime: result.searchTime,
        method: result.method
      });
      
      return result;
      
    } catch (error) {
      console.error('❌ Error in semantic search:', error);
      return {
        results: [],
        searchTime: Date.now() - startTime,
        method: 'fallback',
        cacheHit: false
      };
    }
  }

  /**
   * Create semantic chunks with intelligent splitting
   */
  private createSemanticChunks(content: string, documentId: string, filename: string): SemanticChunk[] {
    const chunks: SemanticChunk[] = [];
    const sentences = this.splitIntoSentences(content);
    
    let currentChunk = '';
    let chunkIndex = 0;
    let startChar = 0;
    
    for (const sentence of sentences) {
      const potentialChunk = currentChunk + (currentChunk ? ' ' : '') + sentence;
      
      if (potentialChunk.length > INDUSTRY_CONFIG.chunkSize && currentChunk) {
        // Create chunk
        chunks.push({
          id: `${documentId}_chunk_${chunkIndex}`,
          content: currentChunk.trim(),
          embedding: [], // Will be filled later
          metadata: {
            documentId,
            filename,
            chunkIndex,
            startChar,
            endChar: startChar + currentChunk.length,
            topics: this.extractTopics(currentChunk),
            entities: this.extractEntities(currentChunk),
            sentiment: this.analyzeSentiment(currentChunk),
            importance: this.calculateImportance(currentChunk)
          }
        });
        
        startChar += currentChunk.length + 1;
        currentChunk = sentence;
        chunkIndex++;
      } else {
        currentChunk = potentialChunk;
      }
    }
    
    // Add final chunk
    if (currentChunk.trim()) {
      chunks.push({
        id: `${documentId}_chunk_${chunkIndex}`,
        content: currentChunk.trim(),
        embedding: [],
        metadata: {
          documentId,
          filename,
          chunkIndex,
          startChar,
          endChar: startChar + currentChunk.length,
          topics: this.extractTopics(currentChunk),
          entities: this.extractEntities(currentChunk),
          sentiment: this.analyzeSentiment(currentChunk),
          importance: this.calculateImportance(currentChunk)
        }
      });
    }
    
    return chunks;
  }

  /**
   * Generate embedding asynchronously with caching
   */
  private async generateEmbeddingAsync(chunk: { content: string }): Promise<number[] | null> {
    const cacheKey = this.hashContent(chunk.content);
    
    // Check cache first
    if (this.embeddingCache.has(cacheKey)) {
      return this.embeddingCache.get(cacheKey)!;
    }
    
    try {
      // Use Oraicle embedding service
      const embedding = await oraicleEmbeddingService.generateEmbedding(chunk.content);
      
      if (embedding && embedding.length > 0) {
        // Cache the embedding
        if (this.embeddingCache.size < INDUSTRY_CONFIG.embeddingCacheSize) {
          this.embeddingCache.set(cacheKey, embedding);
        }
        return embedding;
      }
    } catch (error) {
      console.error('❌ Error generating embedding:', error);
    }
    
    return null;
  }

  /**
   * Calculate cosine similarity between embeddings
   */
  private calculateCosineSimilarity(embedding1: number[], embedding2: number[]): number {
    if (embedding1.length !== embedding2.length) {
      return 0;
    }
    
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;
    
    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i];
      norm1 += embedding1[i] * embedding1[i];
      norm2 += embedding2[i] * embedding2[i];
    }
    
    if (norm1 === 0 || norm2 === 0) {
      return 0;
    }
    
    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  }

  /**
   * Keyword search fallback for when embeddings fail
   */
  private keywordSearchFallback(query: string, chunks: SemanticChunk[]): SemanticSearchResult[] {
    const queryWords = query.toLowerCase().split(/\s+/);
    const results: SemanticSearchResult[] = [];
    
    for (const chunk of chunks) {
      const lowerContent = chunk.content.toLowerCase();
      let score = 0;
      const matchedConcepts: string[] = [];
      
      for (const word of queryWords) {
        if (lowerContent.includes(word)) {
          score += 1;
          matchedConcepts.push(word);
        }
      }
      
      if (score > 0) {
        results.push({
          chunk,
          score: score / queryWords.length,
          relevance: this.calculateRelevance(score / queryWords.length),
          matchedConcepts,
          context: this.extractContext(chunk.content, query)
        });
      }
    }
    
    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, INDUSTRY_CONFIG.maxResults);
  }

  /**
   * Extract matched concepts between query and content
   */
  private extractMatchedConcepts(query: string, content: string): string[] {
    const queryWords = query.toLowerCase().split(/\s+/);
    const contentWords = content.toLowerCase().split(/\s+/);
    const matched: string[] = [];
    
    for (const queryWord of queryWords) {
      if (contentWords.some(word => word.includes(queryWord) || queryWord.includes(word))) {
        matched.push(queryWord);
      }
    }
    
    return matched;
  }

  /**
   * Extract context around the query in the content
   */
  private extractContext(content: string, query: string): string {
    const queryIndex = content.toLowerCase().indexOf(query.toLowerCase());
    if (queryIndex === -1) {
      return content.substring(0, 200) + '...';
    }
    
    const start = Math.max(0, queryIndex - 100);
    const end = Math.min(content.length, queryIndex + query.length + 100);
    return content.substring(start, end);
  }

  /**
   * Calculate relevance level based on score
   */
  private calculateRelevance(score: number): 'high' | 'medium' | 'low' {
    if (score >= 0.8) return 'high';
    if (score >= 0.6) return 'medium';
    return 'low';
  }

  /**
   * Split content into sentences
   */
  private splitIntoSentences(content: string): string[] {
    return content
      .replace(/([.!?])\s*(?=[A-Z])/g, '$1|')
      .split('|')
      .map(s => s.trim())
      .filter(s => s.length > 10);
  }

  /**
   * Extract topics from content
   */
  private extractTopics(content: string): string[] {
    const topics: string[] = [];
    const lowerContent = content.toLowerCase();
    
    // Tourism-related topics
    const tourismKeywords = ['tourism', 'tourist', 'travel', 'vacation', 'holiday', 'attraction', 'beach', 'restaurant', 'hotel'];
    for (const keyword of tourismKeywords) {
      if (lowerContent.includes(keyword)) {
        topics.push(keyword);
      }
    }
    
    return topics.slice(0, 3);
  }

  /**
   * Extract entities from content
   */
  private extractEntities(content: string): string[] {
    const entities: string[] = [];
    const words = content.split(/\s+/);
    
    // Simple entity extraction (capitalized words)
    for (const word of words) {
      if (word.length > 2 && word[0] === word[0].toUpperCase()) {
        entities.push(word);
      }
    }
    
    return entities.slice(0, 5);
  }

  /**
   * Analyze sentiment of content
   */
  private analyzeSentiment(content: string): 'positive' | 'neutral' | 'negative' {
    const lowerContent = content.toLowerCase();
    const positiveWords = ['amazing', 'beautiful', 'excellent', 'great', 'wonderful', 'fantastic'];
    const negativeWords = ['terrible', 'awful', 'bad', 'poor', 'disappointing'];
    
    let positiveCount = 0;
    let negativeCount = 0;
    
    for (const word of positiveWords) {
      if (lowerContent.includes(word)) positiveCount++;
    }
    
    for (const word of negativeWords) {
      if (lowerContent.includes(word)) negativeCount++;
    }
    
    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';
    return 'neutral';
  }

  /**
   * Calculate importance score
   */
  private calculateImportance(content: string): number {
    // Simple importance calculation based on length and keyword density
    const tourismKeywords = ['tourism', 'tourist', 'travel', 'vacation', 'attraction', 'beach', 'restaurant'];
    const lowerContent = content.toLowerCase();
    
    let keywordCount = 0;
    for (const keyword of tourismKeywords) {
      if (lowerContent.includes(keyword)) keywordCount++;
    }
    
    const keywordDensity = keywordCount / tourismKeywords.length;
    const lengthScore = Math.min(content.length / 1000, 1);
    
    return (keywordDensity * 0.7) + (lengthScore * 0.3);
  }

  /**
   * Generate mock embedding for fallback
   */
  private generateMockEmbedding(content: string): number[] {
    // Simple hash-based embedding for fallback
    const hash = this.hashContent(content);
    const embedding = new Array(1536).fill(0);
    
    for (let i = 0; i < Math.min(hash.length, embedding.length); i++) {
      embedding[i] = (hash.charCodeAt(i) % 100) / 100;
    }
    
    return embedding;
  }

  /**
   * Hash content for caching
   */
  private hashContent(content: string): string {
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString();
  }

  /**
   * Start cache cleanup process
   */
  private startCacheCleanup(): void {
    setInterval(() => {
      // Clean up old cache entries
      if (this.searchCache.size > 100) {
        const entries = Array.from(this.searchCache.entries());
        entries.sort((a, b) => a[1][0]?.chunk?.metadata?.importance || 0 - b[1][0]?.chunk?.metadata?.importance || 0);
        this.searchCache.clear();
        entries.slice(0, 50).forEach(([key, value]) => this.searchCache.set(key, value));
      }
    }, 60000); // Every minute
  }

  /**
   * Get statistics
   */
  getStats(): {
    totalDocuments: number;
    totalChunks: number;
    totalEmbeddings: number;
    cacheSize: number;
    searchCacheSize: number;
  } {
    let totalChunks = 0;
    let totalEmbeddings = 0;
    
    for (const chunks of this.documents.values()) {
      totalChunks += chunks.length;
      totalEmbeddings += chunks.filter(chunk => chunk.embedding.length > 0).length;
    }
    
    return {
      totalDocuments: this.documents.size,
      totalChunks,
      totalEmbeddings,
      cacheSize: this.embeddingCache.size,
      searchCacheSize: this.searchCache.size
    };
  }

  /**
   * Clear all data
   */
  clearAll(): void {
    this.documents.clear();
    this.embeddingCache.clear();
    this.searchCache.clear();
    console.log('🧠 Cleared all semantic data');
  }
}

// Export singleton instance
export const industryStandardLlamaIndexManager = IndustryStandardLlamaIndexManager.getInstance(); 