import { z } from 'zod';

// ===== INDUSTRY-STANDARD ORACLE REGISTRY =====

// Unified Oracle Interface - All oracles implement this
export interface OracleInterface {
  id: string;
  name: string;
  description: string;
  version: string;
  category: OracleCategory;
  capabilities: OracleCapabilities;
  pricing: OraclePricing;
  perform: (query: string, options?: OracleOptions) => Promise<OracleResult>;
  validate?: (query: string) => Promise<ValidationResult>;
}

// Oracle Categories
export type OracleCategory = 
  | 'data' 
  | 'search' 
  | 'analysis' 
  | 'communication' 
  | 'automation';

// Oracle Capabilities
export interface OracleCapabilities {
  domains: string[];
  dataTypes: string[];
  reliability: 'high' | 'medium' | 'low';
  latency: 'low' | 'medium' | 'high';
  rateLimit: {
    requestsPerMinute: number;
    requestsPerHour: number;
  };
  supportedFormats: string[];
  requiresAuth: boolean;
  maxQueryLength: number;
  batchSupported: boolean;
}

// Oracle Pricing
export interface OraclePricing {
  baseCost: number;
  costPerToken?: number;
  costPerRequest?: number;
  costPerMinute?: number;
  currency: string;
  tier: 'free' | 'basic' | 'premium' | 'enterprise';
}

// Oracle Options
export interface OracleOptions {
  timeout?: number;
  maxResults?: number;
  format?: 'json' | 'xml' | 'text' | 'raw';
  language?: string;
  region?: string;
  filters?: Record<string, any>;
  batchSize?: number;
  priority?: 'low' | 'normal' | 'high';
  cache?: boolean;
  cacheTTL?: number;
}

// Oracle Result
export interface OracleResult {
  success: boolean;
  data: any;
  metadata: {
    oracleId: string;
    query: string;
    timestamp: string;
    processingTime: number;
    cost: number;
    tokensUsed?: number;
    cacheHit?: boolean;
  };
  error?: {
    code: string;
    type: 'validation' | 'rate_limit' | 'auth' | 'network' | 'provider' | 'internal';
    message: string;
    details?: any;
    retryable: boolean;
  };
}

// Validation Result
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  suggestions?: string[];
}

// ===== VALIDATION SCHEMAS =====

// Base Oracle Request Schema
export const OracleRequestSchema = z.object({
  oracle: z.string(),
  query: z.string().min(1).max(10000),
  options: z.object({
    timeout: z.number().min(1000).max(300000).optional(),
    maxResults: z.number().min(1).max(1000).optional(),
    format: z.enum(['json', 'xml', 'text', 'raw']).optional(),
    language: z.string().optional(),
    region: z.string().optional(),
    filters: z.record(z.any()).optional(),
    batchSize: z.number().min(1).max(100).optional(),
    priority: z.enum(['low', 'normal', 'high']).optional(),
    cache: z.boolean().optional(),
    cacheTTL: z.number().min(60).max(86400).optional(),
  }).optional(),
  userTier: z.enum(['basic', 'advanced', 'enterprise']).optional(),
  requestId: z.string().optional(),
});

// Oracle Response Schema
export const OracleResponseSchema = z.object({
  success: z.boolean(),
  oracle: z.string(),
  query: z.string(),
  data: z.any(),
  cost: z.number(),
  timestamp: z.string(),
  format: z.enum(['raw_json', 'processed_json', 'xml', 'text']),
  processing_time: z.number(),
  error: z.string().optional(),
  errorType: z.string().optional(),
  metadata: z.object({
    requestId: z.string().optional(),
    oracleVersion: z.string().optional(),
    cacheHit: z.boolean().optional(),
    tokensUsed: z.number().optional(),
  }).optional(),
});

// ===== ORACLE REGISTRY =====

class OracleRegistry {
  private oracles: Map<string, OracleInterface> = new Map();
  private middleware: OracleMiddleware[] = [];

  // Register an oracle
  register(oracle: OracleInterface): void {
    if (this.oracles.has(oracle.id)) {
      throw new Error(`Oracle with ID '${oracle.id}' is already registered`);
    }
    this.oracles.set(oracle.id, oracle);
    console.log(`🔧 Oracle registered: ${oracle.name} (${oracle.id})`);
  }

  // Get oracle by ID
  get(oracleId: string): OracleInterface | undefined {
    return this.oracles.get(oracleId);
  }

  // Get all oracles
  getAll(): OracleInterface[] {
    return Array.from(this.oracles.values());
  }

  // Get oracles by category
  getByCategory(category: OracleCategory): OracleInterface[] {
    return this.getAll().filter(oracle => oracle.category === category);
  }

  // Get oracles by capability
  getByCapability(capability: string): OracleInterface[] {
    return this.getAll().filter(oracle => 
      oracle.capabilities.domains.includes(capability) ||
      oracle.capabilities.dataTypes.includes(capability)
    );
  }

