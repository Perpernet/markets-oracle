// 📚 Unified Document Storage System
// Platform AI Agents - Industry Standard Document Management

import { RAGContext, SearchResult } from '../../types/knowledgeBase';

/**
 * Document Data Structure
 */
interface DocumentData {
  id: string;
  userId: string;
  filename: string;
  content: string;
  fileType: string;
  fileSize: number;
  chunks: DocumentChunk[];
  embeddings: Map<string, number[]>;
  metadata: {
    uploadedAt: Date;
    processedAt: Date;
    sections: string[];
    topics: string[];
    summary?: string;
  };
  status: 'uploaded' | 'processing' | 'indexed' | 'error';
}

/**
 * Document Chunk
 */
interface DocumentChunk {
  id: string;
  content: string;
  embedding?: number[];
  metadata: {
    chunkIndex: number;
    startChar: number;
    endChar: number;
    section?: string;
  };
}

/**
 * Search Result
 */
interface UnifiedSearchResult {
  documentId: string;
  filename: string;
  content: string;
  score: number;
  chunkId: string;
  metadata: {
    section?: string;
    chunkIndex: number;
  };
}

/**
 * Unified Document Storage
 * Industry Standard - Single Source of Truth for Documents
 */
export class UnifiedDocumentStorage {
  private static instance: UnifiedDocumentStorage;
  private documents: Map<string, DocumentData> = new Map();
  private userDocuments: Map<string, Set<string>> = new Map(); // userId -> Set<documentId>
  private cache: Map<string, { result: RAGContext; timestamp: number }> = new Map();

  private constructor() {
    console.log('📚 Unified Document Storage initialized');
  }

  static getInstance(): UnifiedDocumentStorage {
    if (!UnifiedDocumentStorage.instance) {
      UnifiedDocumentStorage.instance = new UnifiedDocumentStorage();
    }
    return UnifiedDocumentStorage.instance;
  }

