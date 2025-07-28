// Vector Database Integration for Semantic Search (AI Architect's Approach)
import { SemanticJSONDocument, SemanticJSONPage, SemanticJSONSection } from './semanticJSONConverter';

export interface VectorEmbedding {
  id: string;
  content: string;
  embedding: number[];
  metadata: {
    type: 'document' | 'page' | 'section';
    documentId: string;
    pageId?: string;
    sectionId?: string;
    semanticTags: string[];
    confidence: number;
  };
}

export interface VectorSearchResult {
  id: string;
  content: string;
  similarity: number;
  metadata: {
    type: 'document' | 'page' | 'section';
    documentId: string;
    pageId?: string;
    sectionId?: string;
    semanticTags: string[];
  };
}

export interface VectorDatabaseConfig {
  model: string;
  dimensions: number;
  similarityThreshold: number;
  maxResults: number;
}

export class VectorDatabase {
  private static instance: VectorDatabase;
  private embeddings: Map<string, VectorEmbedding> = new Map();
  private config: VectorDatabaseConfig = {
    model: 'text-embedding-ada-002', // OpenAI embedding model
    dimensions: 1536,
    similarityThreshold: 0.7,
    maxResults: 10
  };

  static getInstance(): VectorDatabase {
    if (!VectorDatabase.instance) {
      VectorDatabase.instance = new VectorDatabase();
    }
    return VectorDatabase.instance;
  }

  /**
   * Store semantic document in vector database
   */
  async storeDocument(semanticJSON: SemanticJSONDocument): Promise<void> {
    console.log(`🗄️ Storing document in vector database: ${semanticJSON.filename}`);
    
    try {
      // Store document-level embedding
      await this.storeDocumentEmbedding(semanticJSON);
      
      // Store page-level embeddings
      for (const page of semanticJSON.pages) {
        await this.storePageEmbedding(semanticJSON, page);
        
        // Store section-level embeddings
        for (const section of page.sections) {
          await this.storeSectionEmbedding(semanticJSON, page, section);
        }
      }
      
      console.log(`✅ Document stored successfully in vector database`);
      console.log(`📊 Total embeddings: ${this.embeddings.size}`);
      
    } catch (error) {
      console.error(`❌ Error storing document in vector database:`, error);
      throw error;
    }
  }

  /**
   * Store document-level embedding
   */
  private async storeDocumentEmbedding(semanticJSON: SemanticJSONDocument): Promise<void> {
    const documentContent = this.generateDocumentContent(semanticJSON);
    const embedding = await this.generateEmbedding(documentContent);
    
    const vectorEmbedding: VectorEmbedding = {
      id: `doc_${semanticJSON.id}`,
      content: documentContent,
      embedding,
      metadata: {
        type: 'document',
        documentId: semanticJSON.id,
        semanticTags: semanticJSON.searchIndex.semanticTags,
        confidence: 1.0
      }
    };
    
    this.embeddings.set(vectorEmbedding.id, vectorEmbedding);
    console.log(`📄 Stored document embedding: ${semanticJSON.filename}`);
  }

  /**
   * Store page-level embedding
   */
  private async storePageEmbedding(
    semanticJSON: SemanticJSONDocument, 
    page: SemanticJSONPage
  ): Promise<void> {
    const pageContent = this.generatePageContent(page);
    const embedding = await this.generateEmbedding(pageContent);
    
    const vectorEmbedding: VectorEmbedding = {
      id: `page_${page.id}`,
      content: pageContent,
      embedding,
      metadata: {
        type: 'page',
        documentId: semanticJSON.id,
        pageId: page.id,
        semanticTags: page.metadata.semanticTags,
        confidence: 0.9
      }
    };
    
    this.embeddings.set(vectorEmbedding.id, vectorEmbedding);
    console.log(`📄 Stored page embedding: ${page.pageNumber}`);
  }

  /**
   * Store section-level embedding
   */
  private async storeSectionEmbedding(
    semanticJSON: SemanticJSONDocument,
    page: SemanticJSONPage,
    section: SemanticJSONSection
  ): Promise<void> {
    const sectionContent = this.generateSectionContent(section);
    const embedding = await this.generateEmbedding(sectionContent);
    
    const vectorEmbedding: VectorEmbedding = {
      id: `section_${section.id}`,
      content: sectionContent,
      embedding,
      metadata: {
        type: 'section',
        documentId: semanticJSON.id,
        pageId: page.id,
        sectionId: section.id,
        semanticTags: section.semanticTags,
        confidence: section.metadata.confidence
      }
    };
    
    this.embeddings.set(vectorEmbedding.id, vectorEmbedding);
  }

