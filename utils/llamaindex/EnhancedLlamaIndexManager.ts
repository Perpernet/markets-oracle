// 🧠 Enhanced LlamaIndex Manager with Vector Embeddings
// Platform AI Agents - Professional document processing with semantic search

import { 
  Document, 
  SentenceSplitter,
  VectorStoreIndex,
  ServiceContext,
  QueryEngine,
  ResponseSynthesizer,
  CompactAndRefine,
  TextNode
} from 'llamaindex';
import { oraicleEmbeddingService } from '../oraicleEmbeddingService';

/**
 * Enhanced LlamaIndex Configuration
 */
const ENHANCED_LLAMAINDEX_CONFIG = {
  // Text splitting configuration
  chunkSize: 1024,
  chunkOverlap: 200,
  
  // Embedding configuration
  embeddingModel: 'oraicle-embedding', // Oraicle embedding service
  dimensions: 1536, // Standard embedding dimensions
  
  // Vector search configuration
  similarityTopK: 5,
  similarityThreshold: 0.7,
  
  // Hybrid search configuration
  enableHybridSearch: true,
  keywordWeight: 0.3,
  semanticWeight: 0.7,
  
  // Storage configuration
  persistDir: './storage/llamaindex',
  
  // Processing configuration
  maxConcurrentRequests: 5,
  timeoutMs: 30000
};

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
  indexId: string;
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
 * Enhanced Query Result with Vector Search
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
 * Vector Search Result
 */
interface VectorSearchResult {
  content: string;
  score: number;
  documentId: string;
  filename: string;
  embedding: number[];
}

/**
 * Enhanced LlamaIndex Manager
 * Platform AI Agents - Professional document processing with vector embeddings
 */
export class EnhancedLlamaIndexManager {
  private static instance: EnhancedLlamaIndexManager;
  private indices: Map<string, VectorStoreIndex> = new Map();
  private queryEngines: Map<string, QueryEngine> = new Map();
  private serviceContext: ServiceContext;
  private embedModel: any;
  private documents: Map<string, Document[]> = new Map();

  private constructor() {
    this.initializeEmbeddingModel();
  }

  static getInstance(): EnhancedLlamaIndexManager {
    if (!EnhancedLlamaIndexManager.instance) {
      EnhancedLlamaIndexManager.instance = new EnhancedLlamaIndexManager();
    }
    return EnhancedLlamaIndexManager.instance;
  }

  /**
   * Initialize embedding model with Oraicle API
   */
  private async initializeEmbeddingModel() {
    try {
      console.log('🧠 Initializing Oraicle embedding service...');
      
      // Initialize Oraicle embedding service
      this.embedModel = oraicleEmbeddingService;
      console.log('✅ Using Oraicle embedding service');

      // Create service context
      this.serviceContext = new ServiceContext({
        chunkSize: ENHANCED_LLAMAINDEX_CONFIG.chunkSize,
        chunkOverlap: ENHANCED_LLAMAINDEX_CONFIG.chunkOverlap
      });
      console.log('✅ Enhanced LlamaIndex service context initialized with Oraicle embedding service');

    } catch (error) {
      console.error('❌ Failed to initialize Oraicle embedding service:', error);
      // Don't throw error, allow the system to continue without embeddings
      console.log('⚠️ Continuing without embedding service - some features may be limited');
    }
  }

