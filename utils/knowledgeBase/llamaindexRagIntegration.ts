// 🧠 LlamaIndex RAG Integration for Platform AI Agents
// Professional-grade document retrieval and context generation

import { llamaindexManager } from '../llamaindex/LlamaIndexManager';
import { RAGContext, SearchResult } from '../../types/knowledgeBase';

/**
 * LlamaIndex RAG Integration Manager
 * Platform AI Agents - Professional RAG Implementation
 */
export class LlamaIndexRAGManager {
  private static instance: LlamaIndexRAGManager;
  private userDocuments: Map<string, Set<string>> = new Map(); // userId -> Set<documentId>

  private constructor() {}

  static getInstance(): LlamaIndexRAGManager {
    if (!LlamaIndexRAGManager.instance) {
      LlamaIndexRAGManager.instance = new LlamaIndexRAGManager();
    }
    return LlamaIndexRAGManager.instance;
  }

  /**
   * Check if user has documents
   */
  hasDocuments(userId: string): boolean {
    const documents = this.userDocuments.get(userId);
    return documents ? documents.size > 0 : false;
  }

  /**
   * Get RAG context for user query
   * Platform AI Agents - Professional RAG retrieval
   */
  async getRAGContext(
    query: string,
    userId: string,
    conversationHistory: string[] = [],
    maxChunks: number = 5
  ): Promise<RAGContext> {
    try {
      console.log(`🧠 LlamaIndex RAG: Getting context for query: "${query}"`);
      
      // Get user's document IDs
      const userDocIds = this.userDocuments.get(userId);
      if (!userDocIds || userDocIds.size === 0) {
        console.log('📚 LlamaIndex RAG: No documents found for user');
        return {
          context: '',
          confidence: 0,
          sources: [],
          metadata: {
            queryTime: 0,
            documentsQueried: 0,
            chunksRetrieved: 0
          }
        };
      }

      // Query documents using LlamaIndex
      const queryResult = await llamaindexManager.queryDocuments(
        query,
        userId,
        Array.from(userDocIds)
      );

      // Build context from query results
      const context = this.buildContextFromResults(queryResult, maxChunks);
      
      // Calculate confidence based on query results
      const confidence = this.calculateConfidence(queryResult);

      const ragContext: RAGContext = {
        context,
        confidence,
        sources: queryResult.sources.map(source => ({
          documentId: source.documentId,
          filename: source.filename,
          content: source.content,
          score: source.score
        })),
        metadata: {
          queryTime: queryResult.metadata.queryTime,
          documentsQueried: userDocIds.size,
          chunksRetrieved: queryResult.sources.length
        }
      };

      console.log(`✅ LlamaIndex RAG: Context generated`, {
        contextLength: context.length,
        confidence,
        sources: ragContext.sources.length,
        queryTime: ragContext.metadata.queryTime
      });

      return ragContext;

    } catch (error) {
      console.error(`❌ LlamaIndex RAG: Error getting context:`, error);
      
      return {
        context: '',
        confidence: 0,
        sources: [],
        metadata: {
          queryTime: 0,
          documentsQueried: 0,
          chunksRetrieved: 0
        }
      };
    }
  }

