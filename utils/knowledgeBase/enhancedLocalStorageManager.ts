// 🚀 Enhanced Knowledge Base Local Storage Manager
// Platform AI Agents - World's Best Document Processing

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
import { createAdvancedChunks } from './advancedChunkingStrategy';
import { AdvancedSearchEngine } from './advancedSearchEngine';

/**
 * Enhanced Local Storage Keys
 * Platform AI Agents - Advanced Storage
 */
const ENHANCED_STORAGE_KEYS = {
  DOCUMENTS: 'oraicle_kb_enhanced_documents',
  CHUNKS: 'oraicle_kb_enhanced_chunks',
  SEARCH_INDEX: 'oraicle_kb_search_index',
  USER_PREFERENCES: 'oraicle_kb_user_preferences',
  STATS: 'oraicle_kb_enhanced_stats',
  SETTINGS: 'oraicle_kb_enhanced_settings',
  RELATIONSHIPS: 'oraicle_kb_relationships',
  LEARNING_DATA: 'oraicle_kb_learning_data'
} as const;

/**
 * Enhanced Document with Advanced Metadata
 */
interface EnhancedDocument extends KnowledgeBaseDocument {
  semanticAnalysis: {
    documentType: string;
    topics: string[];
    entities: string[];
    complexity: number;
    readability: number;
    sentiment: 'positive' | 'negative' | 'neutral';
    summary: string;
  };
  relationships: {
    relatedDocuments: string[];
    relationshipTypes: string[];
    strength: number[];
  };
  processing: {
    chunkingVersion: string;
    searchIndexVersion: string;
    lastProcessed: Date;
    processingTime: number;
  };
}

/**
 * Enhanced Chunk with Semantic Intelligence
 */
interface EnhancedChunk extends DocumentChunk {
  semanticAnalysis: {
    type: 'concept' | 'procedure' | 'definition' | 'example' | 'summary' | 'code' | 'data';
    importance: number;
    complexity: number;
    keywords: string[];
    entities: string[];
    topics: string[];
    sentiment: 'positive' | 'negative' | 'neutral';
    readability: number;
  };
  contextWindow: {
    previousContext?: string;
    nextContext?: string;
    documentContext: string;
  };
  relationships: {
    relatedChunks: string[];
    relationshipTypes: string[];
    strength: number[];
  };
  metadata: {
    section: string;
    subsection?: string;
    hierarchy: number;
    contentQuality: number;
    semanticDensity: number;
    crossReferences: string[];
  };
}

/**
 * Enhanced Local Storage Manager
 * Platform AI Agents - World's Best Document Processing
 */
export class EnhancedLocalStorageManager {
  private static instance: EnhancedLocalStorageManager;
  private documents: Map<string, EnhancedDocument> = new Map();
  private chunks: Map<string, EnhancedChunk[]> = new Map();
  private searchEngine: AdvancedSearchEngine;
  private isInitialized = false;

  /**
   * Get singleton instance
   */
  public static getInstance(): EnhancedLocalStorageManager {
    if (!EnhancedLocalStorageManager.instance) {
      EnhancedLocalStorageManager.instance = new EnhancedLocalStorageManager();
    }
    return EnhancedLocalStorageManager.instance;
  }

  /**
   * Initialize enhanced storage manager
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Initialize search engine
      this.searchEngine = new AdvancedSearchEngine();
      
      // Load documents from localStorage
      const documentsData = localStorage.getItem(ENHANCED_STORAGE_KEYS.DOCUMENTS);
      if (documentsData) {
        const documents = JSON.parse(documentsData);
        this.documents = new Map(Object.entries(documents));
      }

      // Load chunks from localStorage
      const chunksData = localStorage.getItem(ENHANCED_STORAGE_KEYS.CHUNKS);
      if (chunksData) {
        const chunks = JSON.parse(chunksData);
        this.chunks = new Map(Object.entries(chunks));
      }

      this.isInitialized = true;
      console.log('✅ Enhanced Local Storage Manager initialized');
    } catch (error) {
      console.error('❌ Failed to initialize Enhanced Local Storage Manager:', error);
      throw new Error('Failed to initialize enhanced storage');
    }
  }

  /**
   * Save data to localStorage
   */
  private saveToStorage(): void {
    try {
      // Save documents
      const documentsObj = Object.fromEntries(this.documents);
      localStorage.setItem(ENHANCED_STORAGE_KEYS.DOCUMENTS, JSON.stringify(documentsObj));

      // Save chunks
      const chunksObj = Object.fromEntries(this.chunks);
      localStorage.setItem(ENHANCED_STORAGE_KEYS.CHUNKS, JSON.stringify(chunksObj));

      // Update stats
      this.updateStats();
    } catch (error) {
      console.error('❌ Failed to save to localStorage:', error);
      throw new Error('Storage save failed');
    }
  }

