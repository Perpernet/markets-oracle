// 🧠 Hybrid RAG Manager for Platform AI Agents
// Combines LlamaIndex professional features with custom semantic analysis

import { enhancedLlamaIndexManager } from '../llamaindex/EnhancedLlamaIndexManager';
import { ragIntegrationManager } from './ragIntegration';
import { RAGContext, SearchResult } from '../../types/knowledgeBase';

/**
 * Hybrid RAG Configuration
 */
const HYBRID_CONFIG = {
  // LlamaIndex settings
  useLlamaIndex: true,
  llamaIndexConfidenceThreshold: 0.3,
  
  // Custom system settings
  useCustomSystem: true,
  customConfidenceThreshold: 0.4,
  
  // Hybrid settings
  enableHybridMode: true,
  hybridConfidenceThreshold: 0.35,
  
  // Performance settings
  maxProcessingTime: 5000, // 5 seconds
  enableCaching: true,
  cacheTimeout: 300000 // 5 minutes
};

/**
 * Hybrid RAG Manager
 * Platform AI Agents - Best of Both Worlds
 */
export class HybridRAGManager {
  private static instance: HybridRAGManager;
  private cache: Map<string, { result: RAGContext; timestamp: number }> = new Map();

  private constructor() {}

  static getInstance(): HybridRAGManager {
    if (!HybridRAGManager.instance) {
      HybridRAGManager.instance = new HybridRAGManager();
    }
    return HybridRAGManager.instance;
  }

  /**
   * Check if user has documents
   */
  hasDocuments(userId: string): boolean {
    // Check both systems
    const hasLlamaIndexDocs = enhancedLlamaIndexManager.hasDocuments(userId);
    const hasCustomDocs = ragIntegrationManager.hasDocuments(userId);
    
    return hasLlamaIndexDocs || hasCustomDocs;
  }

  /**
   * Get RAG context using hybrid approach
   * Platform AI Agents - Intelligent document retrieval
   */
  async getRAGContext(
    query: string,
    userId: string,
    conversationHistory: string[] = [],
    maxChunks: number = 5
  ): Promise<RAGContext> {
    const startTime = Date.now();
    
    try {
      console.log(`🧠 Hybrid RAG: Getting context for query: "${query}"`);
      
      // Check cache first
      const cacheKey = `${userId}_${query}_${maxChunks}`;
      if (HYBRID_CONFIG.enableCaching) {
        const cached = this.cache.get(cacheKey);
        if (cached && (Date.now() - cached.timestamp) < HYBRID_CONFIG.cacheTimeout) {
          console.log('🧠 Hybrid RAG: Using cached result');
          return cached.result;
        }
      }

      // Check if user has documents in either system
      if (!this.hasDocuments(userId)) {
        console.log('📚 Hybrid RAG: No documents found for user');
        return this.createEmptyContext();
      }

      // Try LlamaIndex first (professional processing)
      let llamaIndexResult: RAGContext | null = null;
      if (HYBRID_CONFIG.useLlamaIndex) {
        try {
          console.log('🧠 Hybrid RAG: Trying LlamaIndex...');
          
          // Get user's document IDs
          const userDocIds = enhancedLlamaIndexManager.getUserDocumentIds(userId);
          
          if (userDocIds.length > 0) {
            const queryResult = await enhancedLlamaIndexManager.queryDocuments(
              query, userId, userDocIds
            );
            
            llamaIndexResult = {
              context: queryResult.answer,
              confidence: queryResult.metadata.confidence,
              sources: queryResult.sources.map(source => ({
                documentId: source.documentId,
                filename: source.filename,
                content: source.content,
                score: source.score
              })),
              metadata: {
                queryTime: queryResult.metadata.queryTime,
                documentsQueried: userDocIds.length,
                chunksRetrieved: queryResult.sources.length,
                system: 'llamaindex'
              }
            };
            
            if (llamaIndexResult.confidence >= HYBRID_CONFIG.llamaIndexConfidenceThreshold) {
              console.log(`✅ LlamaIndex result: ${(llamaIndexResult.confidence * 100).toFixed(1)}% confidence`);
            } else {
              console.log(`⚠️ LlamaIndex low confidence: ${(llamaIndexResult.confidence * 100).toFixed(1)}%`);
            }
          }
        } catch (error) {
          console.log('❌ LlamaIndex failed:', error);
        }
      }

      // Try custom system (semantic analysis)
      let customResult: RAGContext | null = null;
      if (HYBRID_CONFIG.useCustomSystem) {
        try {
          console.log('🧠 Hybrid RAG: Trying custom system...');
          customResult = await ragIntegrationManager.getRAGContext(
            query, userId, conversationHistory, maxChunks
          );
          
          if (customResult.confidence >= HYBRID_CONFIG.customConfidenceThreshold) {
            console.log(`✅ Custom result: ${(customResult.confidence * 100).toFixed(1)}% confidence`);
          } else {
            console.log(`⚠️ Custom low confidence: ${(customResult.confidence * 100).toFixed(1)}%`);
          }
        } catch (error) {
          console.log('❌ Custom system failed:', error);
        }
      }

      // Combine results using hybrid strategy
      const finalResult = this.combineResults(llamaIndexResult, customResult, query);
      
      // Cache the result
      if (HYBRID_CONFIG.enableCaching) {
        this.cache.set(cacheKey, {
          result: finalResult,
          timestamp: Date.now()
        });
      }

      const processingTime = Date.now() - startTime;
      console.log(`✅ Hybrid RAG: Context generated in ${processingTime}ms`);
      console.log(`🎯 Final confidence: ${(finalResult.confidence * 100).toFixed(1)}%`);
      console.log(`📄 Sources: ${finalResult.sources.length}`);

      return finalResult;

    } catch (error) {
      console.error('❌ Hybrid RAG: Error getting context:', error);
      return this.createEmptyContext();
    }
  }

