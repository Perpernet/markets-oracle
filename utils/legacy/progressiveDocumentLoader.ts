// Industry-Standard Progressive Document Loading (OpenAI/Claude Style)
import { DocumentChunk, ProcessedDocument } from './documentProcessor';

export interface DocumentQuery {
  query: string;
  relevantChunks: DocumentChunk[];
  confidence: number;
  metadata: {
    searchTime: number;
    chunksFound: number;
    totalChunks: number;
  };
}

export interface DocumentSession {
  id: string;
  documentId: string;
  filename: string;
  document: ProcessedDocument;
  accessHistory: string[];
  lastAccessed: Date;
  conversationContext: string[];
}

export class ProgressiveDocumentLoader {
  private static instance: ProgressiveDocumentLoader;
  private sessions: Map<string, DocumentSession> = new Map();
  private maxSessions = 10;

  static getInstance(): ProgressiveDocumentLoader {
    if (!ProgressiveDocumentLoader.instance) {
      ProgressiveDocumentLoader.instance = new ProgressiveDocumentLoader();
    }
    return ProgressiveDocumentLoader.instance;
  }

  /**
   * Create a document session for progressive loading
   */
  createSession(document: ProcessedDocument): DocumentSession {
    const sessionId = `session_${document.id}`;
    
    const session: DocumentSession = {
      id: sessionId,
      documentId: document.id,
      filename: document.filename,
      document,
      accessHistory: [],
      lastAccessed: new Date(),
      conversationContext: []
    };

    this.sessions.set(sessionId, session);
    this.cleanupOldSessions();

    console.log(`📚 Created document session: ${sessionId} for ${document.filename}`);
    console.log(`📊 Document: ${document.totalTokens} tokens, ${document.chunks.length} chunks`);

    return session;
  }

