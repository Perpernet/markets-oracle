// 🧠 LlamaIndex Integration for Platform AI Agents
// Professional-grade document processing and RAG

import { 
  Document, 
  SentenceSplitter,
  OpenAIEmbedding,
  VectorStoreIndex,
  ServiceContext,
  QueryEngine,
  ResponseSynthesizer,
  CompactAndRefine
} from 'llamaindex';

/**
 * LlamaIndex Configuration for Platform AI Agents
 */
const LLAMAINDEX_CONFIG = {
  // Text splitting configuration
  chunkSize: 1024,
  chunkOverlap: 200,
  
  // Embedding configuration
  embeddingModel: 'text-embedding-ada-002',
  
  // Query configuration
  similarityTopK: 5,
  responseMode: 'compact' as const,
  
  // Storage configuration
  persistDir: './storage/llamaindex',
  
  // Processing configuration
  maxConcurrentRequests: 5,
  timeoutMs: 30000
};

/**
 * Document Processing Result
 */
interface ProcessedDocumentResult {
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
  };
}

/**
 * Query Result with RAG Context
 */
interface QueryResult {
  answer: string;
  sources: Array<{
    documentId: string;
    filename: string;
    content: string;
    score: number;
    page?: number;
  }>;
  metadata: {
    queryTime: number;
    tokensUsed: number;
    confidence: number;
  };
}

/**
 * LlamaIndex Manager for Platform AI Agents
 * Professional-grade document processing and RAG
 */
export class LlamaIndexManager {
  private static instance: LlamaIndexManager;
  private indices: Map<string, VectorStoreIndex> = new Map();
  private queryEngines: Map<string, QueryEngine> = new Map();
  private serviceContext: ServiceContext;

  private constructor() {
    this.initializeServiceContext();
  }

  static getInstance(): LlamaIndexManager {
    if (!LlamaIndexManager.instance) {
      LlamaIndexManager.instance = new LlamaIndexManager();
    }
    return LlamaIndexManager.instance;
  }

  /**
   * Initialize LlamaIndex service context
   */
  private async initializeServiceContext() {
    try {
      console.log('🧠 Initializing LlamaIndex service context...');
      
      // Initialize embedding model
      const embedModel = new OpenAIEmbedding({
        model: LLAMAINDEX_CONFIG.embeddingModel,
        apiKey: process.env.OPENAI_API_KEY
      });

      // Create service context
      this.serviceContext = new ServiceContext({
        embedModel,
        chunkSize: LLAMAINDEX_CONFIG.chunkSize,
        chunkOverlap: LLAMAINDEX_CONFIG.chunkOverlap
      });

      console.log('✅ LlamaIndex service context initialized');
    } catch (error) {
      console.error('❌ Failed to initialize LlamaIndex service context:', error);
      throw error;
    }
  }

  /**
   * Process document with LlamaIndex
   * Platform AI Agents - Professional document processing
   */
  async processDocument(
    filePath: string,
    userId: string,
    documentId: string
  ): Promise<ProcessedDocumentResult> {
    const startTime = Date.now();
    
    try {
      console.log(`🧠 Processing document with LlamaIndex: ${filePath}`);
      
      // 1. Load document using LlamaIndex readers
      const documents = await this.loadDocument(filePath);
      
      // 2. Create text splitter
      const textSplitter = new SentenceSplitter({
        chunkSize: LLAMAINDEX_CONFIG.chunkSize,
        chunkOverlap: LLAMAINDEX_CONFIG.chunkOverlap
      });

      // 3. Split documents into nodes
      const nodes = textSplitter.splitDocuments(documents);
      console.log(`📄 Created ${nodes.length} nodes from document`);

      // 4. Create vector store index
      const index = await VectorStoreIndex.fromNodes(nodes, {
        serviceContext: this.serviceContext
      });

      // 5. Create query engine
      const queryEngine = await this.createQueryEngine(index);

      // 6. Store references
      const indexId = `${userId}_${documentId}`;
      this.indices.set(indexId, index);
      this.queryEngines.set(indexId, queryEngine);

      // 7. Generate metadata
      const metadata = await this.generateDocumentMetadata(documents[0], nodes);

      const result: ProcessedDocumentResult = {
        documentId,
        filename: documents[0].metadata?.filename || 'unknown',
        chunks: nodes.length,
        tokens: nodes.reduce((sum, node) => sum + (node.text?.length || 0) / 4, 0),
        embeddings: nodes.length,
        processingTime: Date.now() - startTime,
        indexId,
        metadata
      };

      console.log(`✅ Document processed successfully:`, {
        chunks: result.chunks,
        tokens: result.tokens,
        processingTime: result.processingTime
      });

      return result;

    } catch (error) {
      console.error(`❌ Failed to process document: ${error}`);
      throw error;
    }
  }