  /**
   * Store document with full processing
   */
  async storeDocument(
    userId: string,
    documentId: string,
    filename: string,
    content: string,
    fileType: string,
    fileSize: number,
    metadata?: any
  ): Promise<{
    success: boolean;
    documentId: string;
    chunks: number;
    processingTime: number;
    error?: string;
  }> {
    const startTime = Date.now();
    
    try {
      console.log(`📚 Storing document: ${filename} for user: ${userId}`);
      
      // Create document chunks
      const chunks = this.createDocumentChunks(content, documentId);
      console.log(`📚 Created ${chunks.length} chunks`);
      
      // Generate embeddings for chunks
      const embeddings = new Map<string, number[]>();
      for (const chunk of chunks) {
        try {
          const embedding = await this.generateEmbedding(chunk.content);
          embeddings.set(chunk.id, embedding);
        } catch (error) {
          console.warn(`⚠️ Failed to generate embedding for chunk ${chunk.id}:`, error);
        }
      }
      
      // Create document data
      const documentData: DocumentData = {
        id: documentId,
        userId,
        filename,
        content,
        fileType,
        fileSize,
        chunks,
        embeddings,
        metadata: {
          uploadedAt: new Date(),
          processedAt: new Date(),
          sections: this.extractSections(chunks),
          topics: this.extractTopics(chunks),
          summary: this.generateSummary(chunks),
          ...metadata
        },
        status: 'indexed'
      };
      
      // Store document
      const storageKey = `${userId}_${documentId}`;
      this.documents.set(storageKey, documentData);
      
      // Update user documents index
      if (!this.userDocuments.has(userId)) {
        this.userDocuments.set(userId, new Set());
      }
      this.userDocuments.get(userId)!.add(documentId);
      
      const processingTime = Date.now() - startTime;
      console.log(`✅ Document stored successfully: ${documentId} (${processingTime}ms)`);
      
      return {
        success: true,
        documentId,
        chunks: chunks.length,
        processingTime
      };
      
    } catch (error) {
      console.error('❌ Document storage failed:', error);
      return {
        success: false,
        documentId,
        chunks: 0,
        processingTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get all documents for a user
   */
  async getDocuments(userId: string): Promise<DocumentData[]> {
    const userDocIds = this.userDocuments.get(userId) || new Set();
    const documents: DocumentData[] = [];
    
    for (const documentId of userDocIds) {
      const storageKey = `${userId}_${documentId}`;
      const document = this.documents.get(storageKey);
      if (document) {
        documents.push(document);
      }
    }
    
    return documents;
  }

  /**
   * Search documents for a user
   */
  async searchDocuments(
    userId: string,
    query: string,
    maxResults: number = 5
  ): Promise<UnifiedSearchResult[]> {
    try {
      console.log(`🔍 Searching documents for user: ${userId}, query: "${query}"`);
      
      const userDocuments = await this.getDocuments(userId);
      const results: UnifiedSearchResult[] = [];
      
      // Generate query embedding
      const queryEmbedding = await this.generateEmbedding(query);
      
      // Search through all user documents
      for (const document of userDocuments) {
        for (const chunk of document.chunks) {
          const chunkEmbedding = document.embeddings.get(chunk.id);
          
          if (chunkEmbedding) {
            const similarity = this.calculateCosineSimilarity(queryEmbedding, chunkEmbedding);
            
            if (similarity > 0.3) { // Minimum similarity threshold
              results.push({
                documentId: document.id,
                filename: document.filename,
                content: chunk.content,
                score: similarity,
                chunkId: chunk.id,
                metadata: {
                  section: chunk.metadata.section,
                  chunkIndex: chunk.metadata.chunkIndex
                }
              });
            }
          }
        }
      }
      
      // Sort by score and limit results
      const sortedResults = results
        .sort((a, b) => b.score - a.score)
        .slice(0, maxResults);
      
      console.log(`✅ Search completed: ${sortedResults.length} results`);
      return sortedResults;
      
    } catch (error) {
      console.error('❌ Document search failed:', error);
      return [];
    }
  }

  /**
   * Get RAG context for chat
   */
  async getRAGContext(
    query: string,
    userId: string,
    maxChunks: number = 5
  ): Promise<RAGContext> {
    const cacheKey = `${userId}_${query}_${maxChunks}`;
    
    // Check cache first
    const cached = this.cache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp) < 300000) { // 5 minutes
      console.log('📚 Using cached RAG context');
      return cached.result;
    }
    
    try {
      console.log(`🧠 Getting RAG context for: "${query}"`);
      
      // Search for relevant documents
      const searchResults = await this.searchDocuments(userId, query, maxChunks);
      
      if (searchResults.length === 0) {
        console.log('📚 No relevant documents found');
        return this.createEmptyContext();
      }
      
      // Generate context from search results
      const context = this.generateContextFromResults(searchResults, query);
      const confidence = this.calculateConfidence(searchResults);
      
      const ragContext: RAGContext = {
        context,
        confidence,
        sources: searchResults.map(result => ({
          documentId: result.documentId,
          filename: result.filename,
          content: result.content,
          score: result.score
        })),
        metadata: {
          queryTime: Date.now(),
          documentsQueried: new Set(searchResults.map(r => r.documentId)).size,
          chunksRetrieved: searchResults.length,
          system: 'unified-storage'
        }
      };
      
      // Cache the result
      this.cache.set(cacheKey, {
        result: ragContext,
        timestamp: Date.now()
      });
      
      console.log(`✅ RAG context generated: ${(confidence * 100).toFixed(1)}% confidence`);
      return ragContext;
      
    } catch (error) {
      console.error('❌ RAG context generation failed:', error);
      return this.createEmptyContext();
    }
  }

  /**
   * Check if user has documents
   */
  hasDocuments(userId: string): boolean {
    const userDocIds = this.userDocuments.get(userId);
    return userDocIds ? userDocIds.size > 0 : false;
  }

  /**
   * Get user document IDs
   */
  getUserDocumentIds(userId: string): string[] {
    const userDocIds = this.userDocuments.get(userId);
    return userDocIds ? Array.from(userDocIds) : [];
  }

  /**
   * Delete document
   */
  async deleteDocument(userId: string, documentId: string): Promise<boolean> {
    try {
      const storageKey = `${userId}_${documentId}`;
      const deleted = this.documents.delete(storageKey);
      
      if (deleted) {
        const userDocIds = this.userDocuments.get(userId);
        if (userDocIds) {
          userDocIds.delete(documentId);
        }
        console.log(`🗑️ Document deleted: ${documentId}`);
      }
      
      return deleted;
    } catch (error) {
      console.error('❌ Document deletion failed:', error);
      return false;
    }
  }

  /**
   * Get system statistics
   */
  getStats(): {
    totalDocuments: number;
    totalUsers: number;
    totalChunks: number;
    cacheSize: number;
    memoryUsage: number;
  } {
    let totalChunks = 0;
    for (const document of this.documents.values()) {
      totalChunks += document.chunks.length;
    }
    
    return {
      totalDocuments: this.documents.size,
      totalUsers: this.userDocuments.size,
      totalChunks,
      cacheSize: this.cache.size,
      memoryUsage: process.memoryUsage().heapUsed
    };
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
    console.log('🗑️ Document storage cache cleared');
  }

  // Private helper methods

  private createDocumentChunks(content: string, documentId: string): DocumentChunk[] {
    const chunkSize = 1024;
    const overlap = 200;
    const chunks: DocumentChunk[] = [];
    
    let startIndex = 0;
    let chunkIndex = 0;
    
    while (startIndex < content.length) {
      const endIndex = Math.min(startIndex + chunkSize, content.length);
      const chunkContent = content.substring(startIndex, endIndex);
      
      const chunk: DocumentChunk = {
        id: `${documentId}_chunk_${chunkIndex}`,
        content: chunkContent,
        metadata: {
          chunkIndex,
          startChar: startIndex,
          endChar: endIndex
        }
      };
      
      chunks.push(chunk);
      startIndex = endIndex - overlap;
      chunkIndex++;
    }
    
    return chunks;
  }

  private async generateEmbedding(text: string): Promise<number[]> {
    // Simple hash-based embedding for now
    // Can be upgraded to proper embeddings later
    const embedding: number[] = [];
    for (let i = 0; i < 1536; i++) {
      const hash = this.simpleHash(text + i.toString());
      embedding.push((hash % 2000 - 1000) / 1000);
    }
    return embedding;
  }

  private simpleHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  private calculateCosineSimilarity(embedding1: number[], embedding2: number[]): number {
    if (embedding1.length !== embedding2.length) {
      throw new Error('Embedding dimensions must match');
    }
    
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;
    
    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i];
      norm1 += embedding1[i] * embedding1[i];
      norm2 += embedding2[i] * embedding2[i];
    }
    
