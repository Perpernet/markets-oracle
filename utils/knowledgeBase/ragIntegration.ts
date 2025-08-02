import { enhancedLocalStorageManager } from './enhancedLocalStorageManager';
import { AdvancedSearchEngine } from './advancedSearchEngine';
import { RAGContext, SearchResult, EnhancedDocument } from '../../types/knowledgeBase';

/**
 * RAG Integration Manager
 * Connects knowledge base documents to chat responses
 */
export class RAGIntegrationManager {
  private static instance: RAGIntegrationManager;
  private searchEngine: AdvancedSearchEngine;

  private constructor() {
    this.searchEngine = new AdvancedSearchEngine();
  }

  public static getInstance(): RAGIntegrationManager {
    if (!RAGIntegrationManager.instance) {
      RAGIntegrationManager.instance = new RAGIntegrationManager();
    }
    return RAGIntegrationManager.instance;
  }

  /**
   * Get relevant context from knowledge base for a user query
   */
  async getRAGContext(
    query: string, 
    userId: string, 
    conversationHistory: string[] = [],
    maxChunks: number = 5
  ): Promise<RAGContext> {
    try {
      console.log('🔍 RAG: Getting context for query:', query.substring(0, 100) + '...');
      
      // Get user's documents
      const documents = enhancedLocalStorageManager.getUserDocuments(userId);
      
      if (documents.length === 0) {
        console.log('📚 RAG: No documents found for user');
        return this.createEmptyContext();
      }

      // Search for relevant chunks
      const searchResults = await this.searchEngine.enhancedSearch(
        query,
        userId,
        {
          conversationHistory,
          maxResults: maxChunks * 2, // Get more results for better selection
          includeMetadata: true
        }
      );

      if (searchResults.length === 0) {
        console.log('🔍 RAG: No relevant chunks found');
        return this.createEmptyContext();
      }

      // Select the most relevant chunks
      const selectedChunks = this.selectOptimalChunks(searchResults, maxChunks);
      
      // Build context from selected chunks
      const context = this.buildContext(selectedChunks, query);
      
      // Calculate confidence score
      const confidence = this.calculateConfidence(selectedChunks, query);
      
      // Get source documents
      const sources = this.getSourceDocuments(selectedChunks);

      const ragContext: RAGContext = {
        context,
        sources,
        confidence,
        metadata: {
          totalDocuments: documents.length,
          totalChunks: documents.reduce((sum, doc) => sum + doc.chunks.length, 0),
          processingTime: Date.now(),
          chunksUsed: selectedChunks.length,
          searchResultsCount: searchResults.length
        }
      };

      console.log(`📚 RAG: Context generated with ${selectedChunks.length} chunks, confidence: ${confidence.toFixed(2)}`);
      
      return ragContext;

    } catch (error) {
      console.error('❌ RAG: Error getting context:', error);
      return this.createEmptyContext();
    }
  }

  /**
   * Select optimal chunks based on relevance and diversity
   */
  private selectOptimalChunks(searchResults: SearchResult[], maxChunks: number): SearchResult[] {
    // Sort by relevance score
    const sortedResults = searchResults.sort((a, b) => b.relevanceScore - a.relevanceScore);
    
    const selected: SearchResult[] = [];
    const usedDocuments = new Set<string>();
    
    // First pass: select top results from different documents
    for (const result of sortedResults) {
      if (selected.length >= maxChunks) break;
      
      const documentId = result.documentId;
      
      // Prefer diversity - don't take too many chunks from the same document
      const chunksFromDocument = selected.filter(r => r.documentId === documentId).length;
      
      if (chunksFromDocument < 2) { // Max 2 chunks per document
        selected.push(result);
        usedDocuments.add(documentId);
      }
    }
    
    // Second pass: fill remaining slots with best remaining results
    for (const result of sortedResults) {
      if (selected.length >= maxChunks) break;
      
      if (!selected.includes(result)) {
        selected.push(result);
      }
    }
    
    return selected.slice(0, maxChunks);
  }

  /**
   * Build context string from selected chunks
   */
  private buildContext(chunks: SearchResult[], query: string): string {
    if (chunks.length === 0) return '';
    
    const contextParts: string[] = [];
    
    // Add header
    contextParts.push('📚 RELEVANT DOCUMENT CONTEXT:');
    contextParts.push('');
    
    // Add each chunk with source information
    chunks.forEach((chunk, index) => {
      const sourceInfo = `[Source: ${chunk.documentName}]`;
      const relevanceInfo = `[Relevance: ${(chunk.relevanceScore * 100).toFixed(1)}%]`;
      
      contextParts.push(`${index + 1}. ${sourceInfo} ${relevanceInfo}`);
      contextParts.push(chunk.content);
      contextParts.push('');
    });
    
    // Add footer with instructions
    contextParts.push('💡 INSTRUCTIONS: Use the above context to provide accurate and helpful responses. If the context is relevant to the user\'s question, incorporate it naturally into your response. If the context is not relevant, respond based on your general knowledge.');
    
    return contextParts.join('\n');
  }

  /**
   * Calculate confidence score for the RAG context
   */
  private calculateConfidence(chunks: SearchResult[], query: string): number {
    if (chunks.length === 0) return 0;
    
    // Average relevance score
    const avgRelevance = chunks.reduce((sum, chunk) => sum + chunk.relevanceScore, 0) / chunks.length;
    
    // Boost confidence if we have multiple relevant chunks
    const diversityBonus = Math.min(chunks.length / 3, 0.2); // Max 20% bonus for diversity
    
    // Boost confidence for higher relevance scores
    const relevanceBonus = avgRelevance * 0.3; // Max 30% bonus for high relevance
    
    const confidence = Math.min(avgRelevance + diversityBonus + relevanceBonus, 1.0);
    
    return confidence;
  }

  /**
   * Get source documents for the selected chunks
   */
  private getSourceDocuments(chunks: SearchResult[]): SearchResult[] {
    // Return unique documents
    const uniqueDocuments = new Map<string, SearchResult>();
    
    chunks.forEach(chunk => {
      if (!uniqueDocuments.has(chunk.documentId)) {
        uniqueDocuments.set(chunk.documentId, {
          ...chunk,
          content: chunk.documentName // Use document name instead of chunk content for sources
        });
      }
    });
    
    return Array.from(uniqueDocuments.values());
  }

  /**
   * Create empty context when no relevant documents are found
   */
  private createEmptyContext(): RAGContext {
    return {
      context: '',
      sources: [],
      confidence: 0,
      metadata: {
        totalDocuments: 0,
        totalChunks: 0,
        processingTime: Date.now(),
        chunksUsed: 0,
        searchResultsCount: 0
      }
    };
  }

  /**
   * Check if user has any documents uploaded
   */
  hasDocuments(userId: string): boolean {
    const documents = enhancedLocalStorageManager.getUserDocuments(userId);
    return documents.length > 0;
  }

  /**
   * Get document statistics for a user
   */
  getDocumentStats(userId: string): {
    totalDocuments: number;
    totalChunks: number;
    totalSize: number;
  } {
    const documents = enhancedLocalStorageManager.getUserDocuments(userId);
    
    return {
      totalDocuments: documents.length,
      totalChunks: documents.reduce((sum, doc) => sum + doc.chunks.length, 0),
      totalSize: documents.reduce((sum, doc) => sum + doc.size, 0)
    };
  }
}

// Export singleton instance
export const ragIntegrationManager = RAGIntegrationManager.getInstance(); 