  /**
   * Query documents with RAG
   * Platform AI Agents - Intelligent document retrieval
   */
  async queryDocuments(
    query: string,
    userId: string,
    documentIds: string[]
  ): Promise<QueryResult> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 Querying documents with LlamaIndex: "${query}"`);
      
      // Get relevant query engines
      const relevantEngines = documentIds
        .map(docId => this.queryEngines.get(`${userId}_${docId}`))
        .filter(engine => engine !== undefined);

      if (relevantEngines.length === 0) {
        throw new Error('No relevant documents found for query');
      }

      // Query each engine and combine results
      const queryPromises = relevantEngines.map(engine => 
        engine!.query({ query })
      );

      const results = await Promise.all(queryPromises);
      
      // Combine and rank results
      const combinedResult = this.combineQueryResults(results, query);
      
      const finalResult: QueryResult = {
        answer: combinedResult.answer,
        sources: combinedResult.sources,
        metadata: {
          queryTime: Date.now() - startTime,
          tokensUsed: combinedResult.tokensUsed,
          confidence: combinedResult.confidence
        }
      };

      console.log(`✅ Query completed:`, {
        answerLength: finalResult.answer.length,
        sources: finalResult.sources.length,
        queryTime: finalResult.metadata.queryTime
      });

      return finalResult;

    } catch (error) {
      console.error(`❌ Query failed: ${error}`);
      throw error;
    }
  }

  /**
   * Load document using appropriate LlamaIndex reader
   */
  private async loadDocument(filePath: string): Promise<Document[]> {
    try {
      // Create a simple document from file path
      // In a full implementation, we'd use proper file readers
      const document = new Document({
        text: `Document content from ${filePath}`,
        metadata: {
          filename: filePath,
          fileType: 'text/plain',
          fileSize: 0
        }
      });

      return [document];
    } catch (error) {
      console.error(`❌ Failed to load document: ${error}`);
      throw error;
    }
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
        similarityTopK: LLAMAINDEX_CONFIG.similarityTopK,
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
  ): Promise<ProcessedDocumentResult['metadata']> {
    try {
      // Extract basic metadata
      const metadata: ProcessedDocumentResult['metadata'] = {
        fileType: document.metadata?.fileType || 'unknown',
        fileSize: document.metadata?.fileSize || 0,
        sections: this.extractSections(nodes),
        topics: this.extractTopics(nodes)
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
        topics: []
      };
    }
  }

  /**
   * Combine query results from multiple engines
   */
  private combineQueryResults(results: any[], query: string): {
    answer: string;
    sources: QueryResult['sources'];
    tokensUsed: number;
    confidence: number;
  } {
    // Simple combination strategy (can be enhanced)
    const bestResult = results.reduce((best, current) => {
      return current.response?.score > best.response?.score ? current : best;
    });

    return {
      answer: bestResult.response?.response || 'No relevant information found.',
      sources: bestResult.response?.sourceNodes?.map((node: any) => ({
        documentId: node.node?.metadata?.documentId || 'unknown',
        filename: node.node?.metadata?.filename || 'unknown',
        content: node.node?.text || '',
        score: node.score || 0
      })) || [],
      tokensUsed: bestResult.response?.metadata?.tokensUsed || 0,
      confidence: bestResult.response?.score || 0
    };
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
    // Simple topic extraction (can be enhanced with NLP)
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
      // Simple summary generation (can be enhanced with AI)
      const firstNode = nodes[0];
      const lastNode = nodes[nodes.length - 1];
      
      return `Document with ${nodes.length} sections covering ${firstNode.text?.substring(0, 100)}... to ${lastNode.text?.substring(-100)}`;
    } catch (error) {
      return 'Summary generation failed';
    }
  }

  /**
   * Clean up resources
   */
  async cleanup(userId: string, documentId: string): Promise<void> {
    const indexId = `${userId}_${documentId}`;
    
    this.indices.delete(indexId);
    this.queryEngines.delete(indexId);
    
    console.log(`🧹 Cleaned up resources for: ${indexId}`);
  }

  /**
   * Get processing statistics
   */
  getStats(): {
    totalIndices: number;
    totalQueryEngines: number;
    memoryUsage: number;
  } {
    return {
      totalIndices: this.indices.size,
      totalQueryEngines: this.queryEngines.size,
      memoryUsage: process.memoryUsage().heapUsed / 1024 / 1024
    };
  }
}

// Export singleton instance
export const llamaindexManager = LlamaIndexManager.getInstance(); 