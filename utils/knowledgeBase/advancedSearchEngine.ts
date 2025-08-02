// 🔍 Advanced Knowledge Base Search Engine
// Platform AI Agents - World's Best Search Algorithm

import { SearchQuery, SearchResult, KnowledgeBaseDocument } from '../../types/knowledgeBase';

/**
 * Advanced Search Configuration
 * Platform AI Agents - Multi-Modal Search
 */
const ADVANCED_SEARCH_CONFIG = {
  // Search modes
  searchModes: ['semantic', 'keyword', 'contextual', 'hybrid'] as const,
  
  // Relevance thresholds
  minRelevanceThreshold: 0.15,
  highRelevanceThreshold: 0.7,
  
  // Result limits
  maxResults: 20,
  maxContextResults: 10,
  
  // Learning parameters
  enableUserLearning: true,
  learningDecayRate: 0.95,
  maxUserPreferences: 50,
  
  // Context window
  contextWindowSize: 5,
  conversationMemorySize: 10
};

/**
 * User Search Preferences
 */
interface UserSearchPreferences {
  userId: string;
  preferredSearchModes: string[];
  topicPreferences: Map<string, number>;
  documentTypePreferences: Map<string, number>;
  semanticTypePreferences: Map<string, number>;
  lastQueries: string[];
  successfulResults: string[]; // chunk IDs
  learningRate: number;
  lastUpdated: Date;
}

/**
 * Advanced Search Context
 */
interface SearchContext {
  conversationHistory: string[];
  userIntent: string;
  currentTopic: string;
  documentContext: string[];
  temporalContext: 'recent' | 'historical' | 'current';
  userPreferences: UserSearchPreferences;
}

/**
 * Multi-Modal Search Result
 */
interface AdvancedSearchResult extends SearchResult {
  searchMode: string;
  confidence: number;
  contextRelevance: number;
  userPreferenceScore: number;
  freshnessScore: number;
  semanticAnalysis: {
    intent: string;
    entities: string[];
    topics: string[];
    sentiment: 'positive' | 'negative' | 'neutral';
  };
  metadata: {
    searchTime: number;
    queryEnhancement: string;
    resultRanking: string;
  };
}

/**
 * Advanced Search Engine
 * Platform AI Agents - World's Best Search
 */
export class AdvancedSearchEngine {
  private userPreferences: Map<string, UserSearchPreferences> = new Map();
  private searchHistory: Map<string, SearchResult[]> = new Map();
  private learningEngine: UserLearningEngine;

  constructor() {
    this.learningEngine = new UserLearningEngine();
  }

