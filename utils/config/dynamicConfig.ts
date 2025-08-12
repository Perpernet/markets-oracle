import { z } from 'zod';

// ===== INDUSTRY-STANDARD DYNAMIC CONFIGURATION SYSTEM =====

// Configuration schemas for validation
const ModelConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  provider: z.string(),
  category: z.enum(['chat', 'vision', 'code', 'multimodal']),
  maxTokens: z.number().optional(),
  costPer1kTokens: z.number().optional(),
  isActive: z.boolean().default(true),
  capabilities: z.array(z.string()).optional(),
  rateLimit: z.object({
    requestsPerMinute: z.number().optional(),
    requestsPerHour: z.number().optional(),
  }).optional(),
});

const OracleConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  version: z.string(),
  category: z.enum(['data', 'search', 'analysis', 'communication', 'automation']),
  isActive: z.boolean().default(true),
  capabilities: z.object({
    domains: z.array(z.string()),
    dataTypes: z.array(z.string()),
    reliability: z.enum(['high', 'medium', 'low']),
    latency: z.enum(['low', 'medium', 'high']),
    rateLimit: z.object({
      requestsPerMinute: z.number(),
      requestsPerHour: z.number(),
    }),
    supportedFormats: z.array(z.string()),
    requiresAuth: z.boolean(),
    maxQueryLength: z.number(),
    batchSupported: z.boolean(),
  }),
  pricing: z.object({
    baseCost: z.number(),
    costPerRequest: z.number(),
    costPerToken: z.number().optional(),
    currency: z.string(),
    tier: z.enum(['free', 'basic', 'premium', 'enterprise']),
  }),
  config: z.record(z.any()).optional(),
});

const SystemConfigSchema = z.object({
  api: z.object({
    baseUrl: z.string(),
    timeout: z.number(),
    maxRetries: z.number(),
  }),
  cache: z.object({
    enabled: z.boolean(),
    ttl: z.number(),
    maxSize: z.number(),
  }),
  rateLimiting: z.object({
    enabled: z.boolean(),
    windowMs: z.number(),
    maxRequests: z.number(),
  }),
  monitoring: z.object({
    enabled: z.boolean(),
    logLevel: z.enum(['debug', 'info', 'warn', 'error']),
  }),
  storage: z
    .object({
      knowledgeBaseMaxBytes: z.number(),
    })
    .optional(),
});

// Configuration interfaces
export interface ModelConfig {
  id: string;
  name: string;
  provider: string;
  category: 'chat' | 'vision' | 'code' | 'multimodal';
  maxTokens?: number;
  costPer1kTokens?: number;
  isActive: boolean;
  capabilities?: string[];
  rateLimit?: {
    requestsPerMinute?: number;
    requestsPerHour?: number;
  };
}

export interface OracleConfig {
  id: string;
  name: string;
  description: string;
  version: string;
  category: 'data' | 'search' | 'analysis' | 'communication' | 'automation';
  isActive: boolean;
  capabilities: {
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
  };
  pricing: {
    baseCost: number;
    costPerRequest: number;
    costPerToken?: number;
    currency: string;
    tier: 'free' | 'basic' | 'premium' | 'enterprise';
  };
  config?: Record<string, any>;
}

export interface SystemConfig {
  api: {
    baseUrl: string;
    timeout: number;
    maxRetries: number;
  };
  cache: {
    enabled: boolean;
    ttl: number;
    maxSize: number;
  };
  rateLimiting: {
    enabled: boolean;
    windowMs: number;
    maxRequests: number;
  };
  monitoring: {
    enabled: boolean;
    logLevel: 'debug' | 'info' | 'warn' | 'error';
  };
  storage?: {
    knowledgeBaseMaxBytes: number;
  };
}

// ===== DYNAMIC CONFIGURATION MANAGER =====

class DynamicConfigManager {
  private models: ModelConfig[] = [];
  private oracles: OracleConfig[] = [];
  private systemConfig: SystemConfig | null = null;
  private lastUpdate: number = 0;
  private updateInterval: number = 5 * 60 * 1000; // 5 minutes
  private configUrl: string;

  constructor() {
    this.configUrl = process.env.CONFIG_API_URL || process.env.NEXT_PUBLIC_CONFIG_API_URL || '';
  }