    const similarity = dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
    return Math.max(0, Math.min(1, similarity));
  }

  private generateContextFromResults(results: UnifiedSearchResult[], query: string): string {
    if (results.length === 0) {
      return '';
    }
    
    const topResults = results.slice(0, 3);
    const contextParts = topResults.map((result, index) => 
      `[Document ${index + 1}: ${result.filename}]\n${result.content}`
    );
    
    return `📚 RELEVANT DOCUMENT CONTEXT FOR: "${query}"

${contextParts.join('\n\n')}

📝 Use the above information from your uploaded documents to provide accurate and relevant responses.`;
  }

  private calculateConfidence(results: UnifiedSearchResult[]): number {
    if (results.length === 0) return 0;
    
    const avgScore = results.reduce((sum, r) => sum + r.score, 0) / results.length;
    return Math.min(1, avgScore * 1.2);
  }

  private extractSections(chunks: DocumentChunk[]): string[] {
    const sections = new Set<string>();
    
    for (const chunk of chunks) {
      if (chunk.content.includes('##')) {
        const lines = chunk.content.split('\n');
        for (const line of lines) {
          if (line.startsWith('##')) {
            sections.add(line.replace('#', '').trim());
          }
        }
      }
    }
    
    return Array.from(sections).slice(0, 10);
  }

  private extractTopics(chunks: DocumentChunk[]): string[] {
    const topics = new Set<string>();
    const commonTopics = ['introduction', 'conclusion', 'method', 'result', 'analysis', 'discussion'];
    
    for (const chunk of chunks) {
      const lowerContent = chunk.content.toLowerCase();
      for (const topic of commonTopics) {
        if (lowerContent.includes(topic)) {
          topics.add(topic);
        }
      }
    }
    
    return Array.from(topics).slice(0, 5);
  }

  private generateSummary(chunks: DocumentChunk[]): string {
    if (chunks.length === 0) return '';
    
    const firstChunk = chunks[0].content.substring(0, 200);
    const lastChunk = chunks[chunks.length - 1].content.substring(0, 200);
    
    return `${firstChunk}... ${lastChunk}`;
  }

  private createEmptyContext(): RAGContext {
    return {
      context: '',
      confidence: 0,
      sources: [],
      metadata: {
        queryTime: Date.now(),
        documentsQueried: 0,
        chunksRetrieved: 0,
        system: 'unified-storage'
      }
    };
  }
}

// Export singleton instance
export const unifiedDocumentStorage = UnifiedDocumentStorage.getInstance(); 