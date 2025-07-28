import axios from 'axios';
import { OracleInterface, OracleResult, OracleOptions, ValidationResult } from '../OracleRegistry';
import { dynamicConfig } from '../config/dynamicConfig';

// ===== WEB ORACLE IMPLEMENTATION =====

export class WebOracle implements OracleInterface {
  id = 'web-oracle';
  name = 'Web Search Oracle';
  description = 'Real-time web search using Brave Search API with intelligent query optimization';
  version = '2.0.0';
  category = 'search' as const;
  
  // Dynamic capabilities - will be loaded from configuration
  capabilities = {
    domains: ['general', 'news', 'research', 'business', 'technology', 'health', 'education'],
    dataTypes: ['web_pages', 'news', 'images', 'videos'],
    reliability: 'high' as const,
    latency: 'low' as const,
    rateLimit: {
      requestsPerMinute: 60,
      requestsPerHour: 1000,
    },
    supportedFormats: ['json', 'xml'],
    requiresAuth: true,
    maxQueryLength: 2048,
    batchSupported: false,
  };

  // Dynamic pricing - will be loaded from configuration
  pricing = {
    baseCost: 0.003,
    costPerRequest: 0.003,
    currency: 'USD',
    tier: 'basic' as const,
  };

  // Initialize dynamic configuration
  private async initializeDynamicConfig(): Promise<void> {
    try {
      const oracleConfig = await dynamicConfig.getOracleConfig(this.id);
      if (oracleConfig) {
        this.capabilities = oracleConfig.capabilities as any;
        this.pricing = oracleConfig.pricing as any;
        this.name = oracleConfig.name;
        this.description = oracleConfig.description;
        this.version = oracleConfig.version;
      }
    } catch (error) {
      console.warn(`⚠️ Failed to load dynamic config for ${this.id}, using defaults:`, error);
    }
  }