  /**
   * Search vector database with semantic query
   */
  async search(query: string, filters?: any): Promise<VectorSearchResult[]> {
    console.log(`🔍 Vector database search: "${query}"`);
    
    try {
      // Generate query embedding
      const queryEmbedding = await this.generateEmbedding(query);
      
      // Search through all embeddings
      const results: { embedding: VectorEmbedding; similarity: number }[] = [];
      
      for (const embedding of this.embeddings.values()) {
        const similarity = this.calculateCosineSimilarity(queryEmbedding, embedding.embedding);
        
        if (similarity >= this.config.similarityThreshold) {
          results.push({ embedding, similarity });
        }
      }
      
      // Sort by similarity and limit results
      const sortedResults = results
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, this.config.maxResults);
      
      // Convert to search results
      const searchResults: VectorSearchResult[] = sortedResults.map(result => ({
        id: result.embedding.id,
        content: result.embedding.content,
        similarity: result.similarity,
        metadata: {
          type: result.embedding.metadata.type,
          documentId: result.embedding.metadata.documentId,
          pageId: result.embedding.metadata.pageId,
          sectionId: result.embedding.metadata.sectionId,
          semanticTags: result.embedding.metadata.semanticTags
        }
      }));
      
      console.log(`✅ Vector search completed: ${searchResults.length} results`);
      console.log(`🎯 Top similarity: ${searchResults[0]?.similarity.toFixed(3) || 'N/A'}`);
      
      return searchResults;
      
    } catch (error) {
      console.error(`❌ Error in vector search:`, error);
      throw error;
    }
  }

  /**
   * Generate embedding for text content
   */
  private async generateEmbedding(text: string): Promise<number[]> {
    // In production, this would call OpenAI's embedding API or similar
    // For now, generate a mock embedding for demonstration
    
    console.log(`🧠 Generating embedding for: ${text.substring(0, 100)}...`);
    
    // Mock embedding generation (1536 dimensions like OpenAI's ada-002)
    const embedding: number[] = [];
    for (let i = 0; i < this.config.dimensions; i++) {
      // Generate pseudo-random embedding based on text content
      const hash = this.simpleHash(text + i.toString());
      embedding.push((hash % 2000 - 1000) / 1000); // Normalize to [-1, 1]
    }
    
    return embedding;
  }

  /**
   * Calculate cosine similarity between two embeddings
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
   * Generate document content for embedding
   */
  private generateDocumentContent(semanticJSON: SemanticJSONDocument): string {
    const parts = [
      `Document: ${semanticJSON.filename}`,
      `Type: ${semanticJSON.documentType}`,
      `Title: ${semanticJSON.metadata.title || 'Untitled'}`,
      `Keywords: ${semanticJSON.metadata.keywords.join(', ')}`,
      `Content: ${semanticJSON.pages.map(p => p.content).join(' ')}`
    ];
    
    return parts.join('\n');
  }

  /**
   * Generate page content for embedding
   */
  private generatePageContent(page: SemanticJSONPage): string {
    const parts = [
      `Page ${page.pageNumber}: ${page.pageType}`,
      `Tags: ${page.metadata.semanticTags.join(', ')}`,
      `Content: ${page.content}`
    ];
    
    return parts.join('\n');
  }

  /**
   * Generate section content for embedding
   */
  private generateSectionContent(section: SemanticJSONSection): string {
    const parts = [
      `Section: ${section.type}`,
      `Tags: ${section.semanticTags.join(', ')}`,
      `Content: ${section.content}`
    ];
    
    return parts.join('\n');
  }

  /**
   * Simple hash function for mock embedding generation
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
   * Get database statistics
   */
  getStats(): { totalEmbeddings: number; documentCount: number; pageCount: number; sectionCount: number } {
    const documentIds = new Set<string>();
    const pageIds = new Set<string>();
    let sectionCount = 0;
    
    for (const embedding of this.embeddings.values()) {
      documentIds.add(embedding.metadata.documentId);
      if (embedding.metadata.pageId) {
        pageIds.add(embedding.metadata.pageId);
      }
      if (embedding.metadata.sectionId) {
        sectionCount++;
      }
    }
    
    return {
      totalEmbeddings: this.embeddings.size,
      documentCount: documentIds.size,
      pageCount: pageIds.size,
      sectionCount
    };
  }

  /**
   * Clear all embeddings
   */
  clear(): void {
    this.embeddings.clear();
    console.log(`🗑️ Vector database cleared`);
  }

  /**
   * Remove document embeddings
   */
  removeDocument(documentId: string): void {
    const embeddingsToRemove: string[] = [];
    
    for (const [id, embedding] of Array.from(this.embeddings.entries())) {
      if (embedding.metadata.documentId === documentId) {
        embeddingsToRemove.push(id);
      }
    }
    
    embeddingsToRemove.forEach(id => this.embeddings.delete(id));
    console.log(`🗑️ Removed ${embeddingsToRemove.length} embeddings for document: ${documentId}`);
  }
}

export const vectorDatabase = VectorDatabase.getInstance(); 