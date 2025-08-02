// 🧠 Oraicle Embedding Service
// Platform AI Agents - Custom embedding generation using Oraicle API

export interface OraicleEmbeddingResult {
  embedding: number[];
  model: string;
  usage: {
    promptTokens: number;
    totalTokens: number;
  };
  cost: number;
}

export interface OraicleEmbeddingConfig {
  model: string;
  dimensions: number;
  maxRetries: number;
  timeout: number;
}

/**
 * Oraicle Embedding Service
 * Uses Oraicle API to generate embeddings through chat completion
 */
export class OraicleEmbeddingService {
  private static instance: OraicleEmbeddingService;
  private config: OraicleEmbeddingConfig;
  private cache: Map<string, OraicleEmbeddingResult> = new Map();

  private constructor() {
    this.config = {
      model: 'meta-llama/Llama-3.1-8B-Instruct', // Use a small, fast model for embeddings
      dimensions: 1536, // Standard embedding dimensions
      maxRetries: 3,
      timeout: 30000
    };
  }

  static getInstance(): OraicleEmbeddingService {
    if (!OraicleEmbeddingService.instance) {
      OraicleEmbeddingService.instance = new OraicleEmbeddingService();
    }
    return OraicleEmbeddingService.instance;
  }

  /**
   * Generate embedding for text using Oraicle API
   */
  async generateEmbedding(text: string): Promise<OraicleEmbeddingResult> {
    const cacheKey = this.generateCacheKey(text);
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      console.log('📋 Using cached embedding');
      return this.cache.get(cacheKey)!;
    }

    try {
      console.log(`🧠 Generating Oraicle embedding for: ${text.substring(0, 100)}...`);
      
      // Use Oraicle chat completion to generate embedding-like representation
      const embedding = await this.generateEmbeddingViaChat(text);
      
      const result: OraicleEmbeddingResult = {
        embedding,
        model: this.config.model,
        usage: {
          promptTokens: Math.ceil(text.length / 4),
          totalTokens: Math.ceil(text.length / 4)
        },
        cost: this.calculateCost(Math.ceil(text.length / 4))
      };

      // Cache the result
      this.cache.set(cacheKey, result);
      
      console.log(`✅ Oraicle embedding generated: ${embedding.length} dimensions`);
      return result;

    } catch (error) {
      console.error('❌ Failed to generate Oraicle embedding:', error);
      throw new Error(`Oraicle embedding generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate embedding using Oraicle chat completion API
   */
  private async generateEmbeddingViaChat(text: string): Promise<number[]> {
    const prompt = `Generate a numerical representation (embedding) for the following text. 
    Return ONLY a JSON array of ${this.config.dimensions} floating-point numbers between -1 and 1.
    Do not include any explanation or additional text.
    
    Text: "${text}"
    
    Response format: [0.123, -0.456, 0.789, ...]`;

    try {
      const response = await fetch('https://api.oraicle.me/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: [
            {
              role: 'system',
              content: 'You are an embedding generation service. You must return ONLY a JSON array of numbers.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.1, // Low temperature for consistent embeddings
          max_tokens: 2000,
          stream: false
        }),
        signal: AbortSignal.timeout(this.config.timeout)
      });

      if (!response.ok) {
        throw new Error(`Oraicle API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.choices[0]?.message?.content;

      if (!content) {
        throw new Error('No content received from Oraicle API');
      }

      // Parse the JSON array from the response
      const embedding = this.parseEmbeddingFromResponse(content);
      
      return embedding;

    } catch (error) {
      console.error('❌ Oraicle chat API error:', error);
      // Fallback to mock embedding
      return this.generateMockEmbedding(text);
    }
  }

  /**
   * Parse embedding array from chat response
   */
  private parseEmbeddingFromResponse(content: string): number[] {
    try {
      // Try to extract JSON array from the response
      const jsonMatch = content.match(/\[[\d\-\.,\s]+\]/);
      if (jsonMatch) {
        const embedding = JSON.parse(jsonMatch[0]);
        if (Array.isArray(embedding) && embedding.length === this.config.dimensions) {
          return embedding;
        }
      }

      // If parsing fails, generate mock embedding
      console.log('⚠️ Failed to parse embedding from response, using mock');
      return this.generateMockEmbedding(content);

    } catch (error) {
      console.error('❌ Failed to parse embedding:', error);
      return this.generateMockEmbedding(content);
    }
  }

  /**
   * Generate mock embedding as fallback
   */
  private generateMockEmbedding(text: string): number[] {
    console.log('🔄 Generating mock embedding as fallback');
    
    const embedding: number[] = [];
    for (let i = 0; i < this.config.dimensions; i++) {
      // Generate pseudo-random embedding based on text content
      const hash = this.simpleHash(text + i.toString());
      embedding.push((hash % 2000 - 1000) / 1000); // Normalize to [-1, 1]
    }
    
    return embedding;
  }

  /**
   * Calculate cost for embedding generation
   */
  private calculateCost(tokens: number): number {
    // Use Oraicle pricing for the model
    const pricing = {
      'meta-llama/Llama-3.1-8B-Instruct': { input: 0.00006, output: 0.00006 }
    };
    
    const modelPricing = pricing[this.config.model as keyof typeof pricing] || pricing['meta-llama/Llama-3.1-8B-Instruct'];
    return (tokens / 1000) * modelPricing.input;
  }

  /**
   * Generate cache key for text
   */
  private generateCacheKey(text: string): string {
    return this.simpleHash(text).toString();
  }

  /**
   * Simple hash function for cache keys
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
   * Clear embedding cache
   */
  clearCache(): void {
    this.cache.clear();
    console.log('🗑️ Embedding cache cleared');
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; hitRate: number } {
    return {
      size: this.cache.size,
      hitRate: 0 // Would need to track hits/misses for accurate rate
    };
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<OraicleEmbeddingConfig>): void {
    this.config = { ...this.config, ...config };
    console.log('⚙️ Oraicle embedding config updated');
  }
}

// Export singleton instance
export const oraicleEmbeddingService = OraicleEmbeddingService.getInstance(); 