  // Load configuration from multiple sources
  async loadConfiguration(): Promise<void> {
    try {
      console.log('🔧 Loading dynamic configuration...');

      // Priority 1: API endpoint (production)
      if (this.configUrl) {
        await this.loadFromAPI();
        console.log('🟢 After loadFromAPI:', this.models.map(m => m.id));
      } else {
        // Priority 2: Live IO.NET models (development/production)
        try {
          await this.loadFromIONet();
          console.log('🟢 After loadFromIONet:', this.models.map(m => m.id));
        } catch (err) {
          console.warn('⚠️ IO.NET model loading failed, will try environment/defaults. Error:', err);
        }
      }

      // HARD GUARD: If models are loaded from IO.NET, do NOT overwrite with defaults
      if (this.models.length === 0) {
        await this.loadFromEnvironment();
        console.log('🟢 After loadFromEnvironment:', this.models.map(m => m.id));
      }
      if (this.models.length === 0) {
        await this.loadDefaults();
        console.log('🟢 After loadDefaults:', this.models.map(m => m.id));
      }

      this.lastUpdate = Date.now();
      console.log(`✅ Configuration loaded: ${this.models.length} models, ${this.oracles.length} oracles`);
      console.log('🟢 FINAL MODEL IDS:', this.models.map(m => m.id));
    } catch (error) {
      console.error('❌ Failed to load configuration:', error);
      // Only load defaults if we have no models at all
      if (this.models.length === 0) {
        await this.loadDefaults();
      }
    }
  }

  // Load from API endpoint (production)
  private async loadFromAPI(): Promise<void> {
    try {
      const response = await fetch(`${this.configUrl}/api/config`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${process.env.CONFIG_API_KEY || ''}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        throw new Error(`Config API returned ${response.status}`);
      }

      const config = await response.json();
      
      // Validate and parse configuration
      if (config.models) {
        this.models = config.models.map((model: any) => {
          const parsed = ModelConfigSchema.parse(model);
          return parsed;
        });
      }

      if (config.oracles) {
        this.oracles = config.oracles.map((oracle: any) => {
          const parsed = OracleConfigSchema.parse(oracle);
          return parsed;
        });
      }

      if (config.system) {
        this.systemConfig = SystemConfigSchema.parse(config.system);
      }

      console.log('✅ Configuration loaded from API');
    } catch (error) {
      console.warn('⚠️ Failed to load from API, falling back to environment:', error);
      throw error;
    }
  }