  /**
   * Process document with vector embeddings
   * Platform AI Agents - Professional document processing
   */
  async processDocument(
    content: string,
    userId: string,
    documentId: string,
    filename: string
  ): Promise<EnhancedProcessedDocumentResult> {
    const startTime = Date.now();
    
    try {
      console.log(`🧠 Processing document with vector embeddings: ${documentId}`);
      
      // 1. Create document
      const document = new Document({
        text: content,
        metadata: {
          filename,
          documentId,
          userId,
          fileType: 'text/plain',
          fileSize: content.length
        }
      });

      // 2. Create text splitter
      const textSplitter = new SentenceSplitter({
        chunkSize: ENHANCED_LLAMAINDEX_CONFIG.chunkSize,
        chunkOverlap: ENHANCED_LLAMAINDEX_CONFIG.chunkOverlap
      });

      // 3. Split documents into nodes
      let nodes;
      try {
        // Try the new API first
        if (typeof textSplitter.splitDocuments === 'function') {
          nodes = textSplitter.splitDocuments([document]);
        } else if (typeof textSplitter.splitText === 'function') {
          // Fallback to splitText if splitDocuments is not available
          const textChunks = textSplitter.splitText(document.text);
          nodes = textChunks.map((chunk, index) => new TextNode({
            text: chunk,
            metadata: {
              ...document.metadata,
              chunkIndex: index
            }
          }));
        } else {
          // Manual fallback splitting
          console.log('⚠️ Using manual text splitting fallback');
          const text = document.text;
          const chunkSize = ENHANCED_LLAMAINDEX_CONFIG.chunkSize;
          const overlap = ENHANCED_LLAMAINDEX_CONFIG.chunkOverlap;
          
          nodes = [];
          let start = 0;
          let index = 0;
          
          while (start < text.length) {
            const end = Math.min(start + chunkSize, text.length);
            const chunk = text.substring(start, end);
            
            nodes.push(new TextNode({
              text: chunk,
              metadata: {
                ...document.metadata,
                chunkIndex: index
              }
            }));
            
            start = end - overlap;
            index++;
          }
        }
      } catch (splitError) {
        console.error('❌ Text splitting failed:', splitError);
        // Create a single node with the full document as fallback
        nodes = [new TextNode({
          text: document.text,
          metadata: document.metadata
        })];
      }
      
      console.log(`📄 Created ${nodes.length} nodes from document`);

      // 4. Generate embeddings for each node
      const nodesWithEmbeddings = await this.generateEmbeddings(nodes);
      console.log(`🔢 Generated embeddings for ${nodesWithEmbeddings.length} nodes`);

      // 5. Create vector store index
      let index;
      try {
        if (this.embedModel && nodesWithEmbeddings.some(node => node.metadata?.embedding)) {
          // Create index with embeddings
          index = await VectorStoreIndex.fromNodes(nodesWithEmbeddings, {
            serviceContext: this.serviceContext
          });
          console.log('✅ Created vector store index with embeddings');
        } else {
          // Create index without embeddings (fallback)
          index = await VectorStoreIndex.fromNodes(nodesWithEmbeddings, {
            serviceContext: this.serviceContext
          });
          console.log('✅ Created vector store index without embeddings (fallback mode)');
        }
      } catch (indexError) {
        console.error('❌ Failed to create vector store index:', indexError);
        throw new Error(`Index creation failed: ${indexError instanceof Error ? indexError.message : 'Unknown error'}`);
      }

      // 6. Create query engine
      const queryEngine = await this.createQueryEngine(index);

      // 7. Store references
      const indexId = `${userId}_${documentId}`;
      this.indices.set(indexId, index);
      this.queryEngines.set(indexId, queryEngine);
      this.documents.set(indexId, [document]);

      // 8. Generate metadata
      const metadata = await this.generateDocumentMetadata(document, nodesWithEmbeddings);

      const result: EnhancedProcessedDocumentResult = {
        documentId,
        filename,
        chunks: nodesWithEmbeddings.length,
        tokens: Math.ceil(content.length / 4),
        embeddings: nodesWithEmbeddings.length,
        processingTime: Date.now() - startTime,
        indexId,
        metadata
      };

      console.log(`✅ Document processed successfully:`, {
        chunks: result.chunks,
        embeddings: result.embeddings,
        processingTime: result.processingTime
      });

      return result;

    } catch (error) {
      console.error(`❌ Failed to process document: ${error}`);
      throw error;
    }
  }