  async perform(query: string, options?: OracleOptions): Promise<OracleResult> {
    const startTime = Date.now();
    const requestId = `web_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    try {
      // Initialize dynamic configuration
      await this.initializeDynamicConfig();

      // Validate query
      const validation = await this.validate(query);
      if (!validation.valid) {
        return {
          success: false,
          data: null,
          metadata: {
            oracleId: this.id,
            query,
            timestamp: new Date().toISOString(),
            processingTime: Date.now() - startTime,
            cost: 0,
          },
          error: {
            code: 'VALIDATION_ERROR',
            type: 'validation',
            message: validation.errors.join(', '),
            retryable: false,
          },
        };
      }

      // Check API key
      const apiKey = process.env.BRAVE_SEARCH_API_KEY;
      if (!apiKey) {
        return {
          success: false,
          data: null,
          metadata: {
            oracleId: this.id,
            query,
            timestamp: new Date().toISOString(),
            processingTime: Date.now() - startTime,
            cost: 0,
          },
          error: {
            code: 'API_KEY_MISSING',
            type: 'auth',
            message: 'Brave Search API key not configured',
            retryable: false,
          },
        };
      }

      // Optimize query based on options
      const optimizedQuery = this.optimizeQuery(query, options);
      
      // Prepare request parameters
      const params = {
        q: optimizedQuery,
        count: options?.maxResults || 10,
        safesearch: 'moderate',
        freshness: options?.filters?.freshness || undefined,
        country: options?.region || 'us',
        language: options?.language || 'en',
      };

      // Make API request
      const response = await axios.get('https://api.search.brave.com/res/v1/web/search', {
        params,
        headers: {
          'Accept': 'application/json',
          'Accept-Encoding': 'gzip',
          'X-Subscription-Token': apiKey,
          'User-Agent': `Oraicle-Web-Oracle/${this.version}`,
        },
        timeout: options?.timeout || 10000,
      });

      const processingTime = Date.now() - startTime;

      // Process and format results
      const processedData = this.processResults(response.data, query, options);

      return {
        success: true,
        data: processedData,
        metadata: {
          oracleId: this.id,
          query,
          timestamp: new Date().toISOString(),
          processingTime,
          cost: this.pricing.costPerRequest,
          tokensUsed: this.estimateTokens(query),
        },
      };

    } catch (error) {
      const processingTime = Date.now() - startTime;
      
      // Handle different types of errors
      let errorType: 'network' | 'provider' | 'auth' | 'internal' = 'internal';
      let errorCode = 'UNKNOWN_ERROR';
      let retryable = true;

      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNABORTED' || error.code === 'ENOTFOUND') {
          errorType = 'network';
          errorCode = 'NETWORK_ERROR';
        } else if (error.response?.status === 401) {
          errorType = 'auth';
          errorCode = 'AUTH_ERROR';
          retryable = false;
        } else if (error.response && error.response.status === 429) {
          errorType = 'provider';
          errorCode = 'RATE_LIMIT_ERROR';
          retryable = true;
        } else if (error.response && error.response.status >= 500) {
          errorType = 'provider';
          errorCode = 'PROVIDER_ERROR';
          retryable = true;
        }
      }

      return {
        success: false,
        data: null,
        metadata: {
          oracleId: this.id,
          query,
          timestamp: new Date().toISOString(),
          processingTime,
          cost: 0,
        },
        error: {
          code: errorCode,
          type: errorType,
          message: error instanceof Error ? error.message : 'Unknown error occurred',
          details: axios.isAxiosError(error) ? {
            status: error.response?.status,
            statusText: error.response?.statusText,
            url: error.config?.url,
          } : undefined,
          retryable,
        },
      };
    }
  }

  async validate(query: string): Promise<ValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check query length
    if (query.length > this.capabilities.maxQueryLength) {
      errors.push(`Query exceeds maximum length of ${this.capabilities.maxQueryLength} characters`);
    }

    // Check for empty query
    if (!query.trim()) {
      errors.push('Query cannot be empty');
    }

    // Check for potentially problematic queries
    if (query.toLowerCase().includes('password') || query.toLowerCase().includes('credit card')) {
      warnings.push('Query may contain sensitive information');
    }

    // Check for very short queries
    if (query.trim().length < 3) {
      warnings.push('Very short queries may return limited results');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      suggestions: warnings.length > 0 ? ['Consider expanding your search terms'] : undefined,
    };
  }

  private optimizeQuery(query: string, options?: OracleOptions): string {
    let optimized = query.trim();

    // Add domain-specific optimizations
    if (options?.filters?.domain) {
      const domain = options.filters.domain;
      if (domain === 'news') {
        optimized = `${optimized} news latest`;
      } else if (domain === 'academic') {
        optimized = `${optimized} research paper study`;
      } else if (domain === 'business') {
        optimized = `${optimized} business company`;
      }
    }

    // Add freshness if requested
    if (options?.filters?.freshness === 'day') {
      optimized = `${optimized} today`;
    } else if (options?.filters?.freshness === 'week') {
      optimized = `${optimized} this week`;
    }

    // Add language context if specified
    if (options?.language && options.language !== 'en') {
      optimized = `${optimized} ${options.language}`;
    }

    return optimized;
  }

  private processResults(rawData: any, originalQuery: string, options?: OracleOptions): any {
    const results = rawData.web?.results || [];
    const totalResults = rawData.web?.total || 0;

    return {
      query: originalQuery,
      totalResults,
      results: results.map((result: any, index: number) => ({
        index: index + 1,
        title: result.title || '',
        description: result.description || '',
        url: result.url || '',
        domain: this.extractDomain(result.url),
        age: result.age || '',
        language: result.language || 'en',
        type: result.type || 'web',
        score: result.score || 0,
      })),
      metadata: {
        source: 'Brave Search',
        timestamp: new Date().toISOString(),
        queryOptimized: this.optimizeQuery(originalQuery, options),
        filters: options?.filters || {},
      },
    };
  }

  private extractDomain(url: string): string {
    try {
      const domain = new URL(url).hostname;
      return domain.replace('www.', '');
    } catch {
      return '';
    }
  }

  private estimateTokens(query: string): number {
    // Rough estimation: 1 token ≈ 4 characters
    return Math.ceil(query.length / 4);
  }
}

// Export singleton instance
export const webOracle = new WebOracle(); 