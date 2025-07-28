import { ChunkedDocument, DocumentChunk } from './documentChunker';

export interface DocumentSession {
  sessionId: string;
  documentId: string;
  filename: string;
  chunkedDocument: ChunkedDocument;
  accessHistory: string[]; // Query history
  lastAccessed: Date;
  conversationContext: string[]; // Recent conversation context
}

export interface SessionStats {
  totalSessions: number;
  totalDocuments: number;
  totalChunks: number;
  memoryUsage: number; // Approximate memory usage in MB
}

export class DocumentSessionManager {
  private static instance: DocumentSessionManager;
  private sessions: Map<string, DocumentSession> = new Map();
  private sessionDocumentMap: Map<string, string> = new Map(); // sessionId -> documentId
  private maxSessions = 10; // Maximum sessions to keep in memory
  private maxContextLength = 10; // Maximum conversation context entries

  static getInstance(): DocumentSessionManager {
    if (!DocumentSessionManager.instance) {
      DocumentSessionManager.instance = new DocumentSessionManager();
    }
    return DocumentSessionManager.instance;
  }

  /**
   * Creates or retrieves a document session
   */
  createSession(
    sessionId: string,
    documentId: string,
    filename: string,
    chunkedDocument: ChunkedDocument
  ): DocumentSession {
    console.log(`📁 Creating session: ${sessionId} for document: ${filename}`);

    // Check if session already exists
    const existingSession = this.sessions.get(sessionId);
    if (existingSession) {
      console.log(`📁 Session already exists: ${sessionId}`);
      this.updateAccessTime(sessionId);
      return existingSession;
    }

    // Clean up old sessions if we're at capacity
    this.cleanupOldSessions();

    const session: DocumentSession = {
      sessionId,
      documentId,
      filename,
      chunkedDocument,
      accessHistory: [],
      lastAccessed: new Date(),
      conversationContext: []
    };

    this.sessions.set(sessionId, session);
    this.sessionDocumentMap.set(sessionId, documentId);

    console.log(`📁 Session created: ${sessionId} with ${chunkedDocument.totalChunks} chunks`);
    return session;
  }

  /**
   * Retrieves a document session
   */
  getSession(sessionId: string): DocumentSession | undefined {
    const session = this.sessions.get(sessionId);
    if (session) {
      this.updateAccessTime(sessionId);
      console.log(`📁 Retrieved session: ${sessionId}`);
    } else {
      console.log(`📁 Session not found: ${sessionId}`);
    }
    return session;
  }

  /**
   * Searches for relevant chunks within a session
   */
  searchSession(sessionId: string, query: string): DocumentChunk[] {
    const session = this.getSession(sessionId);
    if (!session) {
      console.log(`❌ Session not found for search: ${sessionId}`);
      return [];
    }

    // Add query to access history
    this.addToAccessHistory(sessionId, query);

    // Search through chunks
    const queryLower = query.toLowerCase();
    const queryWords = queryLower.split(/\s+/).filter(word => word.length > 2);
    
    const results: { chunk: DocumentChunk; relevance: number }[] = [];

    session.chunkedDocument.chunks.forEach(chunk => {
      const contentLower = chunk.content.toLowerCase();
      let relevance = 0;

      // Exact phrase match (highest relevance)
      if (contentLower.includes(queryLower)) {
        relevance += 100;
      }

      // Keyword matches
      queryWords.forEach(word => {
        const matches = (contentLower.match(new RegExp(word, 'g')) || []).length;
        relevance += matches * 10;
      });

      // Keyword overlap with chunk keywords
      const keywordOverlap = chunk.metadata.keywords.filter(keyword => 
        queryWords.some(queryWord => keyword.includes(queryWord) || queryWord.includes(keyword))
      ).length;
      relevance += keywordOverlap * 5;

      if (relevance > 0) {
        results.push({ chunk, relevance });
      }
    });

    // Sort by relevance and return top results
    const topResults = results
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 3) // Return top 3 most relevant chunks
      .map(result => result.chunk);

    console.log(`🔍 Search results for "${query}": ${topResults.length} chunks found`);
    return topResults;
  }

  /**
   * Adds conversation context to a session
   */
  addConversationContext(sessionId: string, context: string): void {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    session.conversationContext.push(context);
    
    // Keep only the most recent context entries
    if (session.conversationContext.length > this.maxContextLength) {
      session.conversationContext = session.conversationContext.slice(-this.maxContextLength);
    }

    console.log(`💬 Added context to session ${sessionId}: ${context.substring(0, 50)}...`);
  }

  /**
   * Gets conversation context for a session
   */
  getConversationContext(sessionId: string): string[] {
    const session = this.sessions.get(sessionId);
    return session?.conversationContext || [];
  }

  /**
   * Updates the last accessed time for a session
   */
  private updateAccessTime(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.lastAccessed = new Date();
    }
  }

  /**
   * Adds a query to the access history
   */
  private addToAccessHistory(sessionId: string, query: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.accessHistory.push(query);
      // Keep only the last 20 queries
      if (session.accessHistory.length > 20) {
        session.accessHistory = session.accessHistory.slice(-20);
      }
    }
  }

  /**
   * Cleans up old sessions to manage memory
   */
  private cleanupOldSessions(): void {
    if (this.sessions.size < this.maxSessions) return;

    console.log(`🧹 Cleaning up old sessions (${this.sessions.size} current)`);

    // Sort sessions by last accessed time
    const sortedSessions = Array.from(this.sessions.entries())
      .sort((a, b) => a[1].lastAccessed.getTime() - b[1].lastAccessed.getTime());

    // Remove oldest sessions
    const sessionsToRemove = sortedSessions.slice(0, this.sessions.size - this.maxSessions + 1);
    
    sessionsToRemove.forEach(([sessionId]) => {
      console.log(`🗑️ Removing old session: ${sessionId}`);
      this.sessions.delete(sessionId);
      this.sessionDocumentMap.delete(sessionId);
    });

    console.log(`🧹 Cleanup complete. ${this.sessions.size} sessions remaining`);
  }

  /**
   * Gets statistics about current sessions
   */
  getStats(): SessionStats {
    let totalChunks = 0;
    let memoryUsage = 0;

    this.sessions.forEach(session => {
      totalChunks += session.chunkedDocument.totalChunks;
      // Rough estimate: 1MB per 1000 chunks
      memoryUsage += session.chunkedDocument.totalChunks / 1000;
    });

    return {
      totalSessions: this.sessions.size,
      totalDocuments: new Set(Array.from(this.sessions.values()).map(s => s.documentId)).size,
      totalChunks,
      memoryUsage: Math.round(memoryUsage * 100) / 100
    };
  }

  /**
   * Removes a specific session
   */
  removeSession(sessionId: string): boolean {
    const removed = this.sessions.delete(sessionId);
    if (removed) {
      this.sessionDocumentMap.delete(sessionId);
      console.log(`🗑️ Removed session: ${sessionId}`);
    }
    return removed;
  }

  /**
   * Clears all sessions
   */
  clearAllSessions(): void {
    this.sessions.clear();
    this.sessionDocumentMap.clear();
    console.log(`🗑️ Cleared all sessions`);
  }
}

export const documentSessionManager = DocumentSessionManager.getInstance(); 