  // Load from IO.NET API (live models)
  private async loadFromIONet(): Promise<void> {
    try {
      console.log('🔧 Loading models from IO.NET API...');
      
      const apiToken = process.env.IO_NET_API_TOKEN;
      if (!apiToken) {
        throw new Error('IO_NET_API_TOKEN is not set');
      }
      
      const response = await fetch('https://api.intelligence.io.solutions/api/v1/models', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiToken}`,
          'Content-Type': 'application/json'
        },
        signal: AbortSignal.timeout(15000)
      });

      if (!response.ok) {
        throw new Error(`IO.NET API returned ${response.status}`);
      }

      const data = await response.json();
      console.log(`📊 IO.NET returned ${data.data?.length || 0} models`);

      // Process and validate models from IO.NET
      const ioNetModels = (data.data || []).map((model: any) => {
        console.log(`📝 Processing model: ${model.id}`);
        return {
          id: model.id,
          name: model.id.split('/').pop()?.replace(/-/g, ' ') || model.id,
          provider: model.id.split('/')[0] || 'Unknown',
          category: 'chat' as const,
          isActive: true,
          maxTokens: model.max_model_len || 128000,
          costPer1kTokens: 0.001, // Default pricing
        };
      });

      // Filter out non-chat models and validate
      const chatModels = ioNetModels
        .filter((model: any) => 
          !model.id.toLowerCase().includes('embedding') &&
          !model.id.toLowerCase().includes('whisper') &&
          !model.id.toLowerCase().includes('tts') &&
          !model.id.toLowerCase().includes('vision')
        )
        .map((model: any) => ModelConfigSchema.parse(model));

      // CRITICAL FIX: Set models directly without any fallback
      this.models = chatModels;
      console.log(`✅ Loaded ${this.models.length} models from IO.NET API`);
      console.log(`🟢 IO.NET Model IDs:`, this.models.map(m => m.id));

      // Load oracles from environment if not already loaded (but don't touch models)
      if (this.oracles.length === 0) {
        await this.loadFromEnvironment();
        if (this.oracles.length === 0) {
          await this.loadDefaults();
        }
      }

    } catch (error) {
      console.warn('⚠️ Failed to load from IO.NET API, falling back to environment:', error);
      throw error;
    }
  }

  // Load from environment variables (development/staging)
  private async loadFromEnvironment(): Promise<void> {
    console.log('🔧 Loading configuration from environment variables...');

    // Load models from environment ONLY if we don't have models from IO.NET
    const modelsEnv = process.env.AVAILABLE_MODELS;
    if (modelsEnv && this.models.length === 0) {
      try {
        const modelsData = JSON.parse(modelsEnv);
        this.models = modelsData.map((model: any) => ModelConfigSchema.parse(model));
        console.log('🟢 After loadFromEnvironment (models):', this.models.map(m => m.id));
      } catch (error) {
        console.warn('⚠️ Invalid AVAILABLE_MODELS environment variable:', error);
      }
    }

    // Load oracles from environment
    const oraclesEnv = process.env.AVAILABLE_ORACLES;
    if (oraclesEnv) {
      try {
        const oraclesData = JSON.parse(oraclesEnv);
        this.oracles = oraclesData.map((oracle: any) => OracleConfigSchema.parse(oracle));
      } catch (error) {
        console.warn('⚠️ Invalid AVAILABLE_ORACLES environment variable:', error);
      }
    }

    // Load system config from environment
    const systemEnv = process.env.SYSTEM_CONFIG;
    if (systemEnv) {
      try {
        const systemData = JSON.parse(systemEnv);
        this.systemConfig = SystemConfigSchema.parse(systemData);
      } catch (error) {
        console.warn('⚠️ Invalid SYSTEM_CONFIG environment variable:', error);
      }
    }

    console.log('✅ Configuration loaded from environment');
  }

  // Load default configuration (fallback)
  private async loadDefaults(): Promise<void> {
    console.log('🔧 Loading default configuration...');

    // Default models (minimal set) - ONLY if we don't have models from IO.NET
    if (this.models.length === 0) {
      this.models = [
        {
          id: 'deepseek-ai/DeepSeek-R1',
          name: 'DeepSeek R1',
          provider: 'deepseek-ai',
          category: 'chat',
          isActive: true,
          maxTokens: 4000,
          costPer1kTokens: 0.001,
        },
        {
          id: 'mistralai/Mistral-Large-Instruct-2411',
          name: 'Mistral Large',
          provider: 'mistralai',
          category: 'chat',
          isActive: true,
          maxTokens: 4000,
          costPer1kTokens: 0.002,
        },
      ];
      console.log('🟢 After loadDefaults (models):', this.models.map(m => m.id));
    }

    // Default oracles
    this.oracles = [
      {
        id: 'web-oracle',
        name: 'Web Search Oracle',
        description: 'Real-time web search using Brave Search API',
        version: '2.0.0',
        category: 'search',
        isActive: true,
        capabilities: {
          domains: [],
          dataTypes: [],
          reliability: 'high',
          latency: 'low',
          rateLimit: {
            requestsPerMinute: 60,
            requestsPerHour: 1000,
          },
          supportedFormats: ['json', 'xml'],
          requiresAuth: true,
          maxQueryLength: 2048,
          batchSupported: false,
        },
        pricing: {
          baseCost: 0.003,
          costPerRequest: 0.003,
          currency: 'USD',
          tier: 'basic',
        },
      },
      {
        id: 'stock-oracle',
        name: 'Stock Data Oracle',
        description: 'Real-time financial data from Yahoo Finance',
        version: '2.0.0',
        category: 'data',
        isActive: true,
        capabilities: {
          domains: [],
          dataTypes: [],
          reliability: 'high',
          latency: 'low',
          rateLimit: {
            requestsPerMinute: 30,
            requestsPerHour: 500,
          },
          supportedFormats: ['json'],
          requiresAuth: false,
          maxQueryLength: 1000,
          batchSupported: true,
        },
        pricing: {
          baseCost: 0.003,
          costPerRequest: 0.003,
          currency: 'USD',
          tier: 'basic',
        },
      },
      {
        id: 'weather-oracle',
        name: 'Weather Data Oracle',
        description: 'Real-time weather data and forecasts',
        version: '2.0.0',
        category: 'data',
        isActive: true,
        capabilities: {
          domains: [],
          dataTypes: [],
          reliability: 'high',
          latency: 'low',
          rateLimit: {
            requestsPerMinute: 50,
            requestsPerHour: 1000,
          },
          supportedFormats: ['json'],
          requiresAuth: true,
          maxQueryLength: 500,
          batchSupported: false,
        },
        pricing: {
          baseCost: 0.005,
          costPerRequest: 0.005,
          currency: 'USD',
          tier: 'basic',
        },
      },
    ];

    // Default system config
    this.systemConfig = {
      api: {
        baseUrl: process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000',
        timeout: 30000,
        maxRetries: 3,
      },
      cache: {
        enabled: true,
        ttl: 300000, // 5 minutes
        maxSize: 1000,
      },
      rateLimiting: {
        enabled: true,
        windowMs: 60000, // 1 minute
        maxRequests: 100,
      },
      monitoring: {
        enabled: true,
        logLevel: 'info',
      },
      storage: {
        knowledgeBaseMaxBytes: (() => {
          const envVal = process.env.NEXT_PUBLIC_KB_MAX_BYTES || process.env.KB_MAX_BYTES;
          const parsed = envVal ? Number(envVal) : NaN;
          const fallback = 50 * 1024 * 1024; // 50 MB fallback
          return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
        })(),
      },
    };

    console.log('✅ Default configuration loaded');
  }

  // Get configuration with automatic refresh
  async getConfiguration(): Promise<{
    models: ModelConfig[];
    oracles: OracleConfig[];
    system: SystemConfig;
  }> {
    // Check if configuration needs refresh
    if (Date.now() - this.lastUpdate > this.updateInterval) {
      await this.loadConfiguration();
    }

    return {
      models: this.models.filter(m => m.isActive),
      oracles: this.oracles.filter(o => o.isActive),
      system: this.systemConfig!,
    };
  }

  // Get specific model configuration
  async getModelConfig(modelId: string): Promise<ModelConfig | null> {
    const config = await this.getConfiguration();
    return config.models.find(m => m.id === modelId) || null;
  }

  // Get specific oracle configuration
  async getOracleConfig(oracleId: string): Promise<OracleConfig | null> {
    const config = await this.getConfiguration();
    return config.oracles.find(o => o.id === oracleId) || null;
  }

  // Validate model
  async validateModel(modelId: string): Promise<boolean> {
    const model = await this.getModelConfig(modelId);
    return model !== null && model.isActive;
  }

  // Validate oracle
  async validateOracle(oracleId: string): Promise<boolean> {
    const oracle = await this.getOracleConfig(oracleId);
    return oracle !== null && oracle.isActive;
  }

  // Get pricing for model
  async getModelPricing(modelId: string): Promise<{ costPer1kTokens: number; currency: string } | null> {
    const model = await this.getModelConfig(modelId);
    if (!model) return null;

    return {
      costPer1kTokens: model.costPer1kTokens || 0.001,
      currency: 'USD',
    };
  }

  // Get pricing for oracle
  async getOraclePricing(oracleId: string): Promise<{ costPerRequest: number; currency: string } | null> {
    const oracle = await this.getOracleConfig(oracleId);
    if (!oracle) return null;

    return {
      costPerRequest: oracle.pricing.costPerRequest,
      currency: oracle.pricing.currency,
    };
  }

  // Force refresh configuration
  async refreshConfiguration(): Promise<void> {
    this.lastUpdate = 0;
    await this.loadConfiguration();
  }

  // Get configuration statistics
  getStats(): {
    totalModels: number;
    activeModels: number;
    totalOracles: number;
    activeOracles: number;
    lastUpdate: Date;
    configSource: string;
  } {
    return {
      totalModels: this.models.length,
      activeModels: this.models.filter(m => m.isActive).length,
      totalOracles: this.oracles.length,
      activeOracles: this.oracles.filter(o => o.isActive).length,
      lastUpdate: new Date(this.lastUpdate),
      configSource: this.configUrl ? 'API' : 'IO.NET API',
    };
  }
}

// Export singleton instance
export const dynamicConfig = new DynamicConfigManager();

// Initialize configuration on module load (non-blocking)
if (typeof window !== 'undefined') {
  // Only initialize on client side to avoid blocking server startup
  dynamicConfig.loadConfiguration().catch(console.error);
}

// Export schemas
export { ModelConfigSchema, OracleConfigSchema, SystemConfigSchema }; 