  // Execute oracle with middleware
  async execute(oracleId: string, query: string, options?: OracleOptions): Promise<OracleResult> {
    const oracle = this.get(oracleId);
    if (!oracle) {
      return {
        success: false,
        data: null,
        metadata: {
          oracleId,
          query,
          timestamp: new Date().toISOString(),
          processingTime: 0,
          cost: 0,
        },
        error: {
          code: 'ORACLE_NOT_FOUND',
          type: 'internal',
          message: `Oracle '${oracleId}' not found`,
          retryable: false,
        },
      };
    }

    const requestId = this.generateRequestId();
    const startTime = Date.now();

    try {
      // Pre-execution middleware
      for (const middleware of this.middleware) {
        if (middleware.type === 'pre') {
          await middleware.execute({ oracleId, query, options, requestId });
        }
      }

      // Execute oracle
      const result = await oracle.perform(query, options);

      // Post-execution middleware
      for (const middleware of this.middleware) {
        if (middleware.type === 'post') {
          await middleware.execute({ oracleId, query, options, requestId, result });
        }
      }

      const processingTime = Date.now() - startTime;

      return {
        success: result.success,
        data: result.data,
        metadata: {
          ...result.metadata, // Preserve any additional metadata from oracle
          oracleId,
          query,
          timestamp: new Date().toISOString(),
          processingTime,
          cost: result.metadata?.cost ?? 0,
          tokensUsed: result.metadata?.tokensUsed,
          cacheHit: result.metadata?.cacheHit,
        },
      };
    } catch (error) {
      const processingTime = Date.now() - startTime;
      
      return {
        success: false,
        data: null,
        metadata: {
          oracleId,
          query,
          timestamp: new Date().toISOString(),
          processingTime,
          cost: 0,
        },
        error: {
          code: 'EXECUTION_ERROR',
          type: 'internal',
          message: error instanceof Error ? error.message : 'Unknown error',
          retryable: true,
        },
      };
    }
  }

  // Add middleware
  addMiddleware(middleware: OracleMiddleware): void {
    this.middleware.push(middleware);
  }

  // Generate request ID
  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Get registry statistics
  getStats(): RegistryStats {
    const oracles = this.getAll();
    const categories: OracleCategory[] = ['data', 'search', 'analysis', 'communication', 'automation'];
    
    return {
      totalOracles: oracles.length,
      categories: Object.fromEntries(
        categories.map(cat => [
          cat,
          oracles.filter(o => o.category === cat).length
        ])
      ),
      averageReliability: oracles.reduce((acc, o) => {
        const reliabilityScore = { high: 3, medium: 2, low: 1 }[o.capabilities.reliability];
        return acc + reliabilityScore;
      }, 0) / oracles.length,
      totalCostPerMinute: oracles.reduce((acc, o) => acc + o.pricing.baseCost, 0),
    };
  }
}

// ===== MIDDLEWARE SYSTEM =====

export interface OracleMiddleware {
  type: 'pre' | 'post';
  name: string;
  execute: (context: MiddlewareContext) => Promise<void>;
}

export interface MiddlewareContext {
  oracleId: string;
  query: string;
  options?: OracleOptions;
  requestId: string;
  result?: OracleResult;
}

// Built-in middleware
export const LoggingMiddleware: OracleMiddleware = {
  type: 'pre',
  name: 'logging',
  execute: async (context) => {
    console.log(`🔮 [${context.requestId}] Executing oracle: ${context.oracleId}`);
    console.log(`🔮 [${context.requestId}] Query: ${context.query.substring(0, 100)}...`);
  },
};

export const RateLimitMiddleware: OracleMiddleware = {
  type: 'pre',
  name: 'rate_limit',
  execute: async (context) => {
    // Implement rate limiting logic here
    console.log(`🔮 [${context.requestId}] Rate limit check for: ${context.oracleId}`);
  },
};

export const CacheMiddleware: OracleMiddleware = {
  type: 'pre',
  name: 'cache',
  execute: async (context) => {
    // Implement caching logic here
    console.log(`🔮 [${context.requestId}] Cache check for: ${context.oracleId}`);
  },
};

// ===== REGISTRY STATISTICS =====

export interface RegistryStats {
  totalOracles: number;
  categories: Record<string, number>;
  averageReliability: number;
  totalCostPerMinute: number;
}

// ===== GLOBAL REGISTRY INSTANCE =====

export const oracleRegistry = new OracleRegistry();

// Add built-in middleware
oracleRegistry.addMiddleware(LoggingMiddleware);
oracleRegistry.addMiddleware(RateLimitMiddleware);
oracleRegistry.addMiddleware(CacheMiddleware);

// ===== UTILITY FUNCTIONS =====

export function validateOracleRequest(request: any): ValidationResult {
  try {
    OracleRequestSchema.parse(request);
    return { valid: true, errors: [], warnings: [] };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        valid: false,
        errors: error.errors.map(e => `${e.path.join('.')}: ${e.message}`),
        warnings: [],
      };
    }
    return {
      valid: false,
      errors: ['Invalid request format'],
      warnings: [],
    };
  }
}

export function validateOracleResponse(response: any): ValidationResult {
  try {
    OracleResponseSchema.parse(response);
    return { valid: true, errors: [], warnings: [] };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        valid: false,
        errors: error.errors.map(e => `${e.path.join('.')}: ${e.message}`),
        warnings: [],
      };
    }
    return {
      valid: false,
      errors: ['Invalid response format'],
      warnings: [],
    };
  }
}

// ===== EXPORT =====

export default oracleRegistry; 