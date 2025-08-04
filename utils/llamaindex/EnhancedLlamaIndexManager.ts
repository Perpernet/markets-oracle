// 🧠 Enhanced Document Processing Manager
// Platform AI Agents - Professional document processing with semantic search

import { oraicleEmbeddingService } from '../oraicleEmbeddingService';

/**
 * Enhanced Document Processing Configuration
 */
const ENHANCED_CONFIG = {
  // Text splitting configuration
  chunkSize: 1024,
  chunkOverlap: 200,
  
  // Embedding configuration
  embeddingModel: 'oraicle-embedding', // Oraicle embedding service
  dimensions: 1536, // Standard embedding dimensions
  
  // Vector search configuration
  similarityTopK: 5,
  similarityThreshold: 0.7,
  
  // Processing configuration
  maxConcurrentRequests: 5,
  timeoutMs: 30000
};

/**
 * Document Chunk
 */
interface DocumentChunk {
  id: string;
  content: string;
  embedding?: number[];
  metadata: {
    documentId: string;
    filename: string;
    chunkIndex: number;
    startChar: number;
    endChar: number;
  };
}

/**
 * Enhanced Document Processing Result
 */
interface EnhancedProcessedDocumentResult {
  documentId: string;
  filename: string;
  chunks: number;
  tokens: number;
  embeddings: number;
  processingTime: number;
  system: string;
  metadata: {
    fileType: string;
    fileSize: number;
    sections: string[];
    topics: string[];
    summary?: string;
    embeddingModel: string;
  };
}

/**
 * Enhanced Query Result
 */
interface EnhancedQueryResult {
  answer: string;
  sources: Array<{
    documentId: string;
    filename: string;
    content: string;
    score: number;
    searchType: 'semantic' | 'keyword' | 'hybrid';
    page?: number;
  }>;
  metadata: {
    queryTime: number;
    tokensUsed: number;
    confidence: number;
    searchMethod: 'semantic' | 'keyword' | 'hybrid';
    embeddingModel: string;
  };
}

/**
 * Enhanced Document Processing Manager
 * Simplified version without LlamaIndex dependencies
 */
export class EnhancedLlamaIndexManager {
  private static instance: EnhancedLlamaIndexManager;
  private documents: Map<string, DocumentChunk[]> = new Map();
  private embeddings: Map<string, number[]> = new Map();

  private constructor() {
    console.log('🧠 Enhanced Document Processing Manager initialized');
  }

  static getInstance(): EnhancedLlamaIndexManager {
    if (!EnhancedLlamaIndexManager.instance) {
      EnhancedLlamaIndexManager.instance = new EnhancedLlamaIndexManager();
    }
    return EnhancedLlamaIndexManager.instance;
  }