  /**
   * Perform advanced multi-modal search
   */
  async search(
    query: string,
    documents: KnowledgeBaseDocument[],
    userId: string,
    context?: SearchContext
  ): Promise<AdvancedSearchResult[]> {
    try {
      console.log(`🔍 Performing advanced search for query: "${query}"`);
      
      // 1. Analyze query and context
      const queryAnalysis = await this.analyzeQuery(query, context);
      
      // 2. Enhance query with context and user preferences
      const enhancedQuery = await this.enhanceQuery(query, queryAnalysis, context);
      
      // 3. Perform multi-modal search
      const searchResults = await this.performMultiModalSearch(enhancedQuery, documents, userId);
      
      // 4. Apply advanced ranking and filtering
      const rankedResults = await this.rankAndFilterResults(searchResults, queryAnalysis, context);
      
      // 5. Learn from search interaction
      if (ADVANCED_SEARCH_CONFIG.enableUserLearning) {
        await this.learnFromSearch(query, rankedResults, userId);
      }
      
      console.log(`✅ Advanced search completed: ${rankedResults.length} results`);
      return rankedResults;
      
    } catch (error) {
      console.error(`❌ Advanced search error:`, error);
      throw new Error(`Search failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Analyze query for intent and context
   */
  private async analyzeQuery(query: string, context?: SearchContext): Promise<{
    intent: string;
    entities: string[];
    topics: string[];
    sentiment: 'positive' | 'negative' | 'neutral';
    complexity: number;
    searchMode: string;
  }> {
    // Extract entities
    const entities = this.extractEntities(query);
    
    // Detect topics
    const topics = this.detectTopics(query);
    
    // Analyze intent
    const intent = this.detectIntent(query);
    
    // Analyze sentiment
    const sentiment = this.analyzeSentiment(query);
    
    // Calculate complexity
    const complexity = this.calculateQueryComplexity(query);
    
    // Determine optimal search mode
    const searchMode = this.determineSearchMode(query, entities, topics, complexity);
    
    return {
      intent,
      entities,
      topics,
      sentiment,
      complexity,
      searchMode
    };
  }

  /**
   * Enhance query with context and user preferences
   */
  private async enhanceQuery(
    originalQuery: string,
    queryAnalysis: ReturnType<typeof this.analyzeQuery>,
    context?: SearchContext
  ): Promise<string> {
    let enhancedQuery = originalQuery;
    
    // Add context from conversation history
    if (context?.conversationHistory) {
      const contextKeywords = this.extractContextKeywords(context.conversationHistory);
      enhancedQuery += ' ' + contextKeywords.join(' ');
    }
    
    // Add user preference keywords
    if (context?.userPreferences) {
      const preferenceKeywords = this.getUserPreferenceKeywords(context.userPreferences);
      enhancedQuery += ' ' + preferenceKeywords.join(' ');
    }
    
    // Add topic context
    if (context?.currentTopic) {
      enhancedQuery += ` ${context.currentTopic}`;
    }
    
    // Add temporal context
    if (context?.temporalContext) {
      enhancedQuery += ` ${context.temporalContext}`;
    }
    
    return enhancedQuery.trim();
  }

  /**
   * Perform multi-modal search
   */
  private async performMultiModalSearch(
    query: string,
    documents: KnowledgeBaseDocument[],
    userId: string
  ): Promise<AdvancedSearchResult[]> {
    const results: AdvancedSearchResult[] = [];
    
    // 1. Semantic Search
    const semanticResults = await this.semanticSearch(query, documents);
    results.push(...semanticResults);
    
    // 2. Keyword Search
    const keywordResults = await this.keywordSearch(query, documents);
    results.push(...keywordResults);
    
    // 3. Contextual Search
    const contextualResults = await this.contextualSearch(query, documents, userId);
    results.push(...contextualResults);
    
    // 4. Hybrid Fusion
    const fusedResults = this.hybridFusion(results);
    
    return fusedResults;
  }

  /**
   * Semantic search using content understanding
   */
  private async semanticSearch(query: string, documents: KnowledgeBaseDocument[]): Promise<AdvancedSearchResult[]> {
    const results: AdvancedSearchResult[] = [];
    
    for (const document of documents) {
      if (document.status !== 'indexed') continue;
      
      // Calculate semantic similarity for each chunk
      for (const chunkId of document.chunks) {
        const chunk = await this.getChunk(chunkId);
        if (!chunk) continue;
        
        const semanticSimilarity = this.calculateSemanticSimilarity(query, chunk.content);
        
        if (semanticSimilarity > ADVANCED_SEARCH_CONFIG.minRelevanceThreshold) {
          results.push({
            documentId: document.id,
            chunkId,
            content: chunk.content,
            relevance: semanticSimilarity,
            searchMode: 'semantic',
            confidence: semanticSimilarity,
            contextRelevance: 0,
            userPreferenceScore: 0,
            freshnessScore: 0,
            semanticAnalysis: {
              intent: 'semantic_match',
              entities: [],
              topics: [],
              sentiment: 'neutral'
            },
            metadata: {
              searchTime: Date.now(),
              queryEnhancement: query,
              resultRanking: 'semantic'
            }
          });
        }
      }
    }
    
    return results;
  }

  /**
   * Keyword search with advanced matching
   */
  private async keywordSearch(query: string, documents: KnowledgeBaseDocument[]): Promise<AdvancedSearchResult[]> {
    const results: AdvancedSearchResult[] = [];
    const queryKeywords = this.extractKeywords(query);
    
    for (const document of documents) {
      if (document.status !== 'indexed') continue;
      
      for (const chunkId of document.chunks) {
        const chunk = await this.getChunk(chunkId);
        if (!chunk) continue;
        
        const keywordScore = this.calculateKeywordScore(queryKeywords, chunk.content);
        
        if (keywordScore > ADVANCED_SEARCH_CONFIG.minRelevanceThreshold) {
          results.push({
            documentId: document.id,
            chunkId,
            content: chunk.content,
            relevance: keywordScore,
            searchMode: 'keyword',
            confidence: keywordScore,
            contextRelevance: 0,
            userPreferenceScore: 0,
            freshnessScore: 0,
            semanticAnalysis: {
              intent: 'keyword_match',
              entities: queryKeywords,
              topics: [],
              sentiment: 'neutral'
            },
            metadata: {
              searchTime: Date.now(),
              queryEnhancement: query,
              resultRanking: 'keyword'
            }
          });
        }
      }
    }
    
    return results;
  }

  /**
   * Contextual search with user behavior learning
   */
  private async contextualSearch(
    query: string,
    documents: KnowledgeBaseDocument[],
    userId: string
  ): Promise<AdvancedSearchResult[]> {
    const results: AdvancedSearchResult[] = [];
    const userPreferences = this.getUserPreferences(userId);
    
    for (const document of documents) {
      if (document.status !== 'indexed') continue;
      
      for (const chunkId of document.chunks) {
        const chunk = await this.getChunk(chunkId);
        if (!chunk) continue;
        
        const contextualScore = this.calculateContextualScore(
          query,
          chunk,
          userPreferences
        );
        
        if (contextualScore > ADVANCED_SEARCH_CONFIG.minRelevanceThreshold) {
          results.push({
            documentId: document.id,
            chunkId,
            content: chunk.content,
            relevance: contextualScore,
            searchMode: 'contextual',
            confidence: contextualScore,
            contextRelevance: contextualScore,
            userPreferenceScore: this.calculateUserPreferenceScore(chunk, userPreferences),
            freshnessScore: this.calculateFreshnessScore(chunk),
            semanticAnalysis: {
              intent: 'contextual_match',
              entities: [],
              topics: [],
              sentiment: 'neutral'
            },
            metadata: {
              searchTime: Date.now(),
              queryEnhancement: query,
              resultRanking: 'contextual'
            }
          });
        }
      }
    }
    
    return results;
  }

  /**
   * Hybrid fusion of search results
   */
  private hybridFusion(results: AdvancedSearchResult[]): AdvancedSearchResult[] {
    // Group results by chunk
    const chunkGroups = new Map<string, AdvancedSearchResult[]>();
    
    for (const result of results) {
      const key = `${result.documentId}_${result.chunkId}`;
      if (!chunkGroups.has(key)) {
        chunkGroups.set(key, []);
      }
      chunkGroups.get(key)!.push(result);
    }
    
    // Fuse results for each chunk
    const fusedResults: AdvancedSearchResult[] = [];
    
    for (const [_, groupResults] of chunkGroups) {
      const fusedResult = this.fuseChunkResults(groupResults);
      fusedResults.push(fusedResult);
    }
    
    return fusedResults;
  }

  /**
   * Fuse multiple search results for the same chunk
   */
  private fuseChunkResults(results: AdvancedSearchResult[]): AdvancedSearchResult {
    if (results.length === 1) return results[0];
    
    // Calculate fused scores
    const semanticResults = results.filter(r => r.searchMode === 'semantic');
    const keywordResults = results.filter(r => r.searchMode === 'keyword');
    const contextualResults = results.filter(r => r.searchMode === 'contextual');
    
    const semanticScore = semanticResults.length > 0 
      ? semanticResults.reduce((sum, r) => sum + r.relevance, 0) / semanticResults.length 
      : 0;
    
    const keywordScore = keywordResults.length > 0 
      ? keywordResults.reduce((sum, r) => sum + r.relevance, 0) / keywordResults.length 
      : 0;
    
    const contextualScore = contextualResults.length > 0 
      ? contextualResults.reduce((sum, r) => sum + r.relevance, 0) / contextualResults.length 
      : 0;
    
    // Weighted fusion
    const fusedRelevance = (
      semanticScore * 0.4 +
      keywordScore * 0.3 +
      contextualScore * 0.3
    );
    
    const baseResult = results[0];
    return {
      ...baseResult,
      relevance: fusedRelevance,
      searchMode: 'hybrid',
      confidence: fusedRelevance,
      metadata: {
        ...baseResult.metadata,
        resultRanking: 'hybrid_fusion'
      }
    };
  }

  /**
   * Rank and filter results with advanced algorithms
   */
  private async rankAndFilterResults(
    results: AdvancedSearchResult[],
    queryAnalysis: ReturnType<typeof this.analyzeQuery>,
    context?: SearchContext
  ): Promise<AdvancedSearchResult[]> {
    // Apply advanced ranking
    const rankedResults = results.map(result => ({
      ...result,
      relevance: this.calculateAdvancedRelevance(result, queryAnalysis, context)
    }));
    
    // Sort by relevance
    rankedResults.sort((a, b) => b.relevance - a.relevance);
    
    // Apply diversity filtering
    const diverseResults = this.applyDiversityFiltering(rankedResults);
    
    // Limit results
    return diverseResults.slice(0, ADVANCED_SEARCH_CONFIG.maxResults);
  }

  /**
   * Calculate advanced relevance with multiple factors
   */
  private calculateAdvancedRelevance(
    result: AdvancedSearchResult,
    queryAnalysis: ReturnType<typeof this.analyzeQuery>,
    context?: SearchContext
  ): number {
    const baseRelevance = result.relevance;
    const contextRelevance = result.contextRelevance;
    const userPreferenceScore = result.userPreferenceScore;
    const freshnessScore = result.freshnessScore;
    
    // Calculate intent alignment
    const intentAlignment = this.calculateIntentAlignment(result, queryAnalysis);
    
    // Calculate topic relevance
    const topicRelevance = this.calculateTopicRelevance(result, queryAnalysis);
    
    // Calculate entity matching
    const entityMatching = this.calculateEntityMatching(result, queryAnalysis);
    
    // Weighted combination
    const advancedRelevance = (
      baseRelevance * 0.35 +
      contextRelevance * 0.20 +
      userPreferenceScore * 0.15 +
      freshnessScore * 0.10 +
      intentAlignment * 0.10 +
      topicRelevance * 0.05 +
      entityMatching * 0.05
    );
    
    return Math.min(advancedRelevance, 1.0);
  }

  /**
   * Apply diversity filtering to avoid similar results
   */
  private applyDiversityFiltering(results: AdvancedSearchResult[]): AdvancedSearchResult[] {
    const diverseResults: AdvancedSearchResult[] = [];
    const similarityThreshold = 0.8;
    
    for (const result of results) {
      const isDiverse = diverseResults.every(existing => 
        this.calculateContentSimilarity(result.content, existing.content) < similarityThreshold
      );
      
      if (isDiverse) {
        diverseResults.push(result);
      }
    }
    
    return diverseResults;
  }

  /**
   * Learn from search interaction
   */
  private async learnFromSearch(
    query: string,
    results: AdvancedSearchResult[],
    userId: string
  ): Promise<void> {
    await this.learningEngine.learnFromSearch(query, results, userId);
  }

  // Helper methods
  private extractEntities(query: string): string[] {
    const entityPatterns = [
      /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g,
      /\b\d{4}\b/g,
      /\b[A-Z]{2,}\b/g
    ];
    
    const entities = new Set<string>();
    entityPatterns.forEach(pattern => {
      const matches = query.match(pattern) || [];
      matches.forEach(match => entities.add(match));
    });
    
    return Array.from(entities);
  }

  private detectTopics(query: string): string[] {
    const topicWords = ['technology', 'business', 'science', 'health', 'education', 'finance', 'art', 'sports'];
    return topicWords.filter(topic => query.toLowerCase().includes(topic));
  }

  private detectIntent(query: string): string {
    const lowerQuery = query.toLowerCase();
    
    if (/\b(how|what|why|when|where|who)\b/.test(lowerQuery)) return 'question';
    if (/\b(show|find|search|get|retrieve)\b/.test(lowerQuery)) return 'retrieval';
    if (/\b(explain|describe|define)\b/.test(lowerQuery)) return 'explanation';
    if (/\b(compare|difference|similar)\b/.test(lowerQuery)) return 'comparison';
    
    return 'general';
  }

  private analyzeSentiment(query: string): 'positive' | 'negative' | 'neutral' {
    const positiveWords = ['good', 'great', 'excellent', 'amazing', 'wonderful', 'beneficial'];
    const negativeWords = ['bad', 'terrible', 'awful', 'problem', 'issue', 'difficult'];
    
    const lowerQuery = query.toLowerCase();
    const positiveCount = positiveWords.filter(word => lowerQuery.includes(word)).length;
    const negativeCount = negativeWords.filter(word => lowerQuery.includes(word)).length;
    
    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';
    return 'neutral';
  }

  private calculateQueryComplexity(query: string): number {
    const words = query.split(/\s+/).length;
    const entities = this.extractEntities(query).length;
    const topics = this.detectTopics(query).length;
    
    return Math.min((words + entities + topics) / 10, 1.0);
  }

  private determineSearchMode(
    query: string,
    entities: string[],
    topics: string[],
    complexity: number
  ): string {
    if (entities.length > 2) return 'semantic';
    if (topics.length > 0) return 'contextual';
    if (complexity > 0.5) return 'hybrid';
    return 'keyword';
  }

  private extractContextKeywords(conversationHistory: string[]): string[] {
    const keywords: string[] = [];
    const recentMessages = conversationHistory.slice(-3);
    
    recentMessages.forEach(message => {
      const messageKeywords = this.extractKeywords(message);
      keywords.push(...messageKeywords);
    });
    
    return [...new Set(keywords)].slice(0, 5);
  }

  private getUserPreferenceKeywords(preferences: UserSearchPreferences): string[] {
    const keywords: string[] = [];
    
    // Add topic preferences
    preferences.topicPreferences.forEach((score, topic) => {
      if (score > 0.5) keywords.push(topic);
    });
    
    // Add document type preferences
    preferences.documentTypePreferences.forEach((score, type) => {
      if (score > 0.5) keywords.push(type);
    });
    
    return keywords.slice(0, 3);
  }

  private extractKeywords(text: string): string[] {
    const words = text.toLowerCase().match(/\b\w{4,}\b/g) || [];
    const wordFreq = new Map<string, number>();
    
    words.forEach(word => {
      wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
    });
    
    return Array.from(wordFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word]) => word);
  }

  private calculateSemanticSimilarity(query: string, content: string): number {
    const queryWords = new Set(query.toLowerCase().split(/\s+/));
    const contentWords = new Set(content.toLowerCase().split(/\s+/));
    
    const intersection = new Set([...queryWords].filter(word => contentWords.has(word)));
    const union = new Set([...queryWords, ...contentWords]);
    
    return union.size > 0 ? intersection.size / union.size : 0;
  }

  private calculateKeywordScore(queryKeywords: string[], content: string): number {
    const contentLower = content.toLowerCase();
    let score = 0;
    let matches = 0;
    
    for (const keyword of queryKeywords) {
      const count = (contentLower.match(new RegExp(keyword, 'g')) || []).length;
      if (count > 0) {
        score += count;
        matches++;
      }
    }
    
    return matches > 0 ? (matches / queryKeywords.length) + (score * 0.01) : 0;
  }

  private calculateContextualScore(
    query: string,
    chunk: any,
    userPreferences: UserSearchPreferences
  ): number {
    let score = 0;
    
    // Topic preference matching
    userPreferences.topicPreferences.forEach((preference, topic) => {
      if (chunk.content.toLowerCase().includes(topic.toLowerCase())) {
        score += preference * 0.3;
      }
    });
    
    // Document type preference matching
    userPreferences.documentTypePreferences.forEach((preference, type) => {
      if (chunk.metadata?.section?.includes(type.toLowerCase())) {
        score += preference * 0.2;
      }
    });
    
    // Recent query matching
    const recentQueries = userPreferences.lastQueries.slice(-3);
    recentQueries.forEach(recentQuery => {
      const similarity = this.calculateSemanticSimilarity(recentQuery, chunk.content);
      score += similarity * 0.1;
    });
    
    return Math.min(score, 1.0);
  }

  private calculateUserPreferenceScore(chunk: any, preferences: UserSearchPreferences): number {
    let score = 0;
    
    // Topic preferences
    preferences.topicPreferences.forEach((preference, topic) => {
      if (chunk.content.toLowerCase().includes(topic.toLowerCase())) {
        score += preference * 0.4;
      }
    });
    
    // Document type preferences
    preferences.documentTypePreferences.forEach((preference, type) => {
      if (chunk.metadata?.section?.includes(type.toLowerCase())) {
        score += preference * 0.3;
      }
    });
    
    // Semantic type preferences
    preferences.semanticTypePreferences.forEach((preference, type) => {
      if (chunk.semanticAnalysis?.type === type) {
        score += preference * 0.3;
      }
    });
    
    return Math.min(score, 1.0);
  }

  private calculateFreshnessScore(chunk: any): number {
    // Simple freshness calculation based on chunk creation time
    const now = Date.now();
    const chunkTime = chunk.metadata?.createdAt || now;
    const ageInDays = (now - chunkTime) / (1000 * 60 * 60 * 24);
    
    // Exponential decay: newer content gets higher scores
    return Math.exp(-ageInDays / 30); // 30-day half-life
  }

  private calculateIntentAlignment(result: AdvancedSearchResult, queryAnalysis: any): number {
    const resultIntent = result.semanticAnalysis.intent;
    const queryIntent = queryAnalysis.intent;
    
    if (resultIntent === queryIntent) return 1.0;
    
    // Intent relationships
    const intentRelationships = {
      'question': ['explanation', 'retrieval'],
      'retrieval': ['question', 'general'],
      'explanation': ['question', 'general'],
      'comparison': ['retrieval', 'general']
    };
    
    const related = intentRelationships[queryIntent as keyof typeof intentRelationships] || [];
    return related.includes(resultIntent) ? 0.7 : 0.3;
  }

  private calculateTopicRelevance(result: AdvancedSearchResult, queryAnalysis: any): number {
    const resultTopics = result.semanticAnalysis.topics;
    const queryTopics = queryAnalysis.topics;
    
    if (resultTopics.length === 0 || queryTopics.length === 0) return 0.5;
    
    const intersection = resultTopics.filter(topic => queryTopics.includes(topic));
    return intersection.length / Math.max(resultTopics.length, queryTopics.length);
  }

  private calculateEntityMatching(result: AdvancedSearchResult, queryAnalysis: any): number {
    const resultEntities = result.semanticAnalysis.entities;
    const queryEntities = queryAnalysis.entities;
    
    if (resultEntities.length === 0 || queryEntities.length === 0) return 0.5;
    
    const intersection = resultEntities.filter(entity => queryEntities.includes(entity));
    return intersection.length / Math.max(resultEntities.length, queryEntities.length);
  }

  private calculateContentSimilarity(content1: string, content2: string): number {
    const words1 = new Set(content1.toLowerCase().split(/\s+/));
    const words2 = new Set(content2.toLowerCase().split(/\s+/));
    
    const intersection = new Set([...words1].filter(word => words2.has(word)));
    const union = new Set([...words1, ...words2]);
    
    return union.size > 0 ? intersection.size / union.size : 0;
  }

  private getUserPreferences(userId: string): UserSearchPreferences {
    return this.userPreferences.get(userId) || {
      userId,
      preferredSearchModes: ['hybrid'],
      topicPreferences: new Map(),
      documentTypePreferences: new Map(),
      semanticTypePreferences: new Map(),
      lastQueries: [],
      successfulResults: [],
      learningRate: 0.1,
      lastUpdated: new Date()
    };
  }

  private async getChunk(chunkId: string): Promise<any> {
    // This would integrate with the localStorage manager
    // For now, return a mock chunk
    return {
      id: chunkId,
      content: 'Mock chunk content',
      metadata: {
        createdAt: Date.now(),
        section: 'mock_section'
      },
      semanticAnalysis: {
        type: 'concept',
        topics: [],
        entities: []
      }
    };
  }
}

/**
 * User Learning Engine
 * Platform AI Agents - Adaptive Learning
 */
class UserLearningEngine {
  private learningData: Map<string, any> = new Map();

  async learnFromSearch(
    query: string,
    results: AdvancedSearchResult[],
    userId: string
  ): Promise<void> {
    // Update search patterns
    this.updateSearchPatterns(userId, query, results);
    
    // Update topic preferences
    this.updateTopicPreferences(userId, query, results);
    
    // Update document type preferences
    this.updateDocumentTypePreferences(userId, results);
    
    // Update semantic type preferences
    this.updateSemanticTypePreferences(userId, results);
  }

  private updateSearchPatterns(userId: string, query: string, results: AdvancedSearchResult[]): void {
    const userData = this.getUserData(userId);
    
    // Add query to history
    userData.searchHistory = userData.searchHistory || [];
    userData.searchHistory.push({
      query,
      timestamp: Date.now(),
      resultCount: results.length,
      topResultRelevance: results[0]?.relevance || 0
    });
    
    // Keep only recent history
    userData.searchHistory = userData.searchHistory.slice(-50);
    
    this.learningData.set(userId, userData);
  }

  private updateTopicPreferences(userId: string, query: string, results: AdvancedSearchResult[]): void {
    const userData = this.getUserData(userId);
    const topics = this.extractTopics(query);
    
    topics.forEach(topic => {
      const currentPreference = userData.topicPreferences.get(topic) || 0;
      const newPreference = currentPreference + (results.length > 0 ? 0.1 : -0.05);
      userData.topicPreferences.set(topic, Math.max(0, Math.min(1, newPreference)));
    });
    
    this.learningData.set(userId, userData);
  }

  private updateDocumentTypePreferences(userId: string, results: AdvancedSearchResult[]): void {
    const userData = this.getUserData(userId);
    
    results.forEach(result => {
      const docType = result.metadata?.section || 'general';
      const currentPreference = userData.documentTypePreferences.get(docType) || 0;
      const newPreference = currentPreference + (result.relevance > 0.7 ? 0.1 : 0.01);
      userData.documentTypePreferences.set(docType, Math.max(0, Math.min(1, newPreference)));
    });
    
    this.learningData.set(userId, userData);
  }

  private updateSemanticTypePreferences(userId: string, results: AdvancedSearchResult[]): void {
    const userData = this.getUserData(userId);
    
    results.forEach(result => {
      const semanticType = result.semanticAnalysis?.intent || 'general';
      const currentPreference = userData.semanticTypePreferences.get(semanticType) || 0;
      const newPreference = currentPreference + (result.relevance > 0.7 ? 0.1 : 0.01);
      userData.semanticTypePreferences.set(semanticType, Math.max(0, Math.min(1, newPreference)));
    });
    
    this.learningData.set(userId, userData);
  }

  private getUserData(userId: string): any {
    if (!this.learningData.has(userId)) {
      this.learningData.set(userId, {
        searchHistory: [],
        topicPreferences: new Map(),
        documentTypePreferences: new Map(),
        semanticTypePreferences: new Map()
      });
    }
    return this.learningData.get(userId);
  }

  private extractTopics(query: string): string[] {
    const topicWords = ['technology', 'business', 'science', 'health', 'education', 'finance', 'art', 'sports'];
    return topicWords.filter(topic => query.toLowerCase().includes(topic));
  }
}

 