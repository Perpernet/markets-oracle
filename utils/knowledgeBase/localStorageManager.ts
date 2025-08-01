// 📦 Knowledge Base Local Storage Manager
// Platform AI Agents - GDPR Compliant Document Storage

import { 
  KnowledgeBaseDocument, 
  DocumentChunk, 
  DocumentStatus,
  KnowledgeBaseError,
  DocumentValidationResult,
  SearchResult,
  SearchQuery,
  KnowledgeBaseStats
} from '../../types/knowledgeBase';

/**
 * Local Storage Keys for Knowledge Base
 * Platform AI Agents - GDPR Compliant Storage
 */
const STORAGE_KEYS = {
  DOCUMENTS: 'oraicle_kb_documents',
  CHUNKS: 'oraicle_kb_chunks',
  STATS: 'oraicle_kb_stats',
  SETTINGS: 'oraicle_kb_settings'
} as const;

/**
 * Local Storage Manager for Knowledge Base
 * Platform AI Agents - Zero Data Retention, GDPR Compliant
 */
export class LocalStorageManager {
  private static instance: LocalStorageManager;
  private documents: Map<string, KnowledgeBaseDocument> = new Map();
  private chunks: Map<string, DocumentChunk[]> = new Map();
  private isInitialized = false;

  /**
   * Get singleton instance
   */
  public static getInstance(): LocalStorageManager {
    if (!LocalStorageManager.instance) {
      LocalStorageManager.instance = new LocalStorageManager();
    }
    return LocalStorageManager.instance;
  }