  /**
   * Create enhanced document with advanced processing
   */
  public async createEnhancedDocument(
    userId: string,
    filename: string,
    fileType: string,
    fileSize: number,
    content: string
  ): Promise<EnhancedDocument> {
    await this.initialize();

    const startTime = Date.now();
    const documentId = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log(`🚀 Creating enhanced document: ${documentId}`);

    // 1. Analyze document content
    const semanticAnalysis = await this.analyzeDocument(content, fileType);
    
    // 2. Create enhanced document
    const document: EnhancedDocument = {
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
      },
      semanticAnalysis,
      relationships: {
        relatedDocuments: [],
        relationshipTypes: [],
        strength: []
      },
      processing: {
        chunkingVersion: '2.0.0',
        searchIndexVersion: '2.0.0',
        lastProcessed: new Date(),
        processingTime: 0
      }
    };

    // 3. Create advanced chunks
    const chunks = await createAdvancedChunks(content, documentId, fileType);
    const enhancedChunks = chunks.map(chunk => this.convertToEnhancedChunk(chunk));
    
    // 4. Store chunks
    this.chunks.set(documentId, enhancedChunks);
    
    // 5. Update document
    document.chunks = enhancedChunks.map(chunk => chunk.id);
    document.status = 'indexed';
    document.updatedAt = new Date();
    document.metadata.chunkCount = enhancedChunks.length;
    document.processing.processingTime = Date.now() - startTime;

    // 6. Build document relationships
    await this.buildDocumentRelationships(document, enhancedChunks);

    this.documents.set(documentId, document);
    this.saveToStorage();