  /**
   * Search for relevant content in a document (OpenAI/Claude style)
   */
  async searchDocument(sessionId: string, query: string): Promise<DocumentQuery> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Document session not found: ${sessionId}`);
    }

    const startTime = Date.now();
    console.log(`🔍 Searching document: "${query}"`);

    // Update access history
    session.accessHistory.push(query);
    session.lastAccessed = new Date();

    // Search through document chunks
    const relevantChunks = this.findRelevantChunks(session.document, query);
    
    const searchTime = Date.now() - startTime;
    const confidence = this.calculateConfidence(relevantChunks, query);

    const documentQuery: DocumentQuery = {
      query,
      relevantChunks,
      confidence,
      metadata: {
        searchTime,
        chunksFound: relevantChunks.length,
        totalChunks: session.document.chunks.length
      }
    };

    console.log(`✅ Search completed: ${relevantChunks.length} chunks found (${searchTime}ms)`);
    console.log(`🎯 Confidence: ${(confidence * 100).toFixed(1)}%`);

    return documentQuery;
  }

  /**
   * Get document summary for large documents
   */
  getDocumentSummary(sessionId: string): string {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Document session not found: ${sessionId}`);
    }

    const document = session.document;
    
    if (document.structuredData.summary) {
      return document.structuredData.summary;
    }

    // Generate simple summary from first chunk
    if (document.chunks.length > 0) {
      const firstChunk = document.chunks[0];
      return firstChunk.content.substring(0, 500) + '...';
    }

    return `Document: ${document.filename} (${document.totalTokens} tokens)`;
  }

  /**
   * Get specific chunks by ID
   */
  getChunks(sessionId: string, chunkIds: string[]): DocumentChunk[] {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Document session not found: ${sessionId}`);
    }

    return session.document.chunks.filter(chunk => chunkIds.includes(chunk.id));
  }

  /**
   * Add conversation context
   */
  addConversationContext(sessionId: string, context: string): void {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    session.conversationContext.push(context);
    
    // Keep only recent context (last 10 interactions)
    if (session.conversationContext.length > 10) {
      session.conversationContext = session.conversationContext.slice(-10);
    }
  }

  /**
   * Get conversation context
   */
  getConversationContext(sessionId: string): string[] {
    const session = this.sessions.get(sessionId);
    return session?.conversationContext || [];
  }

  /**
   * Find relevant chunks based on query (OpenAI/Claude style search)
   */
  private findRelevantChunks(document: ProcessedDocument, query: string): DocumentChunk[] {
    const queryLower = query.toLowerCase();
    const queryWords = queryLower.split(/\s+/).filter(word => word.length > 2);

    const scoredChunks: { chunk: DocumentChunk; score: number }[] = [];

    document.chunks.forEach(chunk => {
      const contentLower = chunk.content.toLowerCase();
      let score = 0;

      // Exact phrase match (highest score)
      if (contentLower.includes(queryLower)) {
        score += 100;
      }

      // Word frequency matching
      queryWords.forEach(word => {
        const matches = (contentLower.match(new RegExp(word, 'g')) || []).length;
        score += matches * 10;
      });

      // Keyword overlap
      const keywordOverlap = chunk.metadata.keywords.filter(keyword => 
        queryWords.some(queryWord => 
          keyword.includes(queryWord) || queryWord.includes(keyword)
        )
      ).length;
      score += keywordOverlap * 5;

      // Section type relevance
      if (this.isSectionRelevant(chunk.metadata.sectionType, query)) {
        score += 3;
      }

      if (score > 0) {
        scoredChunks.push({ chunk, score });
      }
    });

    // Sort by relevance and return top chunks
    return scoredChunks
      .sort((a, b) => b.score - a.score)
      .slice(0, 3) // Return top 3 most relevant chunks
      .map(item => item.chunk);
  }

  /**
   * Calculate search confidence
   */
  private calculateConfidence(chunks: DocumentChunk[], query: string): number {
    if (chunks.length === 0) return 0;

    const queryWords = query.toLowerCase().split(/\s+/).filter(word => word.length > 2);
    let totalScore = 0;

    chunks.forEach(chunk => {
      const contentLower = chunk.content.toLowerCase();
      
      // Calculate word coverage
      const coveredWords = queryWords.filter(word => contentLower.includes(word));
      const coverage = coveredWords.length / queryWords.length;
      
      totalScore += coverage;
    });

    return Math.min(totalScore / chunks.length, 1);
  }

  /**
   * Check if section type is relevant to query
   */
  private isSectionRelevant(sectionType: string, query: string): boolean {
    const queryLower = query.toLowerCase();
    
    switch (sectionType) {
      case 'product':
        return queryLower.includes('product') || queryLower.includes('item') || queryLower.includes('buy');
      case 'pricing':
        return queryLower.includes('price') || queryLower.includes('cost') || queryLower.includes('€') || queryLower.includes('$');
      case 'table':
        return queryLower.includes('table') || queryLower.includes('data') || queryLower.includes('list');
      case 'summary':
        return queryLower.includes('summary') || queryLower.includes('overview') || queryLower.includes('main');
      default:
        return true;
    }
  }

  /**
   * Cleanup old sessions
   */
  private cleanupOldSessions(): void {
    if (this.sessions.size <= this.maxSessions) return;

    console.log(`🧹 Cleaning up old document sessions (${this.sessions.size} current)`);

    const sortedSessions = Array.from(this.sessions.entries())
      .sort((a, b) => a[1].lastAccessed.getTime() - b[1].lastAccessed.getTime());

    const sessionsToRemove = sortedSessions.slice(0, this.sessions.size - this.maxSessions + 1);
    
    sessionsToRemove.forEach(([sessionId]) => {
      console.log(`🗑️ Removing old session: ${sessionId}`);
      this.sessions.delete(sessionId);
    });

    console.log(`🧹 Cleanup complete. ${this.sessions.size} sessions remaining`);
  }

  /**
   * Get session statistics
   */
  getStats(): { totalSessions: number; totalDocuments: number; totalChunks: number } {
    let totalChunks = 0;
    const documentIds = new Set<string>();

    this.sessions.forEach(session => {
      totalChunks += session.document.chunks.length;
      documentIds.add(session.documentId);
    });

    return {
      totalSessions: this.sessions.size,
      totalDocuments: documentIds.size,
      totalChunks
    };
  }

  /**
   * Remove a specific session
   */
  removeSession(sessionId: string): boolean {
    const removed = this.sessions.delete(sessionId);
    if (removed) {
      console.log(`🗑️ Removed document session: ${sessionId}`);
    }
    return removed;
  }

  /**
   * Clear all sessions
   */
  clearAllSessions(): void {
    this.sessions.clear();
    console.log(`🗑️ Cleared all document sessions`);
  }
}

export const progressiveDocumentLoader = ProgressiveDocumentLoader.getInstance(); 