  /**
   * Process and index document
   * Platform AI Agents - Professional document processing
   */
  async processDocument(
    filePath: string,
    userId: string,
    documentId: string
  ): Promise<{
    success: boolean;
    documentId: string;
    chunks: number;
    processingTime: number;
    error?: string;
  }> {
    try {
      console.log(`🧠 LlamaIndex RAG: Processing document ${documentId} for user ${userId}`);
      
      // Process document with LlamaIndex
      const result = await llamaindexManager.processDocument(
        filePath,
        userId,
        documentId
      );

      // Add document to user's document set
      if (!this.userDocuments.has(userId)) {
        this.userDocuments.set(userId, new Set());
      }
      this.userDocuments.get(userId)!.add(documentId);

      console.log(`✅ LlamaIndex RAG: Document processed successfully`, {
        documentId,
        chunks: result.chunks,
        processingTime: result.processingTime
      });

      return {
        success: true,
        documentId,
        chunks: result.chunks,
        processingTime: result.processingTime
      };

    } catch (error) {
      console.error(`❌ LlamaIndex RAG: Failed to process document:`, error);
      
      return {
        success: false,
        documentId,
        chunks: 0,
        processingTime: 0,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Search documents for specific information
   * Platform AI Agents - Advanced document search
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
      console.log(`🔍 LlamaIndex RAG: Searching documents for: "${query}"`);
      
      // Get user's document IDs (apply filters if provided)
      let userDocIds = this.userDocuments.get(userId);
      if (!userDocIds) {
        return [];
      }

      // Apply filters
      if (filters?.documentIds) {
        userDocIds = new Set(
          Array.from(userDocIds).filter(id => filters.documentIds!.includes(id))
        );
      }

      if (userDocIds.size === 0) {
        return [];
      }

      // Query documents
      const queryResult = await llamaindexManager.queryDocuments(
        query,
        userId,
        Array.from(userDocIds)
      );

      // Convert to SearchResult format
      const searchResults: SearchResult[] = queryResult.sources.map(source => ({
        documentId: source.documentId,
        filename: source.filename,
        content: source.content,
        score: source.score,
        metadata: {
          page: source.page,
          section: this.extractSection(source.content),
          timestamp: new Date()
        }
      }));

      console.log(`✅ LlamaIndex RAG: Search completed`, {
        query,
        results: searchResults.length,
        topScore: searchResults[0]?.score || 0
      });

      return searchResults;

    } catch (error) {
      console.error(`❌ LlamaIndex RAG: Search failed:`, error);
      return [];
    }
  }

  /**
   * Remove document from user's knowledge base
   */
  async removeDocument(userId: string, documentId: string): Promise<boolean> {
    try {
      console.log(`🗑️ LlamaIndex RAG: Removing document ${documentId} for user ${userId}`);
      
      // Remove from user's document set
      const userDocs = this.userDocuments.get(userId);
      if (userDocs) {
        userDocs.delete(documentId);
      }

      // Clean up LlamaIndex resources
      await llamaindexManager.cleanup(userId, documentId);

      console.log(`✅ LlamaIndex RAG: Document removed successfully`);
      return true;

    } catch (error) {
      console.error(`❌ LlamaIndex RAG: Failed to remove document:`, error);
      return false;
    }
  }

  /**
   * Get user's document statistics
   */
  getUserStats(userId: string): {
    totalDocuments: number;
    totalChunks: number;
    storageSize: number;
    lastUpdated: Date;
  } {
    const documents = this.userDocuments.get(userId);
    const totalDocuments = documents ? documents.size : 0;

    return {
      totalDocuments,
      totalChunks: totalDocuments * 10, // Estimate
      storageSize: totalDocuments * 1024 * 1024, // Estimate 1MB per doc
      lastUpdated: new Date()
    };
  }

  /**
   * Build context from LlamaIndex query results
   */
  private buildContextFromResults(
    queryResult: any,
    maxChunks: number
  ): string {
    try {
      const sources = queryResult.sources || [];
      const relevantSources = sources
        .sort((a: any, b: any) => b.score - a.score)
        .slice(0, maxChunks);

      if (relevantSources.length === 0) {
        return '';
      }

      // Build context from relevant sources
      const contextParts = relevantSources.map((source: any, index: number) => {
        const content = source.content || '';
        const filename = source.filename || 'Unknown';
        const score = source.score || 0;
        
        return `[Source ${index + 1}: ${filename} (relevance: ${(score * 100).toFixed(1)}%)]
${content}

`;
      });

      const context = contextParts.join('\n---\n');
      
      return `📚 RELEVANT DOCUMENT CONTEXT:
${context}
📝 Use the above information to provide accurate and helpful responses. Cite sources when appropriate.`;

    } catch (error) {
      console.error(`❌ LlamaIndex RAG: Error building context:`, error);
      return '';
    }
  }

  /**
   * Calculate confidence based on query results
   */
  private calculateConfidence(queryResult: any): number {
    try {
      const sources = queryResult.sources || [];
      
      if (sources.length === 0) {
        return 0;
      }

      // Calculate confidence based on:
      // 1. Number of relevant sources
      // 2. Average relevance score
      // 3. Query response quality
      
      const avgScore = sources.reduce((sum: number, source: any) => 
        sum + (source.score || 0), 0) / sources.length;
      
      const hasGoodResponse = queryResult.answer && 
        queryResult.answer.length > 50 && 
        !queryResult.answer.includes('No relevant information');

      let confidence = avgScore * 0.7; // 70% weight on relevance score
      
      if (sources.length >= 2) {
        confidence += 0.2; // 20% bonus for multiple sources
      }
      
      if (hasGoodResponse) {
        confidence += 0.1; // 10% bonus for good response
      }

      return Math.min(confidence, 1.0); // Cap at 1.0

    } catch (error) {
      console.error(`❌ LlamaIndex RAG: Error calculating confidence:`, error);
      return 0;
    }
  }

  /**
   * Extract section from content
   */
  private extractSection(content: string): string {
    try {
      // Simple section extraction (can be enhanced)
      const lines = content.split('\n');
      for (const line of lines) {
        if (line.match(/^[A-Z][A-Za-z\s]+:$/)) {
          return line.replace(':', '').trim();
        }
      }
      return 'General';
    } catch (error) {
      return 'General';
    }
  }

  /**
   * Get system statistics
   */
  getSystemStats(): {
    totalUsers: number;
    totalDocuments: number;
    totalIndices: number;
    memoryUsage: number;
  } {
    const llamaindexStats = llamaindexManager.getStats();
    
    return {
      totalUsers: this.userDocuments.size,
      totalDocuments: Array.from(this.userDocuments.values())
        .reduce((sum, docs) => sum + docs.size, 0),
      totalIndices: llamaindexStats.totalIndices,
      memoryUsage: llamaindexStats.memoryUsage
    };
  }
}

// Export singleton instance
export const llamaindexRagManager = LlamaIndexRAGManager.getInstance(); 