  /**
   * Initialize storage manager
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Load documents from localStorage
      const documentsData = localStorage.getItem(STORAGE_KEYS.DOCUMENTS);
      if (documentsData) {
        const documents = JSON.parse(documentsData);
        this.documents = new Map(Object.entries(documents));
      }

      // Load chunks from localStorage
      const chunksData = localStorage.getItem(STORAGE_KEYS.CHUNKS);
      if (chunksData) {
        const chunks = JSON.parse(chunksData);
        this.chunks = new Map(Object.entries(chunks));
      }

      this.isInitialized = true;
      console.log('✅ Local Storage Manager initialized');
    } catch (error) {
      console.error('❌ Failed to initialize Local Storage Manager:', error);
      throw new Error('Failed to initialize storage');
    }
  }

  /**
   * Save data to localStorage
   */
  private saveToStorage(): void {
    try {
      // Save documents
      const documentsObj = Object.fromEntries(this.documents);
      localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(documentsObj));

      // Save chunks
      const chunksObj = Object.fromEntries(this.chunks);
      localStorage.setItem(STORAGE_KEYS.CHUNKS, JSON.stringify(chunksObj));

      // Update stats
      this.updateStats();
    } catch (error) {
      console.error('❌ Failed to save to localStorage:', error);
      throw new Error('Storage save failed');
    }
  }

  /**
   * Create a new document
   */
  public async createDocument(
    userId: string,
    filename: string,
    fileType: string,
    fileSize: number,
    content: string
  ): Promise<KnowledgeBaseDocument> {
    await this.initialize();

    const documentId = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const document: KnowledgeBaseDocument = {
      id: documentId,
      userId,
      filename,
      fileType,
      fileSize,
      content,
      status: 'processing',
      chunks: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      metadata: {
        originalFilename: filename,
        contentType: fileType,
        contentLength: content.length
      }
    };

    this.documents.set(documentId, document);
    this.saveToStorage();

    console.log(`✅ Document created: ${documentId}`);
    return document;
  }

  /**
   * Get document by ID
   */
  public async getDocument(documentId: string, userId: string): Promise<KnowledgeBaseDocument | null> {
    await this.initialize();

    const document = this.documents.get(documentId);
    if (!document || document.userId !== userId) {
      return null;
    }

    return document;
  }

  /**
   * Get all documents for a user
   */
  public async getUserDocuments(userId: string): Promise<KnowledgeBaseDocument[]> {
    await this.initialize();

    return Array.from(this.documents.values())
      .filter(doc => doc.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Update document status
   */
  public async updateDocumentStatus(
    documentId: string, 
    userId: string, 
    status: DocumentStatus, 
    errorMessage?: string
  ): Promise<void> {
    await this.initialize();

    const document = this.documents.get(documentId);
    if (!document || document.userId !== userId) {
      throw new Error('Document not found or access denied');
    }

    document.status = status;
    document.updatedAt = new Date();
    
    if (errorMessage) {
      document.metadata.error = errorMessage;
    }

    this.documents.set(documentId, document);
    this.saveToStorage();

    console.log(`✅ Document status updated: ${documentId} -> ${status}`);
  }

  /**
   * Add chunks to document
   */
  public async addDocumentChunks(
    documentId: string, 
    userId: string, 
    chunks: DocumentChunk[]
  ): Promise<void> {
    await this.initialize();

    const document = this.documents.get(documentId);
    if (!document || document.userId !== userId) {
      throw new Error('Document not found or access denied');
    }

    // Store chunks
    this.chunks.set(documentId, chunks);
    
    // Update document
    document.chunks = chunks.map(chunk => chunk.id);
    document.status = 'indexed';
    document.updatedAt = new Date();
    document.metadata.chunkCount = chunks.length;

    this.documents.set(documentId, document);
    this.saveToStorage();

    console.log(`✅ Added ${chunks.length} chunks to document: ${documentId}`);
  }

  /**
   * Search documents
   */
  public async searchDocuments(
    userId: string, 
    query: SearchQuery
  ): Promise<SearchResult[]> {
    await this.initialize();

    const userDocuments = await this.getUserDocuments(userId);
    const results: SearchResult[] = [];

    for (const document of userDocuments) {
      if (document.status !== 'indexed') continue;

      const documentChunks = this.chunks.get(document.id) || [];
      
      for (const chunk of documentChunks) {
        const relevance = this.calculateRelevance(chunk.content, query.text);
        
        if (relevance > 0.1) { // Minimum relevance threshold
          results.push({
            documentId: document.id,
            chunkId: chunk.id,
            content: chunk.content,
            relevance,
            metadata: {
              filename: document.filename,
              chunkIndex: chunk.chunkIndex,
              section: chunk.metadata?.section || 'content'
            }
          });
        }
      }
    }

    // Sort by relevance
    results.sort((a, b) => b.relevance - a.relevance);

    // Limit results
    return results.slice(0, query.maxResults || 10);
  }

  /**
   * Calculate relevance score for search
   */
  private calculateRelevance(content: string, query: string): number {
    const contentLower = content.toLowerCase();
    const queryLower = query.toLowerCase();
    const queryWords = queryLower.split(/\s+/).filter(word => word.length > 2);

    if (queryWords.length === 0) return 0;

    let score = 0;
    let exactMatches = 0;

    for (const word of queryWords) {
      const wordCount = (contentLower.match(new RegExp(word, 'g')) || []).length;
      if (wordCount > 0) {
        score += wordCount;
        exactMatches++;
      }
    }

    // Calculate relevance as percentage of query words found
    const relevance = exactMatches / queryWords.length;
    
    // Boost score for exact phrase matches
    if (contentLower.includes(queryLower)) {
      score += 10;
    }

    return Math.min(relevance + (score * 0.01), 1.0);
  }

  /**
   * Delete document
   */
  public async deleteDocument(documentId: string, userId: string): Promise<void> {
    await this.initialize();

    const document = this.documents.get(documentId);
    if (!document || document.userId !== userId) {
      throw new Error('Document not found or access denied');
    }

    // Remove document
    this.documents.delete(documentId);
    
    // Remove chunks
    this.chunks.delete(documentId);
    
    this.saveToStorage();

    console.log(`✅ Document deleted: ${documentId}`);
  }

  /**
   * Get storage statistics
   */
  public async getStats(userId: string): Promise<KnowledgeBaseStats> {
    await this.initialize();

    const userDocuments = await this.getUserDocuments(userId);
    const totalChunks = userDocuments.reduce((sum, doc) => {
      const chunks = this.chunks.get(doc.id) || [];
      return sum + chunks.length;
    }, 0);

    const totalSize = userDocuments.reduce((sum, doc) => sum + doc.fileSize, 0);

    return {
      totalDocuments: userDocuments.length,
      totalChunks,
      totalSize,
      indexedDocuments: userDocuments.filter(doc => doc.status === 'indexed').length,
      processingDocuments: userDocuments.filter(doc => doc.status === 'processing').length,
      errorDocuments: userDocuments.filter(doc => doc.status === 'error').length
    };
  }

  /**
   * Update storage statistics
   */
  private updateStats(): void {
    try {
      const stats = {
        totalDocuments: this.documents.size,
        totalChunks: Array.from(this.chunks.values()).reduce((sum, chunks) => sum + chunks.length, 0),
        lastUpdated: new Date().toISOString()
      };

      localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
    } catch (error) {
      console.error('❌ Failed to update stats:', error);
    }
  }

  /**
   * Clear all data for a user (GDPR compliance)
   */
  public async clearUserData(userId: string): Promise<void> {
    await this.initialize();

    // Remove user documents
    const userDocumentIds = Array.from(this.documents.entries())
      .filter(([_, doc]) => doc.userId === userId)
      .map(([id, _]) => id);

    for (const documentId of userDocumentIds) {
      this.documents.delete(documentId);
      this.chunks.delete(documentId);
    }

    this.saveToStorage();
    console.log(`✅ Cleared data for user: ${userId}`);
  }

  /**
   * Get storage usage info
   */
  public getStorageInfo(): { used: number; available: number; percentage: number } {
    try {
      const documentsSize = localStorage.getItem(STORAGE_KEYS.DOCUMENTS)?.length || 0;
      const chunksSize = localStorage.getItem(STORAGE_KEYS.CHUNKS)?.length || 0;
      const statsSize = localStorage.getItem(STORAGE_KEYS.STATS)?.length || 0;
      
      const used = documentsSize + chunksSize + statsSize;
      const available = 5 * 1024 * 1024; // 5MB localStorage limit
      const percentage = (used / available) * 100;

      return { used, available, percentage };
    } catch (error) {
      console.error('❌ Failed to get storage info:', error);
      return { used: 0, available: 0, percentage: 0 };
    }
  }

  /**
   * Validate file for upload
   */
  public validateFile(file: File, userId: string): DocumentValidationResult {
    const errors: string[] = [];
    const maxFileSize = 50 * 1024 * 1024; // 50MB
    const supportedTypes = ['application/pdf', 'text/plain', 'text/markdown'];

    // Check file size
    if (file.size > maxFileSize) {
      errors.push(`File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds limit of 50MB`);
    }

    // Check file type
    if (!supportedTypes.includes(file.type)) {
      errors.push(`File type ${file.type} is not supported. Supported types: PDF, TXT, MD`);
    }

    // Check storage space
    const storageInfo = this.getStorageInfo();
    if (storageInfo.percentage > 90) {
      errors.push('Storage space is running low. Please delete some documents.');
    }

    return {
      isValid: errors.length === 0,
      errors,
      fileType: file.type,
      fileSize: file.size
    };
  }
}

// Export singleton instance
export const localStorageManager = LocalStorageManager.getInstance(); 