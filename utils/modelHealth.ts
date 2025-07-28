// Model Health Check and Fallback System
// Industry-standard model availability management

export interface ModelHealth {
  modelId: string;
  isAvailable: boolean;
  lastChecked: Date;
  responseTime?: number;
  errorCount: number;
  lastError?: string;
}

export interface ModelFallback {
  primary: string;
  alternatives: string[];
  reason: string;
}

// Model health cache
const modelHealthCache = new Map<string, ModelHealth>();

// Model fallback configurations
const MODEL_FALLBACKS: Record<string, ModelFallback> = {
  'deepseek-ai/DeepSeek-R1-0528': {
    primary: 'deepseek-ai/DeepSeek-R1-0528',
    alternatives: [
      'deepseek-ai/DeepSeek-R1-Distill-Llama-70B',
      'mistralai/Mistral-Large-Instruct-2411',
      'Qwen/Qwen3-235B-A22B-FP8'
    ],
    reason: 'Primary model temporarily unavailable'
  },
  'deepseek-ai/DeepSeek-R1-Distill-Llama-70B': {
    primary: 'deepseek-ai/DeepSeek-R1-Distill-Llama-70B',
    alternatives: [
      'deepseek-ai/DeepSeek-R1-0528',
      'mistralai/Mistral-Large-Instruct-2411',
      'Qwen/Qwen3-235B-A22B-FP8'
    ],
    reason: 'Primary model temporarily unavailable'
  },
  'mistralai/Mistral-Large-Instruct-2411': {
    primary: 'mistralai/Mistral-Large-Instruct-2411',
    alternatives: [
      'deepseek-ai/DeepSeek-R1-0528',
      'deepseek-ai/DeepSeek-R1-Distill-Llama-70B',
      'Qwen/Qwen3-235B-A22B-FP8'
    ],
    reason: 'Primary model temporarily unavailable'
  }
};

/**
 * Check if a model is healthy and available
 */
export async function checkModelHealth(modelId: string): Promise<ModelHealth> {
  const now = new Date();
  const cached = modelHealthCache.get(modelId);
  
  // Return cached result if it's recent (within 5 minutes)
  if (cached && (now.getTime() - cached.lastChecked.getTime()) < 5 * 60 * 1000) {
    return cached;
  }
  
  try {
    const startTime = Date.now();
    
    // Simple health check - try to make a minimal request
    const response = await fetch('https://api.oraicle.me/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ORAICLE_API_KEY || 'oai-live-690b0b0f6de300df61add439b72029e36b6f81ab4fd707b35392b4f9b98dbca4ed0d0c03fc1c1232fa9a68b3cd0ed5cc6523b327185fb0e4e9baddd6445e4f8f'}`
      },
      body: JSON.stringify({
        model: modelId,
        messages: [{ role: 'user', content: 'test' }],
        max_tokens: 1
      }),
      signal: AbortSignal.timeout(10000) // 10 second timeout
    });
    
    const responseTime = Date.now() - startTime;
    
    const health: ModelHealth = {
      modelId,
      isAvailable: response.ok,
      lastChecked: now,
      responseTime,
      errorCount: 0
    };
    
    if (!response.ok) {
      health.errorCount = (cached?.errorCount || 0) + 1;
      health.lastError = `HTTP ${response.status}: ${response.statusText}`;
    }
    
    modelHealthCache.set(modelId, health);
    return health;
    
  } catch (error) {
    const health: ModelHealth = {
      modelId,
      isAvailable: false,
      lastChecked: now,
      errorCount: (cached?.errorCount || 0) + 1,
      lastError: error instanceof Error ? error.message : 'Unknown error'
    };
    
    modelHealthCache.set(modelId, health);
    return health;
  }
}

/**
 * Get the best available model with fallback
 */
export async function getBestAvailableModel(requestedModel: string): Promise<{ modelId: string; fallbackReason?: string }> {
  // Check if requested model is available
  const health = await checkModelHealth(requestedModel);
  
  if (health.isAvailable) {
    return { modelId: requestedModel };
  }
  
  // Find fallback configuration
  const fallback = MODEL_FALLBACKS[requestedModel];
  if (!fallback) {
    // No fallback configured, return requested model anyway
    return { modelId: requestedModel, fallbackReason: 'Model health check failed but no fallback configured' };
  }
  
  // Try alternatives
  for (const alternative of fallback.alternatives) {
    const altHealth = await checkModelHealth(alternative);
    if (altHealth.isAvailable) {
      console.log(`🔄 Model fallback: ${requestedModel} → ${alternative} (${fallback.reason})`);
      return { 
        modelId: alternative, 
        fallbackReason: `${fallback.reason} - switched to ${alternative}` 
      };
    }
  }
  
  // No alternatives available, return requested model with warning
  console.warn(`⚠️ No available models found for fallback from ${requestedModel}`);
  return { 
    modelId: requestedModel, 
    fallbackReason: 'All models in fallback chain are unavailable' 
  };
}

/**
 * Get model health status for all models
 */
export async function getAllModelHealth(): Promise<ModelHealth[]> {
  const allModels = [
    'deepseek-ai/DeepSeek-R1-0528',
    'deepseek-ai/DeepSeek-R1-Distill-Llama-70B',
    'mistralai/Mistral-Large-Instruct-2411',
    'Qwen/Qwen3-235B-A22B-FP8'
  ];
  
  const healthPromises = allModels.map(modelId => checkModelHealth(modelId));
  return Promise.all(healthPromises);
}

/**
 * Clear model health cache
 */
export function clearModelHealthCache(): void {
  modelHealthCache.clear();
}

/**
 * Get model fallback suggestions
 */
export function getModelFallbackSuggestions(requestedModel: string): string[] {
  const fallback = MODEL_FALLBACKS[requestedModel];
  return fallback?.alternatives || [];
} 