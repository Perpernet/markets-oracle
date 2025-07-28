# Dynamic Configuration System Guide

## 🎯 Overview

The Oraicle.me platform now uses a **dynamic configuration system** that eliminates hardcoded data and allows for runtime configuration updates. This is the **industry standard** for production systems that need to adapt to changing models, oracles, and pricing.

## 🏗️ Architecture

### Configuration Sources (Priority Order)

1. **API Endpoint** (Production) - `CONFIG_API_URL`
2. **Environment Variables** (Development/Staging)
3. **Default Configuration** (Fallback)

### Key Benefits

- ✅ **No Hardcoded Models** - Models loaded dynamically
- ✅ **No Hardcoded Pricing** - Pricing updated without code changes
- ✅ **No Hardcoded Oracles** - Oracle capabilities configurable
- ✅ **Runtime Updates** - Configuration changes take effect immediately
- ✅ **Environment Flexibility** - Different configs for dev/staging/prod
- ✅ **Validation** - All configuration validated with Zod schemas

## 🔧 Setup

### Environment Variables

```bash
# Configuration API (Production)
CONFIG_API_URL=https://your-config-api.com
CONFIG_API_KEY=your-api-key

# Configuration Management
CONFIG_MANAGEMENT_API_KEY=your-management-key

# Environment-based Configuration (Development/Staging)
AVAILABLE_MODELS='[{"id":"deepseek-ai/DeepSeek-R1","name":"DeepSeek R1","provider":"deepseek-ai","category":"chat","isActive":true,"maxTokens":4000,"costPer1kTokens":0.001}]'

AVAILABLE_ORACLES='[{"id":"web-oracle","name":"Web Search Oracle","description":"Real-time web search","version":"2.0.0","category":"search","isActive":true,"capabilities":{"domains":["general","news"],"dataTypes":["web_pages"],"reliability":"high","latency":"low","rateLimit":{"requestsPerMinute":60,"requestsPerHour":1000},"supportedFormats":["json"],"requiresAuth":true,"maxQueryLength":2048,"batchSupported":false},"pricing":{"baseCost":0.003,"costPerRequest":0.003,"currency":"USD","tier":"basic"}}]'

SYSTEM_CONFIG='{"api":{"baseUrl":"http://localhost:3000","timeout":30000,"maxRetries":3},"cache":{"enabled":true,"ttl":300000,"maxSize":1000},"rateLimiting":{"enabled":true,"windowMs":60000,"maxRequests":100},"monitoring":{"enabled":true,"logLevel":"info"}}'
```

## 📊 Configuration Schemas

### Model Configuration

```typescript
interface ModelConfig {
  id: string;                    // Model identifier
  name: string;                  // Display name
  provider: string;              // Provider (e.g., "deepseek-ai")
  category: 'chat' | 'vision' | 'code' | 'multimodal';
  maxTokens?: number;            // Max tokens for this model
  costPer1kTokens?: number;      // Cost per 1k tokens
  isActive: boolean;             // Whether model is available
  capabilities?: string[];       // Model capabilities
  rateLimit?: {
    requestsPerMinute?: number;
    requestsPerHour?: number;
  };
}
```

### Oracle Configuration

```typescript
interface OracleConfig {
  id: string;                    // Oracle identifier
  name: string;                  // Display name
  description: string;           // Description
  version: string;               // Version
  category: 'data' | 'search' | 'analysis' | 'communication' | 'automation';
  isActive: boolean;             // Whether oracle is available
  capabilities: {
    domains: string[];           // Supported domains
    dataTypes: string[];         // Supported data types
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
  config?: Record<string, any>;  // Oracle-specific configuration
}
```

### System Configuration

```typescript
interface SystemConfig {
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
}
```

## 🚀 Usage

### Basic Usage

```typescript
import { dynamicConfig } from './utils/config/dynamicConfig';

// Get all configuration
const config = await dynamicConfig.getConfiguration();
console.log('Available models:', config.models.length);
console.log('Available oracles:', config.oracles.length);

// Validate a model
const isValid = await dynamicConfig.validateModel('deepseek-ai/DeepSeek-R1');
console.log('Model valid:', isValid);

// Get model pricing
const pricing = await dynamicConfig.getModelPricing('deepseek-ai/DeepSeek-R1');
console.log('Cost per 1k tokens:', pricing?.costPer1kTokens);

// Get oracle pricing
const oraclePricing = await dynamicConfig.getOraclePricing('web-oracle');
console.log('Cost per request:', oraclePricing?.costPerRequest);
```