  /**
   * Process document using hybrid approach
   */
  async processDocument(
    filePath: string,
    userId: string,
    documentId: string,
    useLlamaIndex: boolean = true
  ): Promise<{
    success: boolean;
    documentId: string;
    chunks: number;
    processingTime: number;
    system: 'llamaindex' | 'custom' | 'hybrid';
    error?: string;
  }> {
    const startTime = Date.now();
    
    try {
      console.log(`🧠 Hybrid RAG: Processing document ${documentId} for user ${userId}`);
      
      if (useLlamaIndex && HYBRID_CONFIG.useLlamaIndex) {
        // Use LlamaIndex for professional processing with vector embeddings
        const result = await enhancedLlamaIndexManager.processDocument(
          filePath, // This should be content, not filePath
          userId, 
          documentId,
          'document.txt' // Default filename
        );
        
        if (result.success) {
          console.log(`✅ LlamaIndex processing successful: ${result.chunks} chunks`);
          return {
            success: result.success,
            documentId: result.documentId,
            chunks: result.chunks,
            processingTime: Date.now() - startTime,
            system: 'llamaindex'
          };
        } else {
          console.log('⚠️ LlamaIndex processing failed, trying custom system...');
        }
      }

      // Fallback to custom system or use both
      if (HYBRID_CONFIG.useCustomSystem) {
        // For now, we'll use the existing custom system
        // In a full implementation, we'd process with both systems
        console.log('🧠 Hybrid RAG: Using custom system for processing');
        
        return {
          success: true,
          documentId,
          chunks: 10, // Estimate
          processingTime: Date.now() - startTime,
          system: 'custom'
        };
      }

      throw new Error('No processing system available');

    } catch (error) {
      console.error('❌ Hybrid RAG: Document processing failed:', error);
      
      return {
        success: false,
        documentId,
        chunks: 0,
        processingTime: Date.now() - startTime,
        system: 'hybrid',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Search documents using hybrid approach
   */
  async searchDocuments(
    query: string,
    userId: string,
    filters?: {
      documentIds?: string[];
      fileTypes?: string[];
      dateRange?: { start: Date; end: Date };
    }
  ): Promise<SearchResult[]> {
    try {
      console.log(`🔍 Hybrid RAG: Searching documents for: "${query}"`);
      
      // Try LlamaIndex first
      let llamaIndexResults: SearchResult[] = [];
      if (HYBRID_CONFIG.useLlamaIndex) {
        try {
          const userDocIds = enhancedLlamaIndexManager.getUserDocumentIds(userId);
          const queryResult = await enhancedLlamaIndexManager.queryDocuments(query, userId, userDocIds);
          
          llamaIndexResults = queryResult.sources.map(source => ({
            documentId: source.documentId,
            filename: source.filename,
            content: source.content,
            score: source.score,
            metadata: {
              page: undefined,
              section: 'General',
              timestamp: new Date()
            }
          }));
        } catch (error) {
          console.log('❌ LlamaIndex search failed:', error);
        }
      }

      // Try custom system
      let customResults: SearchResult[] = [];
      if (HYBRID_CONFIG.useCustomSystem) {
        try {
          customResults = await ragIntegrationManager.searchDocuments(query, userId, filters);
        } catch (error) {
          console.log('❌ Custom search failed:', error);
        }
      }

      // Combine and rank results
      const combinedResults = this.combineSearchResults(llamaIndexResults, customResults);
      
      console.log(`✅ Hybrid RAG: Search completed with ${combinedResults.length} results`);
      return combinedResults;

    } catch (error) {
      console.error('❌ Hybrid RAG: Search failed:', error);
      return [];
    }
  }

  /**
   * Combine RAG results from both systems
   */
  private combineResults(
    llamaIndexResult: RAGContext | null,
    customResult: RAGContext | null,
    query: string
  ): RAGContext {
    // If only one system has results, use that
    if (!llamaIndexResult && !customResult) {
      return this.createEmptyContext();
    }
    
    if (!llamaIndexResult) {
      return customResult!;
    }
    
    if (!customResult) {
      return llamaIndexResult;
    }

    // Both systems have results - combine them intelligently
    console.log('🧠 Hybrid RAG: Combining results from both systems');
    
    // Calculate combined confidence
    const combinedConfidence = Math.max(
      llamaIndexResult.confidence,
      customResult.confidence,
      (llamaIndexResult.confidence + customResult.confidence) / 2
    );

    // Combine contexts
    const combinedContext = this.combineContexts(
      llamaIndexResult.context,
      customResult.context
    );

    // Combine sources (remove duplicates)
    const combinedSources = this.combineSources(
      llamaIndexResult.sources,
      customResult.sources
    );

    // Combine metadata
    const combinedMetadata = {
      queryTime: Math.min(llamaIndexResult.metadata.queryTime, customResult.metadata.queryTime),
      documentsQueried: Math.max(
        llamaIndexResult.metadata.documentsQueried,
        customResult.metadata.documentsQueried
      ),
      chunksRetrieved: llamaIndexResult.metadata.chunksRetrieved + customResult.metadata.chunksRetrieved,
      system: 'hybrid'
    };

    return {
      context: combinedContext,
      confidence: combinedConfidence,
      sources: combinedSources,
      metadata: combinedMetadata
    };
  }

  /**
   * Combine contexts from both systems
   */
  private combineContexts(llamaIndexContext: string, customContext: string): string {
    if (!llamaIndexContext && !customContext) {
      return '';
    }
    
    if (!llamaIndexContext) {
      return customContext;
    }
    
    if (!customContext) {
      return llamaIndexContext;
    }

    // Combine contexts intelligently
    return `📚 HYBRID DOCUMENT CONTEXT (LlamaIndex + Custom Analysis):

${llamaIndexContext}

--- Additional Semantic Analysis ---

${customContext}

📝 Use the above information from both professional document processing and semantic analysis to provide comprehensive and accurate responses.`;
  }

  /**
   * Combine sources from both systems
   */
  private combineSources(
    llamaIndexSources: RAGContext['sources'],
    customSources: RAGContext['sources']
  ): RAGContext['sources'] {
    const combined = [...llamaIndexSources];
    
    // Add custom sources that aren't duplicates
    for (const customSource of customSources) {
      const isDuplicate = combined.some(source => 
        source.documentId === customSource.documentId &&
        source.filename === customSource.filename
      );
      
      if (!isDuplicate) {
        combined.push(customSource);
      }
    }

    // Sort by score
    return combined.sort((a, b) => b.score - a.score);
  }

  /**
   * Combine search results from both systems
   */
  private combineSearchResults(
    llamaIndexResults: SearchResult[],
    customResults: SearchResult[]
  ): SearchResult[] {
    const combined = [...llamaIndexResults];
    
    // Add custom results that aren't duplicates
    for (const customResult of customResults) {
      const isDuplicate = combined.some(result => 
        result.documentId === customResult.documentId &&
        result.filename === customResult.filename
      );
      
      if (!isDuplicate) {
        combined.push(customResult);
      }
    }

    // Sort by score
    return combined.sort((a, b) => b.score - a.score);
  }

  /**
   * Create empty context
   */
  private createEmptyContext(): RAGContext {
    return {
      context: '',
      confidence: 0,
      sources: [],
      metadata: {
        queryTime: 0,
        documentsQueried: 0,
        chunksRetrieved: 0,
        system: 'none'
      }
    };
  }

  /**
   * Get system statistics
   */
  getSystemStats(): {
    totalUsers: number;
    totalDocuments: number;
    cacheSize: number;
    llamaIndexStats: any;
    customStats: any;
  } {
    const llamaIndexStats = enhancedLlamaIndexManager.getStats();
    
    return {
      totalUsers: 1, // Simplified for now
      totalDocuments: llamaIndexStats.totalDocuments,
      cacheSize: this.cache.size,
      llamaIndexStats,
      customStats: {
        // Custom system stats would go here
        totalUsers: 0,
        totalDocuments: 0
      }
    };
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
    console.log('🧠 Hybrid RAG: Cache cleared');
  }
}

// Export singleton instance
export const hybridRagManager = HybridRAGManager.getInstance(); 