  /**
   * Process document content
   */
  async processDocument(
    content: string,
    userId: string,
    documentId: string,
    filename: string
  ): Promise<EnhancedProcessedDocumentResult> {
    const startTime = Date.now();
    
    try {
      console.log(`📄 Processing document: ${filename} (${content.length} chars)`);

      // 1. Create document chunks
      const chunks = this.createDocumentChunks(content, documentId, filename);
      console.log(`🔧 Created ${chunks.length} chunks`);

      // 2. Generate embeddings for chunks (optional - can be done later)
      const chunksWithEmbeddings = await this.generateEmbeddings(chunks);
      console.log(`🔢 Generated embeddings for ${chunksWithEmbeddings.length} chunks`);

      // 3. Store chunks
      const storageKey = `${userId}_${documentId}`;
      this.documents.set(storageKey, chunksWithEmbeddings);

      // 4. Generate metadata
      const metadata = this.generateDocumentMetadata(filename, content, chunksWithEmbeddings);

      const result: EnhancedProcessedDocumentResult = {
        documentId,
        filename,
        chunks: chunksWithEmbeddings.length,
        tokens: Math.ceil(content.length / 4),
        embeddings: chunksWithEmbeddings.length,
        processingTime: Date.now() - startTime,
        system: 'enhanced-document-processor',
        metadata
      };

      console.log(`✅ Document processed successfully: ${documentId}`);
      console.log(`📊 Chunks: ${result.chunks}, Tokens: ${result.tokens}, Time: ${result.processingTime}ms`);

      return result;

    } catch (error) {
      console.error(`❌ Document processing failed:`, error);
      throw new Error(`Document processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Create document chunks
   */
  private createDocumentChunks(content: string, documentId: string, filename: string): DocumentChunk[] {
    const chunks: DocumentChunk[] = [];
    const chunkSize = ENHANCED_CONFIG.chunkSize;
    const overlap = ENHANCED_CONFIG.chunkOverlap;

    let startIndex = 0;
    let chunkIndex = 0;

    while (startIndex < content.length) {
      const endIndex = Math.min(startIndex + chunkSize, content.length);
      const chunkContent = content.substring(startIndex, endIndex);

      const chunk: DocumentChunk = {
        id: `${documentId}_chunk_${chunkIndex}`,
        content: chunkContent,
        metadata: {
          documentId,
          filename,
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

  /**
   * Generate embeddings for chunks
   */
  private async generateEmbeddings(chunks: DocumentChunk[]): Promise<DocumentChunk[]> {
    const chunksWithEmbeddings: DocumentChunk[] = [];

    for (const chunk of chunks) {
      try {
        // Generate embedding using Oraicle service
        const embedding = await this.generateEmbedding(chunk.content);
        chunk.embedding = embedding;
        this.embeddings.set(chunk.id, embedding);
        chunksWithEmbeddings.push(chunk);
      } catch (error) {
        console.warn(`⚠️ Failed to generate embedding for chunk ${chunk.id}:`, error);
        // Continue without embedding
        chunksWithEmbeddings.push(chunk);
      }
    }

    return chunksWithEmbeddings;
  }

  /**
   * Generate embedding for text
   */
  private async generateEmbedding(text: string): Promise<number[]> {
    try {
      // Use Oraicle embedding service
      const embedding = await oraicleEmbeddingService.generateEmbedding(text);
      
      // Handle null case from embedding service
      if (embedding === null) {
        console.warn('⚠️ Embedding service returned null, using fallback');
        return this.generateMockEmbedding(text);
      }
      
      return embedding;
    } catch (error) {
      console.error('❌ Embedding generation failed:', error);
      // Fallback to mock embedding
      return this.generateMockEmbedding(text);
    }
  }

  /**
   * Generate mock embedding (fallback)
   */
  private generateMockEmbedding(text: string): number[] {
    const embedding: number[] = [];
    for (let i = 0; i < ENHANCED_CONFIG.dimensions; i++) {
      const hash = this.simpleHash(text + i.toString());
      embedding.push((hash % 2000 - 1000) / 1000); // Normalize to [-1, 1]
    }
    return embedding;
  }

  /**
   * Simple hash function
   */
  private simpleHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  /**
   * Generate document metadata
   */
  private generateDocumentMetadata(filename: string, content: string, chunks: DocumentChunk[]): EnhancedProcessedDocumentResult['metadata'] {
    const sections = this.extractSections(chunks);
    const topics = this.extractTopics(chunks);
    const summary = this.generateSummary(chunks);

    return {
      fileType: this.detectFileType(filename),
      fileSize: content.length,
      sections,
      topics,
      summary,
      embeddingModel: ENHANCED_CONFIG.embeddingModel
    };
  }

  /**
   * Detect file type from filename
   */
  private detectFileType(filename: string): string {
    const ext = filename.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'pdf': return 'pdf';
      case 'txt': return 'text';
      case 'md': return 'markdown';
      case 'docx': return 'word';
      case 'json': return 'json';
      case 'csv': return 'csv';
      default: return 'unknown';
    }
  }

  /**
   * Extract sections from chunks
   */
  private extractSections(chunks: DocumentChunk[]): string[] {
    const sections = new Set<string>();
    
    for (const chunk of chunks) {
      // Simple section detection based on content patterns
      if (chunk.content.includes('##')) {
        const lines = chunk.content.split('\n');
        for (const line of lines) {
          if (line.startsWith('##')) {
            sections.add(line.replace('#', '').trim());
          }
        }
      }
    }

    return Array.from(sections).slice(0, 10); // Limit to 10 sections
  }

  /**
   * Extract topics from chunks
   */
  private extractTopics(chunks: DocumentChunk[]): string[] {
    const topics = new Set<string>();
    
    // Simple topic extraction based on common words
    const commonTopics = ['introduction', 'conclusion', 'method', 'result', 'analysis', 'discussion'];
    
    for (const chunk of chunks) {
      const lowerContent = chunk.content.toLowerCase();
      for (const topic of commonTopics) {
        if (lowerContent.includes(topic)) {
          topics.add(topic);
        }
      }
    }

    return Array.from(topics).slice(0, 5); // Limit to 5 topics
  }

  /**
   * Generate summary from chunks
   */
  private generateSummary(chunks: DocumentChunk[]): string {
    if (chunks.length === 0) return '';
    
    // Simple summary: first chunk + last chunk
    const firstChunk = chunks[0].content.substring(0, 200);
    const lastChunk = chunks[chunks.length - 1].content.substring(0, 200);
    
    return `${firstChunk}... ${lastChunk}`;
  }

  /**
   * Query documents
   */
  async queryDocuments(
    query: string,
    userId: string,
    documentIds: string[]
  ): Promise<EnhancedQueryResult> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 Querying documents: "${query}"`);

      const sources: EnhancedQueryResult['sources'] = [];

      // Search through all specified documents
      for (const documentId of documentIds) {
        const storageKey = `${userId}_${documentId}`;
        const chunks = this.documents.get(storageKey);
        
        if (chunks) {
          const documentSources = await this.searchChunks(query, chunks, documentId);
          sources.push(...documentSources);
        }
      }

      // Sort by score and limit results
      const sortedSources = sources
        .sort((a, b) => b.score - a.score)
        .slice(0, ENHANCED_CONFIG.similarityTopK);

      // Generate answer
      const answer = this.generateAnswerFromResults(sortedSources, query);
      const confidence = this.calculateConfidence(sortedSources);

      const result: EnhancedQueryResult = {
        answer,
        sources: sortedSources,
        metadata: {
          queryTime: Date.now() - startTime,
          tokensUsed: Math.ceil(query.length / 4) + sortedSources.reduce((sum, s) => sum + s.content.length / 4, 0),
          confidence,
          searchMethod: 'semantic',
          embeddingModel: ENHANCED_CONFIG.embeddingModel
        }
      };

      console.log(`✅ Query completed: ${result.sources.length} sources, ${result.metadata.queryTime}ms`);

      return result;

    } catch (error) {
      console.error(`❌ Query failed:`, error);
      throw new Error(`Query failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Search chunks for query
   */
  private async searchChunks(
    query: string,
    chunks: DocumentChunk[],
    documentId: string
  ): Promise<EnhancedQueryResult['sources']> {
    const sources: EnhancedQueryResult['sources'] = [];

    try {
      // Generate query embedding
      const queryEmbedding = await this.generateEmbedding(query);

      // Search through chunks
      for (const chunk of chunks) {
        if (chunk.embedding) {
          const similarity = this.calculateCosineSimilarity(queryEmbedding, chunk.embedding);
          
          if (similarity >= ENHANCED_CONFIG.similarityThreshold) {
            sources.push({
              documentId,
              filename: chunk.metadata.filename,
              content: chunk.content,
              score: similarity,
              searchType: 'semantic'
            });
          }
        }
      }
    } catch (error) {
      console.warn(`⚠️ Semantic search failed, falling back to keyword search:`, error);
      
      // Fallback to keyword search
      for (const chunk of chunks) {
        const score = this.calculateKeywordScore(query, chunk.content);
        if (score > 0) {
          sources.push({
            documentId,
            filename: chunk.metadata.filename,
            content: chunk.content,
            score,
            searchType: 'keyword'
          });
        }
      }
    }

    return sources;
  }

  /**
   * Calculate cosine similarity
   */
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
    return Math.max(0, Math.min(1, similarity)); // Clamp to [0, 1]
  }

  /**
   * Calculate keyword score
   */
  private calculateKeywordScore(query: string, content: string): number {
    const queryWords = query.toLowerCase().split(/\s+/);
    const contentWords = content.toLowerCase().split(/\s+/);
    
    let matches = 0;
    for (const queryWord of queryWords) {
      if (contentWords.includes(queryWord)) {
        matches++;
      }
    }
    
    return matches / queryWords.length;
  }

  /**
   * Generate answer from results
   */
  private generateAnswerFromResults(
    results: EnhancedQueryResult['sources'],
    query: string
  ): string {
    if (results.length === 0) {
      return `I couldn't find any relevant information for: "${query}"`;
    }

    // Combine top results
    const topResults = results.slice(0, 3);
    const combinedContent = topResults.map(r => r.content).join('\n\n');
    
    return `Based on the available documents, here's what I found for "${query}":\n\n${combinedContent.substring(0, 1000)}...`;
  }

  /**
   * Calculate confidence
   */
  private calculateConfidence(results: EnhancedQueryResult['sources']): number {
    if (results.length === 0) return 0;
    
    const avgScore = results.reduce((sum, r) => sum + r.score, 0) / results.length;
    return Math.min(1, avgScore * 1.2); // Boost confidence slightly
  }

  /**
   * Check if user has documents
   */
  hasDocuments(userId: string): boolean {
    for (const [key] of this.documents.entries()) {
      if (key.startsWith(`${userId}_`)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Get user document IDs
   */
  getUserDocumentIds(userId: string): string[] {
    const documentIds = new Set<string>();
    
    for (const [key] of this.documents.entries()) {
      if (key.startsWith(`${userId}_`)) {
        const documentId = key.replace(`${userId}_`, '');
        documentIds.add(documentId);
      }
    }
    
    return Array.from(documentIds);
  }

  /**
   * Cleanup user documents
   */
  async cleanup(userId: string, documentId: string): Promise<void> {
    const storageKey = `${userId}_${documentId}`;
    this.documents.delete(storageKey);
    
    // Clean up embeddings
    for (const [key] of this.embeddings.entries()) {
      if (key.startsWith(`${documentId}_`)) {
        this.embeddings.delete(key);
      }
    }
    
    console.log(`🗑️ Cleaned up document: ${documentId}`);
  }

  /**
   * Get statistics
   */
  getStats(): {
    totalDocuments: number;
    totalChunks: number;
    totalEmbeddings: number;
    memoryUsage: number;
    embeddingModel: string;
  } {
    let totalChunks = 0;
    for (const chunks of this.documents.values()) {
      totalChunks += chunks.length;
    }

    return {
      totalDocuments: this.documents.size,
      totalChunks,
      totalEmbeddings: this.embeddings.size,
      memoryUsage: process.memoryUsage().heapUsed,
      embeddingModel: ENHANCED_CONFIG.embeddingModel
    };
  }
}

export const enhancedLlamaIndexManager = EnhancedLlamaIndexManager.getInstance(); 