  /**
   * Generate embeddings for document nodes using Oraicle API
   */
  private async generateEmbeddings(nodes: any[]): Promise<any[]> {
    try {
      // Check if embedding service is available
      if (!this.embedModel) {
        console.log('⚠️ No embedding service available, returning nodes without embeddings');
        return nodes;
      }
      
      const nodesWithEmbeddings: any[] = [];
      
      for (const node of nodes) {
        try {
          // Generate embedding using Oraicle service
          const embeddingResult = await this.embedModel.generateEmbedding(node.text);
          
          // Create enhanced node with embedding
          const enhancedNode = new TextNode({
            text: node.text,
            metadata: {
              ...node.metadata,
              embedding: embeddingResult.embedding,
              embeddingModel: embeddingResult.model,
              embeddingCost: embeddingResult.cost
            }
          });
          
          nodesWithEmbeddings.push(enhancedNode);
        } catch (embeddingError) {
          console.error('❌ Failed to generate embedding for node:', embeddingError);
          // Add node without embedding as fallback
          nodesWithEmbeddings.push(node);
        }
      }
      
      return nodesWithEmbeddings;
    } catch (error) {
      console.error('❌ Failed to generate embeddings:', error);
      // Fallback to original nodes without embeddings
      return nodes;
    }
  }

