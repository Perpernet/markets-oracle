// 🧠 Simple LlamaIndex Manager for Platform AI Agents
// Simplified implementation for current LlamaIndex package structure

import { 
  Document, 
  SentenceSplitter,
  OpenAIEmbedding,
  VectorStoreIndex,
  ServiceContext
} from 'llamaindex';

/**
 * Simple LlamaIndex Configuration
 */
const SIMPLE_LLAMAINDEX_CONFIG = {
  chunkSize: 1024,
  chunkOverlap: 200,
  embeddingModel: 'text-embedding-ada-002',
  similarityTopK: 5
};

/**
 * Simple Document Processing Result
 */
interface SimpleProcessedDocumentResult {
  documentId: string;
  filename: string;
  chunks: number;
  tokens: number;
  processingTime: number;
  success: boolean;
}

/**
 * Simple Query Result
 */
interface SimpleQueryResult {
  answer: string;
  sources: Array<{
    documentId: string;
    filename: string;
    content: string;
    score: number;
  }>;
  metadata: {
    queryTime: number;
    tokensUsed: number;
    confidence: number;
  };
}

/**
 * Simple LlamaIndex Manager
 * Platform AI Agents - Basic LlamaIndex Integration
 */
export class SimpleLlamaIndexManager {
  private static instance: SimpleLlamaIndexManager;
  private documents: Map<string, Document[]> = new Map();
  private indices: Map<string, VectorStoreIndex> = new Map();

  private constructor() {}

  static getInstance(): SimpleLlamaIndexManager {
    if (!SimpleLlamaIndexManager.instance) {
      SimpleLlamaIndexManager.instance = new SimpleLlamaIndexManager();
    }
    return SimpleLlamaIndexManager.instance;
  }

  /**
   * Process document with LlamaIndex
   */
  async processDocument(
    content: string,
    userId: string,
    documentId: string,
    filename: string
  ): Promise<SimpleProcessedDocumentResult> {
    const startTime = Date.now();
    
    try {
      console.log(`🧠 Simple LlamaIndex: Processing document ${documentId}`);
      
      // Create document
      const document = new Document({
        text: content,
        metadata: {
          filename,
          documentId,
          userId
        }
      });

      // Create text splitter
      const textSplitter = new SentenceSplitter({
        chunkSize: SIMPLE_LLAMAINDEX_CONFIG.chunkSize,
        chunkOverlap: SIMPLE_LLAMAINDEX_CONFIG.chunkOverlap
      });

      // Split document into nodes
      const nodes = textSplitter.splitDocuments([document]);
      console.log(`📄 Created ${nodes.length} nodes from document`);

      // Store document
      const key = `${userId}_${documentId}`;
      this.documents.set(key, [document]);

      // Create simple index (in a full implementation, we'd use VectorStoreIndex)
      // For now, we'll just store the nodes
      console.log(`✅ Document processed successfully: ${nodes.length} chunks`);

      return {
        documentId,
        filename,
        chunks: nodes.length,
        tokens: Math.ceil(content.length / 4),
        processingTime: Date.now() - startTime,
        success: true
      };

    } catch (error) {
      console.error(`❌ Failed to process document: ${error}`);
      
      return {
        documentId,
        filename,
        chunks: 0,
        tokens: 0,
        processingTime: Date.now() - startTime,
        success: false
      };
    }
  }

  /**
   * Query documents
   */
  async queryDocuments(
    query: string,
    userId: string,
    documentIds: string[]
  ): Promise<SimpleQueryResult> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 Simple LlamaIndex: Querying documents for "${query}"`);
      
      // Get relevant documents
      const relevantDocs: Document[] = [];
      
      for (const docId of documentIds) {
        const key = `${userId}_${docId}`;
        const docs = this.documents.get(key);
        if (docs) {
          relevantDocs.push(...docs);
        }
      }

      if (relevantDocs.length === 0) {
        return {
          answer: 'No relevant documents found.',
          sources: [],
          metadata: {
            queryTime: Date.now() - startTime,
            tokensUsed: 0,
            confidence: 0
          }
        };
      }

      // Simple search implementation
      const searchResults = this.simpleSearch(query, relevantDocs);
      
      const result: SimpleQueryResult = {
        answer: `Based on the documents, here's what I found: ${searchResults.map(r => r.content.substring(0, 100)).join('... ')}`,
        sources: searchResults.map(r => ({
          documentId: r.documentId,
          filename: r.filename,
          content: r.content,
          score: r.score
        })),
        metadata: {
          queryTime: Date.now() - startTime,
          tokensUsed: Math.ceil(query.length / 4),
          confidence: searchResults.length > 0 ? 0.7 : 0
        }
      };

      console.log(`✅ Query completed: ${result.sources.length} sources found`);
      return result;

    } catch (error) {
      console.error(`❌ Query failed: ${error}`);
      
      return {
        answer: 'Query failed due to an error.',
        sources: [],
        metadata: {
          queryTime: Date.now() - startTime,
          tokensUsed: 0,
          confidence: 0
        }
      };
    }
  }

  /**
   * Simple search implementation
   */
  private simpleSearch(query: string, documents: Document[]): Array<{
    documentId: string;
    filename: string;
    content: string;
    score: number;
  }> {
    const results: Array<{
      documentId: string;
      filename: string;
      content: string;
      score: number;
    }> = [];

    const queryLower = query.toLowerCase();
    
    for (const doc of documents) {
      const text = doc.text || '';
      const textLower = text.toLowerCase();
      
      // Simple keyword matching
      const queryWords = queryLower.split(/\s+/);
      let score = 0;
      
      for (const word of queryWords) {
        if (word.length > 2 && textLower.includes(word)) {
          score += 1;
        }
      }
      
      if (score > 0) {
        results.push({
          documentId: doc.metadata?.documentId || 'unknown',
          filename: doc.metadata?.filename || 'unknown',
          content: text.substring(0, 500),
          score: score / queryWords.length
        });
      }
    }

    // Sort by score
    return results.sort((a, b) => b.score - a.score).slice(0, 5);
  }

  /**
   * Check if user has documents
   */
  hasDocuments(userId: string): boolean {
    for (const [key] of this.documents) {
      if (key.startsWith(`${userId}_`)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Get user's document IDs
   */
  getUserDocumentIds(userId: string): string[] {
    const docIds: string[] = [];
    
    for (const [key] of this.documents) {
      if (key.startsWith(`${userId}_`)) {
        const docId = key.replace(`${userId}_`, '');
        docIds.push(docId);
      }
    }
    
    return docIds;
  }

  /**
   * Clean up resources
   */
  async cleanup(userId: string, documentId: string): Promise<void> {
    const key = `${userId}_${documentId}`;
    this.documents.delete(key);
    this.indices.delete(key);
    console.log(`🧹 Cleaned up resources for: ${key}`);
  }

  /**
   * Get statistics
   */
  getStats(): {
    totalDocuments: number;
    totalIndices: number;
    memoryUsage: number;
  } {
    return {
      totalDocuments: this.documents.size,
      totalIndices: this.indices.size,
      memoryUsage: process.memoryUsage().heapUsed / 1024 / 1024
    };
  }
}

// Export singleton instance
export const simpleLlamaIndexManager = SimpleLlamaIndexManager.getInstance(); 