    console.log(`✅ Enhanced document created: ${documentId} (${enhancedChunks.length} chunks, ${document.processing.processingTime}ms)`);
    return document;
  }

  /**
   * Analyze document content for semantic understanding
   */
  private async analyzeDocument(content: string, fileType: string): Promise<EnhancedDocument['semanticAnalysis']> {
    // Extract topics
    const topics = this.extractDocumentTopics(content);
    
    // Extract entities
    const entities = this.extractDocumentEntities(content);
    
    // Calculate complexity
    const complexity = this.calculateDocumentComplexity(content);
    
    // Calculate readability
    const readability = this.calculateDocumentReadability(content);
    
    // Analyze sentiment
    const sentiment = this.analyzeDocumentSentiment(content);
    
    // Generate summary
    const summary = this.generateDocumentSummary(content);
    
    // Determine document type
    const documentType = this.determineDocumentType(content, fileType);

    return {
      documentType,
      topics,
      entities,
      complexity,
      readability,
      sentiment,
      summary
    };
  }

  /**
   * Convert advanced chunk to enhanced chunk
   */
  private convertToEnhancedChunk(chunk: any): EnhancedChunk {
    return {
      id: chunk.id,
      documentId: chunk.documentId,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      metadata: chunk.metadata,
      semanticAnalysis: chunk.semanticAnalysis,
      contextWindow: chunk.contextWindow,
      relationships: chunk.relationships
    };
  }

  /**
   * Build relationships between documents
   */
  private async buildDocumentRelationships(
    document: EnhancedDocument,
    chunks: EnhancedChunk[]
  ): Promise<void> {
    const relationships: string[] = [];
    const relationshipTypes: string[] = [];
    const strength: number[] = [];

    // Get all other documents
    const otherDocuments = Array.from(this.documents.values())
      .filter(doc => doc.id !== document.id && doc.status === 'indexed');

    for (const otherDoc of otherDocuments) {
      const relationship = this.calculateDocumentRelationship(document, otherDoc, chunks);
      
      if (relationship.strength > 0.3) {
        relationships.push(otherDoc.id);
        relationshipTypes.push(relationship.type);
        strength.push(relationship.strength);
      }
    }

    // Keep top relationships
    const topRelationships = this.getTopRelationships(relationships, relationshipTypes, strength, 5);
    document.relationships.relatedDocuments = topRelationships.ids;
    document.relationships.relationshipTypes = topRelationships.types;
    document.relationships.strength = topRelationships.strengths;
  }

  /**
   * Calculate relationship between two documents
   */
  private calculateDocumentRelationship(
    doc1: EnhancedDocument,
    doc2: EnhancedDocument,
    doc1Chunks: EnhancedChunk[]
  ): { type: string; strength: number } {
    // Topic similarity
    const topicOverlap = this.calculateTopicOverlap(doc1.semanticAnalysis.topics, doc2.semanticAnalysis.topics);
    
    // Entity similarity
    const entityOverlap = this.calculateEntityOverlap(doc1.semanticAnalysis.entities, doc2.semanticAnalysis.entities);
    
    // Content similarity
    const contentSimilarity = this.calculateContentSimilarity(doc1.content, doc2.content);
    
    // Document type relationship
    const typeRelationship = this.calculateDocumentTypeRelationship(doc1.semanticAnalysis.documentType, doc2.semanticAnalysis.documentType);
    
    // Calculate overall relationship strength
    const strength = (
      topicOverlap * 0.3 +
      entityOverlap * 0.25 +
      contentSimilarity * 0.2 +
      typeRelationship * 0.25
    );
    
    // Determine relationship type
    let type = 'related';
    if (topicOverlap > 0.7) type = 'topic_similar';
    if (entityOverlap > 0.7) type = 'entity_similar';
    if (contentSimilarity > 0.6) type = 'content_similar';
    if (typeRelationship > 0.8) type = 'type_similar';
    
    return { type, strength };
  }

  /**
   * Enhanced search with advanced capabilities
   */
  public async enhancedSearch(
    userId: string,
    query: SearchQuery,
    context?: any
  ): Promise<SearchResult[]> {
    await this.initialize();

    const userDocuments = await this.getUserDocuments(userId);
    const enhancedDocuments = userDocuments.filter(doc => doc.status === 'indexed');

    // Use advanced search engine
    const results = await this.searchEngine.search(query.text, enhancedDocuments, userId, context);
    
    // Convert to standard SearchResult format
    return results.map(result => ({
      documentId: result.documentId,
      chunkId: result.chunkId,
      content: result.content,
      relevance: result.relevance,
      metadata: result.metadata
    }));
  }

  /**
   * Get enhanced document by ID
   */
  public async getEnhancedDocument(documentId: string, userId: string): Promise<EnhancedDocument | null> {
    await this.initialize();

    const document = this.documents.get(documentId);
    if (!document || document.userId !== userId) {
      return null;
    }

    return document;
  }

  /**
   * Get all enhanced documents for a user
   */
  public async getUserDocuments(userId: string): Promise<EnhancedDocument[]> {
    await this.initialize();

    return Array.from(this.documents.values())
      .filter(doc => doc.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Get enhanced chunks for a document
   */
  public async getDocumentChunks(documentId: string, userId: string): Promise<EnhancedChunk[]> {
    await this.initialize();

    const document = this.documents.get(documentId);
    if (!document || document.userId !== userId) {
      return [];
    }

    return this.chunks.get(documentId) || [];
  }

  /**
   * Update enhanced document status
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

    console.log(`✅ Enhanced document status updated: ${documentId} -> ${status}`);
  }

  /**
   * Delete enhanced document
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

    console.log(`✅ Enhanced document deleted: ${documentId}`);
  }

  /**
   * Get enhanced storage statistics
   */
  public async getEnhancedStats(userId: string): Promise<KnowledgeBaseStats & {
    semanticAnalysis: {
      totalTopics: number;
      totalEntities: number;
      averageComplexity: number;
      averageReadability: number;
    };
    relationships: {
      totalRelationships: number;
      averageRelationshipStrength: number;
    };
    processing: {
      averageProcessingTime: number;
      totalProcessingTime: number;
    };
  }> {
    await this.initialize();

    const userDocuments = await this.getUserDocuments(userId);
    const totalChunks = userDocuments.reduce((sum, doc) => {
      const chunks = this.chunks.get(doc.id) || [];
      return sum + chunks.length;
    }, 0);

    const totalSize = userDocuments.reduce((sum, doc) => sum + doc.fileSize, 0);

    // Calculate semantic analysis stats
    const allTopics = new Set<string>();
    const allEntities = new Set<string>();
    let totalComplexity = 0;
    let totalReadability = 0;

    userDocuments.forEach(doc => {
      doc.semanticAnalysis.topics.forEach(topic => allTopics.add(topic));
      doc.semanticAnalysis.entities.forEach(entity => allEntities.add(entity));
      totalComplexity += doc.semanticAnalysis.complexity;
      totalReadability += doc.semanticAnalysis.readability;
    });

    // Calculate relationship stats
    let totalRelationships = 0;
    let totalRelationshipStrength = 0;

    userDocuments.forEach(doc => {
      totalRelationships += doc.relationships.relatedDocuments.length;
      totalRelationshipStrength += doc.relationships.strength.reduce((sum, strength) => sum + strength, 0);
    });

    // Calculate processing stats
    const totalProcessingTime = userDocuments.reduce((sum, doc) => sum + doc.processing.processingTime, 0);

    return {
      totalDocuments: userDocuments.length,
      totalChunks,
      totalSize,
      indexedDocuments: userDocuments.filter(doc => doc.status === 'indexed').length,
      processingDocuments: userDocuments.filter(doc => doc.status === 'processing').length,
      errorDocuments: userDocuments.filter(doc => doc.status === 'error').length,
      semanticAnalysis: {
        totalTopics: allTopics.size,
        totalEntities: allEntities.size,
        averageComplexity: userDocuments.length > 0 ? totalComplexity / userDocuments.length : 0,
        averageReadability: userDocuments.length > 0 ? totalReadability / userDocuments.length : 0
      },
      relationships: {
        totalRelationships,
        averageRelationshipStrength: totalRelationships > 0 ? totalRelationshipStrength / totalRelationships : 0
      },
      processing: {
        averageProcessingTime: userDocuments.length > 0 ? totalProcessingTime / userDocuments.length : 0,
        totalProcessingTime
      }
    };
  }

  /**
   * Validate file for enhanced upload
   */
  public validateFile(file: File, userId: string): DocumentValidationResult {
    const errors: string[] = [];
    const maxFileSize = 100 * 1024 * 1024; // 100MB for enhanced processing
    const supportedTypes = ['application/pdf', 'text/plain', 'text/markdown', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

    // Check file size
    if (file.size > maxFileSize) {
      errors.push(`File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds limit of 100MB`);
    }

    // Check file type
    if (!supportedTypes.includes(file.type)) {
      errors.push(`File type ${file.type} is not supported. Supported types: PDF, TXT, MD, DOCX`);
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

  // Helper methods
  private extractDocumentTopics(content: string): string[] {
    const topicWords = ['technology', 'business', 'science', 'health', 'education', 'finance', 'art', 'sports', 'politics', 'environment'];
    return topicWords.filter(topic => content.toLowerCase().includes(topic));
  }

  private extractDocumentEntities(content: string): string[] {
    const entityPatterns = [
      /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g,
      /\b\d{4}\b/g,
      /\b[A-Z]{2,}\b/g
    ];
    
    const entities = new Set<string>();
    entityPatterns.forEach(pattern => {
      const matches = content.match(pattern) || [];
      matches.forEach(match => entities.add(match));
    });
    
    return Array.from(entities);
  }

  private calculateDocumentComplexity(content: string): number {
    const words = content.split(/\s+/).length;
    const sentences = content.split(/[.!?]+/).length;
    const avgWordsPerSentence = words / sentences;
    
    if (avgWordsPerSentence > 25) return 0.8;
    if (avgWordsPerSentence > 20) return 0.6;
    if (avgWordsPerSentence > 15) return 0.4;
    return 0.2;
  }

  private calculateDocumentReadability(content: string): number {
    const words = content.split(/\s+/).length;
    const sentences = content.split(/[.!?]+/).length;
    const syllables = this.estimateSyllables(content);
    
    const fleschScore = 206.835 - (1.015 * (words / sentences)) - (84.6 * (syllables / words));
    return Math.max(0, Math.min(1, fleschScore / 100));
  }

  private estimateSyllables(text: string): number {
    return text.toLowerCase()
      .replace(/[^a-z]/g, '')
      .replace(/[^aeiouy]+/g, ' ')
      .trim()
      .split(/\s+/)
      .length;
  }

  private analyzeDocumentSentiment(content: string): 'positive' | 'negative' | 'neutral' {
    const positiveWords = ['good', 'great', 'excellent', 'amazing', 'wonderful', 'beneficial', 'success', 'improve'];
    const negativeWords = ['bad', 'terrible', 'awful', 'problem', 'issue', 'difficult', 'failure', 'worse'];
    
    const lowerContent = content.toLowerCase();
    const positiveCount = positiveWords.filter(word => lowerContent.includes(word)).length;
    const negativeCount = negativeWords.filter(word => lowerContent.includes(word)).length;
    
    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';
    return 'neutral';
  }

  private generateDocumentSummary(content: string): string {
    const sentences = content.split(/[.!?]+/).filter(sentence => sentence.trim());
    const importantSentences = sentences
      .filter(sentence => sentence.length > 50 && sentence.length < 200)
      .slice(0, 3);
    
    return importantSentences.join('. ') + '.';
  }

  private determineDocumentType(content: string, fileType: string): string {
    const lowerContent = content.toLowerCase();
    
    if (/\b(function|class|algorithm|procedure|method|api|interface)\b/.test(lowerContent)) {
      return 'technical_document';
    }
    
    if (/\b(chapter|section|part|step|item|list)\b/.test(lowerContent)) {
      return 'structured_document';
    }
    
    if (/\b(story|narrative|experience|journey|adventure)\b/.test(lowerContent)) {
      return 'narrative_document';
    }
    
    if (fileType === 'application/pdf') {
      return 'pdf_document';
    }
    
    return 'general_document';
  }

  private calculateTopicOverlap(topics1: string[], topics2: string[]): number {
    const intersection = topics1.filter(topic => topics2.includes(topic));
    const union = [...new Set([...topics1, ...topics2])];
    return union.length > 0 ? intersection.length / union.length : 0;
  }

  private calculateEntityOverlap(entities1: string[], entities2: string[]): number {
    const intersection = entities1.filter(entity => entities2.includes(entity));
    const union = [...new Set([...entities1, ...entities2])];
    return union.length > 0 ? intersection.length / union.length : 0;
  }

  private calculateContentSimilarity(content1: string, content2: string): number {
    const words1 = new Set(content1.toLowerCase().split(/\s+/));
    const words2 = new Set(content2.toLowerCase().split(/\s+/));
    
    const intersection = new Set([...words1].filter(word => words2.has(word)));
    const union = new Set([...words1, ...words2]);
    
    return union.size > 0 ? intersection.size / union.size : 0;
  }

  private calculateDocumentTypeRelationship(type1: string, type2: string): number {
    if (type1 === type2) return 1.0;
    
    const relatedTypes = {
      'technical_document': ['pdf_document', 'structured_document'],
      'structured_document': ['technical_document', 'general_document'],
      'narrative_document': ['general_document'],
      'pdf_document': ['technical_document', 'structured_document'],
      'general_document': ['structured_document', 'narrative_document']
    };
    
    const related = relatedTypes[type1 as keyof typeof relatedTypes] || [];
    return related.includes(type2) ? 0.7 : 0.3;
  }

  private getTopRelationships(ids: string[], types: string[], strengths: number[], maxCount: number): {
    ids: string[];
    types: string[];
    strengths: number[];
  } {
    const combined = ids.map((id, index) => ({ id, type: types[index], strength: strengths[index] }));
    const sorted = combined.sort((a, b) => b.strength - a.strength);
    const top = sorted.slice(0, maxCount);
    
    return {
      ids: top.map(item => item.id),
      types: top.map(item => item.type),
      strengths: top.map(item => item.strength)
    };
  }

  private getStorageInfo(): { used: number; available: number; percentage: number } {
    try {
      const documentsSize = localStorage.getItem(ENHANCED_STORAGE_KEYS.DOCUMENTS)?.length || 0;
      const chunksSize = localStorage.getItem(ENHANCED_STORAGE_KEYS.CHUNKS)?.length || 0;
      const searchIndexSize = localStorage.getItem(ENHANCED_STORAGE_KEYS.SEARCH_INDEX)?.length || 0;
      const userPreferencesSize = localStorage.getItem(ENHANCED_STORAGE_KEYS.USER_PREFERENCES)?.length || 0;
      const statsSize = localStorage.getItem(ENHANCED_STORAGE_KEYS.STATS)?.length || 0;
      
      const used = documentsSize + chunksSize + searchIndexSize + userPreferencesSize + statsSize;
      const available = 5 * 1024 * 1024; // 5MB localStorage limit
      const percentage = (used / available) * 100;

      return { used, available, percentage };
    } catch (error) {
      console.error('❌ Failed to get storage info:', error);
      return { used: 0, available: 0, percentage: 0 };
    }
  }

  private updateStats(): void {
    try {
      const stats = {
        totalDocuments: this.documents.size,
        totalChunks: Array.from(this.chunks.values()).reduce((sum, chunks) => sum + chunks.length, 0),
        lastUpdated: new Date().toISOString()
      };

      localStorage.setItem(ENHANCED_STORAGE_KEYS.STATS, JSON.stringify(stats));
    } catch (error) {
      console.error('❌ Failed to update stats:', error);
    }
  }
}

// Export singleton instance
export const enhancedLocalStorageManager = EnhancedLocalStorageManager.getInstance(); 