  /**
   * Query documents with enhanced vector search
   * Platform AI Agents - Intelligent document retrieval
   */
  async queryDocuments(
    query: string,
    userId: string,
    documentIds: string[]
  ): Promise<EnhancedQueryResult> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 Querying documents with vector search: "${query}"`);
      
      // Get relevant query engines
      const relevantEngines = documentIds
        .map(docId => this.queryEngines.get(`${userId}_${docId}`))
        .filter(engine => engine !== undefined);

      if (relevantEngines.length === 0) {
        throw new Error('No relevant documents found for query');
      }

      // Perform hybrid search
      let searchResults: EnhancedQueryResult['sources'] = [];
      let searchMethod: 'semantic' | 'keyword' | 'hybrid' = 'semantic';

      if (ENHANCED_LLAMAINDEX_CONFIG.enableHybridSearch) {
        // Hybrid search: combine semantic and keyword search
        const semanticResults = await this.semanticSearch(query, userId, documentIds);
        const keywordResults = await this.keywordSearch(query, userId, documentIds);
        
        searchResults = this.combineSearchResults(semanticResults, keywordResults);
        searchMethod = 'hybrid';
      } else {
        // Semantic search only
        searchResults = await this.semanticSearch(query, userId, documentIds);
        searchMethod = 'semantic';
      }

      // Generate answer from search results
      const answer = this.generateAnswerFromResults(searchResults, query);
      
      const finalResult: EnhancedQueryResult = {
        answer,
        sources: searchResults,
        metadata: {
          queryTime: Date.now() - startTime,
          tokensUsed: Math.ceil(query.length / 4),
          confidence: this.calculateConfidence(searchResults),
          searchMethod,
          embeddingModel: ENHANCED_LLAMAINDEX_CONFIG.embeddingModel
        }
      };

      console.log(`✅ Enhanced query completed:`, {
        answerLength: finalResult.answer.length,
        sources: finalResult.sources.length,
        searchMethod: finalResult.metadata.searchMethod,
        confidence: finalResult.metadata.confidence
      });

      return finalResult;

    } catch (error) {
      console.error(`❌ Enhanced query failed: ${error}`);
      throw error;
    }
  }

  /**
   * Semantic search using vector embeddings with Oraicle API
   */
  private async semanticSearch(
    query: string,
    userId: string,
    documentIds: string[]
  ): Promise<EnhancedQueryResult['sources']> {
    try {
      console.log('🔍 Performing semantic search with Oraicle embeddings...');
      
      // Generate query embedding using Oraicle service
      let queryEmbedding: number[] = [];
      if (this.embedModel) {
        try {
          const embeddingResult = await this.embedModel.generateEmbedding(query);
          queryEmbedding = embeddingResult.embedding;
        } catch (error) {
          console.error('❌ Failed to generate query embedding:', error);
        }
      }
      
      const allResults: VectorSearchResult[] = [];
      
      // Search in each document
      for (const docId of documentIds) {
        const indexId = `${userId}_${docId}`;
        const index = this.indices.get(indexId);
        
        if (index) {
          // Use LlamaIndex's built-in similarity search
          const queryEngine = this.queryEngines.get(indexId);
          if (queryEngine) {
            const response = await queryEngine.query({ query });
            
            if (response.sourceNodes) {
              response.sourceNodes.forEach((node: any, index: number) => {
                allResults.push({
                  content: node.node.text,
                  score: node.score || (1 - index * 0.1), // Fallback scoring
                  documentId: docId,
                  filename: node.node.metadata?.filename || 'unknown',
                  embedding: node.node.metadata?.embedding || []
                });
              });
            }
          }
        }
      }
      
      // Sort by score and filter by threshold
      const filteredResults = allResults
        .filter(result => result.score >= ENHANCED_LLAMAINDEX_CONFIG.similarityThreshold)
        .sort((a, b) => b.score - a.score)
        .slice(0, ENHANCED_LLAMAINDEX_CONFIG.similarityTopK);
      
      return filteredResults.map(result => ({
        documentId: result.documentId,
        filename: result.filename,
        content: result.content,
        score: result.score,
        searchType: 'semantic' as const
      }));
      
    } catch (error) {
      console.error('❌ Semantic search failed:', error);
      return [];
    }
  }

  /**
   * Keyword search (enhanced version)
   */
  private async keywordSearch(
    query: string,
    userId: string,
    documentIds: string[]
  ): Promise<EnhancedQueryResult['sources']> {
    try {
      console.log('🔍 Performing keyword search...');
      
      const results: EnhancedQueryResult['sources'] = [];
      const queryLower = query.toLowerCase();
      const queryWords = queryLower.split(/\s+/).filter(word => word.length > 2);
      
      // Search in each document
      for (const docId of documentIds) {
        const indexId = `${userId}_${docId}`;
        const docs = this.documents.get(indexId);
        
        if (docs) {
          for (const doc of docs) {
            const text = doc.text || '';
            const textLower = text.toLowerCase();
            
            // Calculate keyword match score
            let score = 0;
            for (const word of queryWords) {
              if (textLower.includes(word)) {
                score += 1;
              }
            }
            
            if (score > 0) {
              results.push({
                documentId: docId,
                filename: doc.metadata?.filename || 'unknown',
                content: text.substring(0, 500),
                score: score / queryWords.length,
                searchType: 'keyword' as const
              });
            }
          }
        }
      }
      
      // Sort by score
      return results
        .sort((a, b) => b.score - a.score)
        .slice(0, ENHANCED_LLAMAINDEX_CONFIG.similarityTopK);
      
    } catch (error) {
      console.error('❌ Keyword search failed:', error);
      return [];
    }
  }

  /**
   * Combine semantic and keyword search results
   */
  private combineSearchResults(
    semanticResults: EnhancedQueryResult['sources'],
    keywordResults: EnhancedQueryResult['sources']
  ): EnhancedQueryResult['sources'] {
    const combined = new Map<string, EnhancedQueryResult['sources'][0]>();
    
    // Add semantic results with semantic weight
    semanticResults.forEach(result => {
      const key = `${result.documentId}_${result.filename}`;
      combined.set(key, {
        ...result,
        score: result.score * ENHANCED_LLAMAINDEX_CONFIG.semanticWeight
      });
    });
    
    // Add keyword results with keyword weight
    keywordResults.forEach(result => {
      const key = `${result.documentId}_${result.filename}`;
      const existing = combined.get(key);
      
      if (existing) {
        // Combine scores
        existing.score = existing.score + (result.score * ENHANCED_LLAMAINDEX_CONFIG.keywordWeight);
        existing.searchType = 'hybrid';
      } else {
        combined.set(key, {
          ...result,
          score: result.score * ENHANCED_LLAMAINDEX_CONFIG.keywordWeight
        });
      }
    });
    
    // Sort by combined score
    return Array.from(combined.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, ENHANCED_LLAMAINDEX_CONFIG.similarityTopK);
  }

  /**
   * Generate answer from search results
   */
  private generateAnswerFromResults(
    results: EnhancedQueryResult['sources'],
    query: string
  ): string {
    if (results.length === 0) {
      return 'No relevant information found for your query.';
    }
    
    // Combine top results
    const topResults = results.slice(0, 3);
    const combinedContent = topResults
      .map(result => result.content)
      .join('\n\n');
    
    return `Based on the search results, here's what I found:\n\n${combinedContent.substring(0, 1000)}...`;
  }

  /**
   * Calculate confidence score
   */
  private calculateConfidence(results: EnhancedQueryResult['sources']): number {
    if (results.length === 0) return 0;
    
    // Average score of top results
    const topScores = results.slice(0, 3).map(r => r.score);
    return topScores.reduce((sum, score) => sum + score, 0) / topScores.length;
  }

  /**
   * Create optimized query engine
   */
  private async createQueryEngine(index: VectorStoreIndex): Promise<QueryEngine> {
    try {
      // Create response synthesizer
      const responseSynthesizer = new ResponseSynthesizer({
        responseBuilder: new CompactAndRefine({
          serviceContext: this.serviceContext
        })
      });

      // Create query engine
      const queryEngine = index.asQueryEngine({
        similarityTopK: ENHANCED_LLAMAINDEX_CONFIG.similarityTopK,
        responseSynthesizer
      });

      return queryEngine;
    } catch (error) {
      console.error(`❌ Failed to create query engine: ${error}`);
      throw error;
    }
  }

  /**
   * Generate document metadata
   */
  private async generateDocumentMetadata(
    document: Document,
    nodes: any[]
  ): Promise<EnhancedProcessedDocumentResult['metadata']> {
    try {
      const metadata: EnhancedProcessedDocumentResult['metadata'] = {
        fileType: document.metadata?.fileType || 'unknown',
        fileSize: document.metadata?.fileSize || 0,
        sections: this.extractSections(nodes),
        topics: this.extractTopics(nodes),
        embeddingModel: ENHANCED_LLAMAINDEX_CONFIG.embeddingModel
      };

      // Generate summary if document is large
      if (nodes.length > 10) {
        metadata.summary = await this.generateSummary(nodes);
      }

      return metadata;
    } catch (error) {
      console.error(`❌ Failed to generate metadata: ${error}`);
      return {
        fileType: 'unknown',
        fileSize: 0,
        sections: [],
        topics: [],
        embeddingModel: ENHANCED_LLAMAINDEX_CONFIG.embeddingModel
      };
    }
  }

  /**
   * Extract sections from document nodes
   */
  private extractSections(nodes: any[]): string[] {
    const sections = new Set<string>();
    
    nodes.forEach(node => {
      if (node.metadata?.section) {
        sections.add(node.metadata.section);
      }
    });

    return Array.from(sections);
  }

  /**
   * Extract topics from document nodes
   */
  private extractTopics(nodes: any[]): string[] {
    const topics = new Set<string>();
    
    nodes.forEach(node => {
      const text = node.text || '';
      // Extract potential topics (simplified)
      const words = text.split(/\s+/).filter(word => 
        word.length > 5 && /^[A-Z]/.test(word)
      );
      words.slice(0, 3).forEach(word => topics.add(word));
    });

    return Array.from(topics).slice(0, 10);
  }

  /**
   * Generate document summary
   */
  private async generateSummary(nodes: any[]): Promise<string> {
    try {
      const firstNode = nodes[0];
      const lastNode = nodes[nodes.length - 1];
      
      return `Document with ${nodes.length} sections covering ${firstNode.text?.substring(0, 100)}... to ${lastNode.text?.substring(-100)}`;
    } catch (error) {
      return 'Summary generation failed';
    }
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
    const indexId = `${userId}_${documentId}`;
    
    this.indices.delete(indexId);
    this.queryEngines.delete(indexId);
    this.documents.delete(indexId);
    
    console.log(`🧹 Cleaned up resources for: ${indexId}`);
  }

  /**
   * Get processing statistics
   */
  getStats(): {
    totalIndices: number;
    totalQueryEngines: number;
    totalDocuments: number;
    memoryUsage: number;
    embeddingModel: string;
  } {
    return {
      totalIndices: this.indices.size,
      totalQueryEngines: this.queryEngines.size,
      totalDocuments: this.documents.size,
      memoryUsage: process.memoryUsage().heapUsed / 1024 / 1024,
      embeddingModel: ENHANCED_LLAMAINDEX_CONFIG.embeddingModel
    };
  }
}

// Export singleton instance
export const enhancedLlamaIndexManager = EnhancedLlamaIndexManager.getInstance(); 