### In Chat API

```typescript
// Dynamic model validation (no hardcoded list!)
const isValidModel = await dynamicConfig.validateModel(model);
if (!isValidModel) {
  const config = await dynamicConfig.getConfiguration();
  const availableModels = config.models.map(m => m.id);
  return { error: `Invalid model. Available: ${availableModels.join(', ')}` };
}

// Dynamic model configuration
const modelConfig = await dynamicConfig.getModelConfig(model);
const maxTokens = modelConfig?.maxTokens || 4000;
```

### In Oracle Implementations

```typescript
// Dynamic configuration loading
private async initializeDynamicConfig(): Promise<void> {
  const oracleConfig = await dynamicConfig.getOracleConfig(this.id);
  if (oracleConfig) {
    this.capabilities = oracleConfig.capabilities;
    this.pricing = oracleConfig.pricing;
    this.name = oracleConfig.name;
    this.description = oracleConfig.description;
    this.version = oracleConfig.version;
  }
}
```

## 🔄 Configuration Management API

### Get Configuration

```bash
# Get all configuration
curl -H "Authorization: Bearer YOUR_API_KEY" \
  http://localhost:3000/api/config/management

# Get specific configuration
curl -H "Authorization: Bearer YOUR_API_KEY" \
  http://localhost:3000/api/config/management?type=models

curl -H "Authorization: Bearer YOUR_API_KEY" \
  http://localhost:3000/api/config/management?type=oracles

curl -H "Authorization: Bearer YOUR_API_KEY" \
  http://localhost:3000/api/config/management?type=stats
```

### Refresh Configuration

```bash
# Force refresh configuration
curl -X PUT -H "Authorization: Bearer YOUR_API_KEY" \
  http://localhost:3000/api/config/management
```

### Update Configuration

```bash
# Update models configuration
curl -X POST -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"type": "models", "data": {...}}' \
  http://localhost:3000/api/config/management
```

## 📈 Production Deployment

### 1. Configuration API Setup

Create a configuration API that serves the configuration:

```typescript
// Example configuration API endpoint
app.get('/api/config', (req, res) => {
  res.json({
    models: [
      {
        id: 'deepseek-ai/DeepSeek-R1',
        name: 'DeepSeek R1',
        provider: 'deepseek-ai',
        category: 'chat',
        isActive: true,
        maxTokens: 4000,
        costPer1kTokens: 0.001,
      },
      // ... more models
    ],
    oracles: [
      {
        id: 'web-oracle',
        name: 'Web Search Oracle',
        description: 'Real-time web search using Brave Search API',
        version: '2.0.0',
        category: 'search',
        isActive: true,
        capabilities: {
          domains: ['general', 'news', 'research'],
          dataTypes: ['web_pages', 'news'],
          reliability: 'high',
          latency: 'low',
          rateLimit: {
            requestsPerMinute: 60,
            requestsPerHour: 1000,
          },
          supportedFormats: ['json'],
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
      // ... more oracles
    ],
    system: {
      api: {
        baseUrl: 'https://api.oraicle.me',
        timeout: 30000,
        maxRetries: 3,
      },
      cache: {
        enabled: true,
        ttl: 300000,
        maxSize: 1000,
      },
      rateLimiting: {
        enabled: true,
        windowMs: 60000,
        maxRequests: 100,
      },
      monitoring: {
        enabled: true,
        logLevel: 'info',
      },
    },
  });
});
```

### 2. Environment Variables

```bash
# Production
CONFIG_API_URL=https://your-config-api.com
CONFIG_API_KEY=your-production-api-key
CONFIG_MANAGEMENT_API_KEY=your-management-key

# Development
AVAILABLE_MODELS='[...]'
AVAILABLE_ORACLES='[...]'
SYSTEM_CONFIG='{...}'
```

### 3. Database Integration

For production, you can integrate with a database:

```typescript
// Example database integration
class DatabaseConfigManager extends DynamicConfigManager {
  async loadFromDatabase(): Promise<void> {
    const models = await db.models.findMany({ where: { isActive: true } });
    const oracles = await db.oracles.findMany({ where: { isActive: true } });
    const system = await db.systemConfig.findFirst();
    
    this.models = models.map(m => ModelConfigSchema.parse(m));
    this.oracles = oracles.map(o => OracleConfigSchema.parse(o));
    this.systemConfig = system ? SystemConfigSchema.parse(system) : null;
  }
}
```

## 🔍 Monitoring & Debugging

### Configuration Statistics

```typescript
const stats = dynamicConfig.getStats();
console.log('Configuration Stats:', {
  totalModels: stats.totalModels,
  activeModels: stats.activeModels,
  totalOracles: stats.totalOracles,
  activeOracles: stats.activeOracles,
  lastUpdate: stats.lastUpdate,
  configSource: stats.configSource,
});
```

### Logging

The system provides comprehensive logging:

```
🔧 Loading dynamic configuration...
✅ Configuration loaded from API
📊 Configuration loaded: 25 models, 3 oracles
⚠️ Failed to load dynamic config for web-oracle, using defaults
```

### Error Handling

```typescript
try {
  await dynamicConfig.loadConfiguration();
} catch (error) {
  console.error('❌ Configuration loading failed:', error);
  // Fallback to defaults
  await dynamicConfig.loadDefaults();
}
```

## 🎯 Best Practices

### 1. Configuration Validation

Always validate configuration:

```typescript
const config = await dynamicConfig.getConfiguration();
if (config.models.length === 0) {
  throw new Error('No models configured');
}
```

### 2. Graceful Degradation

Handle configuration failures gracefully:

```typescript
const modelConfig = await dynamicConfig.getModelConfig(modelId);
const maxTokens = modelConfig?.maxTokens || 4000; // Fallback
```

### 3. Regular Updates

Set up automatic configuration refresh:

```typescript
// Refresh every 5 minutes
setInterval(() => {
  dynamicConfig.refreshConfiguration().catch(console.error);
}, 5 * 60 * 1000);
```

### 4. Environment-Specific Configuration

Use different configurations for different environments:

```bash
# Development
CONFIG_API_URL=

# Staging
CONFIG_API_URL=https://staging-config-api.com

# Production
CONFIG_API_URL=https://production-config-api.com
```

## 🔒 Security

### API Key Management

- Use strong, unique API keys
- Rotate keys regularly
- Store keys securely (environment variables)
- Use different keys for different environments

### Access Control

- Implement proper authentication for configuration management
- Use role-based access control
- Audit configuration changes
- Log all configuration access

## 📊 Performance

### Caching

The system includes built-in caching:

- Configuration cached for 5 minutes by default
- Automatic refresh when cache expires
- Configurable cache TTL

### Optimization

- Lazy loading of configuration
- Minimal default configuration
- Efficient validation with Zod
- Connection pooling for API calls

## 🚀 Migration Guide

### From Hardcoded Configuration

1. **Remove hardcoded arrays**:
   ```typescript
   // Before
   const VALIDATED_MODELS = ['model1', 'model2'];
   
   // After
   const isValid = await dynamicConfig.validateModel(model);
   ```

2. **Replace hardcoded pricing**:
   ```typescript
   // Before
   const cost = 0.003;
   
   // After
   const pricing = await dynamicConfig.getOraclePricing(oracleId);
   const cost = pricing?.costPerRequest || 0.003;
   ```

3. **Update environment variables**:
   ```bash
   # Add configuration environment variables
   CONFIG_API_URL=your-config-api-url
   AVAILABLE_MODELS='[...]'
   ```

4. **Test configuration loading**:
   ```typescript
   const stats = dynamicConfig.getStats();
   console.log('Configuration loaded:', stats);
   ```

## 🎉 Benefits Summary

- ✅ **No More Hardcoded Data** - Everything is configurable
- ✅ **Runtime Updates** - Changes without deployments
- ✅ **Environment Flexibility** - Different configs per environment
- ✅ **Validation** - All configuration validated
- ✅ **Monitoring** - Comprehensive logging and statistics
- ✅ **Security** - Proper authentication and access control
- ✅ **Performance** - Efficient caching and loading
- ✅ **Scalability** - Easy to add new models and oracles

This dynamic configuration system follows **industry best practices** and ensures your Oraicle.me platform can adapt to changing requirements without code changes! 