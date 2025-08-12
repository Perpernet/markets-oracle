// 🧠 Oraicle Embedding Service
// Platform AI Agents - Vector embeddings for semantic search

import axios from 'axios';

/**
 * Oraicle Embedding Configuration
 */
const EMBEDDING_CONFIG = {
  // API settings
  baseUrl: 'https://api.oraicle.me/v1',
  endpoint: '/embeddings',
  
  // Model settings
  model: 'text-embedding-ada-002',
  dimensions: 1536,
  
  // Performance settings
  timeout: 10000, // 10 seconds
  maxRetries: 3,
  retryDelay: 1000,
  
  // Batch settings
  maxBatchSize: 10,
  batchDelay: 100
};

/**
 * Embedding Request
 */
interface EmbeddingRequest {
  input: string | string[];
  model: string;
}

/**
 * Embedding Response
 */
interface EmbeddingResponse {
  object: string;
  data: Array<{
    object: string;
    embedding: number[];
    index: number;
  }>;
  model: string;
  usage: {
    prompt_tokens: number;
    total_tokens: number;
  };
}

/**
 * Oraicle Embedding Service
 * Professional vector embeddings for semantic search
 */
export class OraicleEmbeddingService {
  private static instance: OraicleEmbeddingService;
  private apiKey: string;
  private requestQueue: Array<() => Promise<void>> = [];
  private isProcessing: boolean = false;

  private constructor() {
    this.apiKey = process.env.ORACLE_API_KEY || '';
    console.log('🧠 Oraicle Embedding Service initialized');
    this.startQueueProcessor();
  }

  static getInstance(): OraicleEmbeddingService {
    if (!OraicleEmbeddingService.instance) {
      OraicleEmbeddingService.instance = new OraicleEmbeddingService();
    }
    return OraicleEmbeddingService.instance;
  }

  /**
   * Generate embedding for a single text
   */
  async generateEmbedding(text: string): Promise<number[] | null> {
    if (!text || text.trim().length === 0) {
      return null;
    }

    try {
      console.log(`🧠 Generating embedding for text (${text.length} chars)`);
      
      const response = await this.makeEmbeddingRequest([text]);
      
      if (response && response.data && response.data.length > 0) {
        const embedding = response.data[0].embedding;
        console.log(`✅ Embedding generated: ${embedding.length} dimensions`);
        return embedding;
      }
      
      return null;
      
    } catch (error) {
      console.error('❌ Error generating embedding:', error);
      return null;
    }
  }

  /**
   * Generate embeddings for multiple texts (batch processing)
   */
  async generateEmbeddings(texts: string[]): Promise<(number[] | null)[]> {
    if (!texts || texts.length === 0) {
      return [];
    }

    try {
      console.log(`🧠 Generating embeddings for ${texts.length} texts`);
      
      const results: (number[] | null)[] = [];
      
      // Process in batches
      for (let i = 0; i < texts.length; i += EMBEDDING_CONFIG.maxBatchSize) {
        const batch = texts.slice(i, i + EMBEDDING_CONFIG.maxBatchSize);
        
        const response = await this.makeEmbeddingRequest(batch);
        
        if (response && response.data) {
          for (let j = 0; j < batch.length; j++) {
            const embeddingData = response.data.find(d => d.index === j);
            results.push(embeddingData ? embeddingData.embedding : null);
          }
        } else {
          // Fill with nulls if request failed
          results.push(...new Array(batch.length).fill(null));
        }
        
        // Add delay between batches
        if (i + EMBEDDING_CONFIG.maxBatchSize < texts.length) {
          await this.delay(EMBEDDING_CONFIG.batchDelay);
        }
      }
      
      console.log(`✅ Generated ${results.filter(r => r !== null).length}/${texts.length} embeddings`);
      return results;
      
    } catch (error) {
      console.error('❌ Error generating embeddings:', error);
      return new Array(texts.length).fill(null);
    }
  }

  /**
   * Make embedding request to Oraicle API
   */
  private async makeEmbeddingRequest(texts: string[]): Promise<EmbeddingResponse | null> {
    const request: EmbeddingRequest = {
      input: texts.length === 1 ? texts[0] : texts,
      model: EMBEDDING_CONFIG.model
    };

    for (let attempt = 1; attempt <= EMBEDDING_CONFIG.maxRetries; attempt++) {
      try {
        console.log(`🧠 Making embedding request (attempt ${attempt}/${EMBEDDING_CONFIG.maxRetries})`);
        
        const response = await axios.post<EmbeddingResponse>(
          `${EMBEDDING_CONFIG.baseUrl}${EMBEDDING_CONFIG.endpoint}`,
          request,
          {
            headers: {
              'Authorization': `Bearer ${this.apiKey}`,
              'Content-Type': 'application/json'
            },
            timeout: EMBEDDING_CONFIG.timeout
          }
        );

        if (response.status === 200 && response.data) {
          console.log(`✅ Embedding request successful: ${response.data.data.length} embeddings`);
          return response.data;
        }
        
        console.warn(`⚠️ Embedding request failed with status ${response.status}`);
        
      } catch (error: any) {
        console.error(`❌ Embedding request attempt ${attempt} failed:`, error.message);
        
        if (attempt < EMBEDDING_CONFIG.maxRetries) {
          console.log(`🔄 Retrying in ${EMBEDDING_CONFIG.retryDelay}ms...`);
          await this.delay(EMBEDDING_CONFIG.retryDelay);
        }
      }
    }

    console.error('❌ All embedding request attempts failed');
    return null;
  }

  /**
   * Queue embedding request for processing
   */
  async queueEmbeddingRequest(text: string): Promise<number[] | null> {
    return new Promise((resolve) => {
      this.requestQueue.push(async () => {
        const result = await this.generateEmbedding(text);
        resolve(result);
      });
    });
  }

  /**
   * Start queue processor for background processing
   */
  private startQueueProcessor(): void {
    setInterval(async () => {
      if (this.isProcessing || this.requestQueue.length === 0) {
        return;
      }

      this.isProcessing = true;
      
      try {
        const request = this.requestQueue.shift();
        if (request) {
          await request();
        }
      } catch (error) {
        console.error('❌ Error processing queued embedding request:', error);
      } finally {
        this.isProcessing = false;
      }
    }, 100); // Process every 100ms
  }

  /**
   * Utility function for delays
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get service statistics
   */
  getStats(): {
    queueSize: number;
    isProcessing: boolean;
    apiKeyConfigured: boolean;
  } {
    return {
      queueSize: this.requestQueue.length,
      isProcessing: this.isProcessing,
      apiKeyConfigured: !!this.apiKey
    };
  }

  /**
   * Test the embedding service
   */
  async testService(): Promise<{
    success: boolean;
    embeddingLength: number;
    responseTime: number;
    error?: string;
  }> {
    const startTime = Date.now();
    
    try {
      const testText = 'This is a test embedding request for Oraicle API.';
      const embedding = await this.generateEmbedding(testText);
      
      const responseTime = Date.now() - startTime;
      
      if (embedding && embedding.length > 0) {
        return {
          success: true,
          embeddingLength: embedding.length,
          responseTime
        };
      } else {
        return {
          success: false,
          embeddingLength: 0,
          responseTime,
          error: 'No embedding generated'
        };
      }
      
    } catch (error: any) {
      return {
        success: false,
        embeddingLength: 0,
        responseTime: Date.now() - startTime,
        error: error.message
      };
    }
  }
}

// Export singleton instance
export const oraicleEmbeddingService = OraicleEmbeddingService.getInstance(); 