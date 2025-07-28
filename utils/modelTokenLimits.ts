// Industry-Standard Model Token Limits
// Based on actual model context windows and optimal usage patterns

export interface ModelTokenLimits {
  modelId: string;
  contextWindow: number; // Total context window in tokens
  maxTokens: number; // Maximum output tokens
  systemTokenLimit: number; // Recommended system message tokens
  userTokenLimit: number; // Recommended user message tokens
  totalTokenLimit: number; // Recommended total context tokens
  characterLimit: number; // Character limit (rough estimate: 1 token ≈ 4 chars)
  wordLimit: number; // Word limit (rough estimate: 1 token ≈ 0.75 words)
  category: 'small' | 'medium' | 'large' | 'xlarge' | 'vision' | 'document';
  notes: string;
}

// Industry-standard token limits based on model capabilities
export const MODEL_TOKEN_LIMITS: ModelTokenLimits[] = [
  // ===== VISION MODELS (Image Analysis) =====
  {
    modelId: 'meta-llama/Llama-3.2-90B-Vision-Instruct',
    contextWindow: 16000,
    maxTokens: 4000,
    systemTokenLimit: 1000,
    userTokenLimit: 3000,
    totalTokenLimit: 12000,
    characterLimit: 48000,
    wordLimit: 9000,
    category: 'vision',
    notes: 'Primary vision model, OpenAI GPT-4V equivalent'
  },
  {
    modelId: 'Qwen/Qwen2-VL-7B-Instruct',
    contextWindow: 8192, // Estimated based on model size
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 6000,
    characterLimit: 24000,
    wordLimit: 4500,
    category: 'vision',
    notes: 'Qwen vision model, efficient alternative'
  },

  // ===== LARGE CONTEXT MODELS (128K+ tokens) =====
  {
    modelId: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
    contextWindow: 430000,
    maxTokens: 8000,
    systemTokenLimit: 2000,
    userTokenLimit: 6000,
    totalTokenLimit: 32000,
    characterLimit: 128000,
    wordLimit: 24000,
    category: 'xlarge',
    notes: 'Massive context window, ideal for long documents'
  },
  {
    modelId: 'jinaai/ReaderLM-v2',
    contextWindow: 512000,
    maxTokens: 8000,
    systemTokenLimit: 2000,
    userTokenLimit: 6000,
    totalTokenLimit: 32000,
    characterLimit: 128000,
    wordLimit: 24000,
    category: 'xlarge',
    notes: 'Specialized for document processing, largest context'
  },
  {
    modelId: 'deepseek-ai/DeepSeek-R1',
    contextWindow: 128000,
    maxTokens: 4000,
    systemTokenLimit: 1000,
    userTokenLimit: 3000,
    totalTokenLimit: 16000,
    characterLimit: 64000,
    wordLimit: 12000,
    category: 'large',
    notes: 'DeepSeek reasoning model, excellent for analysis'
  },
  {
    modelId: 'deepseek-ai/DeepSeek-R1-Distill-Llama-70B',
    contextWindow: 128000,
    maxTokens: 4000,
    systemTokenLimit: 1000,
    userTokenLimit: 3000,
    totalTokenLimit: 16000,
    characterLimit: 64000,
    wordLimit: 12000,
    category: 'large',
    notes: 'Efficient DeepSeek model with large context'
  },
  {
    modelId: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
    contextWindow: 128000,
    maxTokens: 4000,
    systemTokenLimit: 1000,
    userTokenLimit: 3000,
    totalTokenLimit: 16000,
    characterLimit: 64000,
    wordLimit: 12000,
    category: 'large',
    notes: 'Efficient DeepSeek model with large context'
  },
  {
    modelId: 'meta-llama/Llama-3.3-70B-Instruct',
    contextWindow: 128000,
    maxTokens: 4000,
    systemTokenLimit: 1000,
    userTokenLimit: 3000,
    totalTokenLimit: 16000,
    characterLimit: 64000,
    wordLimit: 12000,
    category: 'large',
    notes: 'Llama 3.3 with large context, general purpose'
  },
  {
    modelId: 'neuralmagic/Llama-3.1-Nemotron-70B-Instruct-HF-FP8-dynamic',
    contextWindow: 128000,
    maxTokens: 4000,
    systemTokenLimit: 1000,
    userTokenLimit: 3000,
    totalTokenLimit: 16000,
    characterLimit: 64000,
    wordLimit: 12000,
    category: 'large',
    notes: 'Nemotron model with large context'
  },
  {
    modelId: 'mistralai/Mistral-Large-Instruct-2411',
    contextWindow: 128000,
    maxTokens: 4000,
    systemTokenLimit: 1000,
    userTokenLimit: 3000,
    totalTokenLimit: 16000,
    characterLimit: 64000,
    wordLimit: 12000,
    category: 'large',
    notes: 'Mistral Large with extended context'
  },
  {
    modelId: 'watt-ai/watt-tool-70B',
    contextWindow: 128000,
    maxTokens: 4000,
    systemTokenLimit: 1000,
    userTokenLimit: 3000,
    totalTokenLimit: 16000,
    characterLimit: 64000,
    wordLimit: 12000,
    category: 'large',
    notes: 'Watt AI model with large context'
  },
  {
    modelId: 'SentientAGI/Dobby-Mini-Unhinged-Llama-3.1-8B',
    contextWindow: 128000,
    maxTokens: 4000,
    systemTokenLimit: 1000,
    userTokenLimit: 3000,
    totalTokenLimit: 16000,
    characterLimit: 64000,
    wordLimit: 12000,
    category: 'large',
    notes: 'Dobby model with large context'
  },
  {
    modelId: 'THUDM/glm-4-9b-chat',
    contextWindow: 128000,
    maxTokens: 4000,
    systemTokenLimit: 1000,
    userTokenLimit: 3000,
    totalTokenLimit: 16000,
    characterLimit: 64000,
    wordLimit: 12000,
    category: 'large',
    notes: 'GLM-4 model with large context'
  },
  {
    modelId: 'ibm-granite/granite-3.1-8b-instruct',
    contextWindow: 128000,
    maxTokens: 4000,
    systemTokenLimit: 1000,
    userTokenLimit: 3000,
    totalTokenLimit: 16000,
    characterLimit: 64000,
    wordLimit: 12000,
    category: 'large',
    notes: 'IBM Granite model with large context'
  },
  {
    modelId: 'microsoft/Phi-3.5-mini-instruct',
    contextWindow: 128000,
    maxTokens: 4000,
    systemTokenLimit: 1000,
    userTokenLimit: 3000,
    totalTokenLimit: 16000,
    characterLimit: 64000,
    wordLimit: 12000,
    category: 'large',
    notes: 'Phi 3.5 mini with large context'
  },

  // ===== MEDIUM CONTEXT MODELS (32K tokens) =====
  {
    modelId: 'Qwen/QwQ-32B',
    contextWindow: 32000,
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 8000,
    characterLimit: 32000,
    wordLimit: 6000,
    category: 'medium',
    notes: 'Qwen 32B model, balanced performance'
  },
  {
    modelId: 'databricks/dbrx-instruct',
    contextWindow: 32000,
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 8000,
    characterLimit: 32000,
    wordLimit: 6000,
    category: 'medium',
    notes: 'Databricks DBRX model'
  },
  {
    modelId: 'microsoft/phi-4',
    contextWindow: 16000,
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 8000,
    characterLimit: 32000,
    wordLimit: 6000,
    category: 'medium',
    notes: 'Microsoft Phi-4 model'
  },
  {
    modelId: 'tiiuae/Falcon3-10B-Instruct',
    contextWindow: 32000,
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 8000,
    characterLimit: 32000,
    wordLimit: 6000,
    category: 'medium',
    notes: 'Falcon 3 model'
  },
  {
    modelId: 'bespokelabs/Bespoke-Stratos-32B',
    contextWindow: 32000,
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 8000,
    characterLimit: 32000,
    wordLimit: 6000,
    category: 'medium',
    notes: 'Bespoke Stratos model'
  },
  {
    modelId: 'netease-youdao/Confucius-o1-14B',
    contextWindow: 32000,
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 8000,
    characterLimit: 32000,
    wordLimit: 6000,
    category: 'medium',
    notes: 'Confucius model'
  },
  {
    modelId: 'Qwen/Qwen2.5-Coder-32B-Instruct',
    contextWindow: 32000,
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 8000,
    characterLimit: 32000,
    wordLimit: 6000,
    category: 'medium',
    notes: 'Qwen Coder model, specialized for programming'
  },
  {
    modelId: 'NovaSky-AI/Sky-T1-32B-Preview',
    contextWindow: 32000,
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 8000,
    characterLimit: 32000,
    wordLimit: 6000,
    category: 'medium',
    notes: 'NovaSky model'
  },
  {
    modelId: 'mistralai/Ministral-8B-Instruct-2410',
    contextWindow: 32000,
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 8000,
    characterLimit: 32000,
    wordLimit: 6000,
    category: 'medium',
    notes: 'Mistral Ministral model'
  },
  {
    modelId: 'openbmb/MiniCPM3-4B',
    contextWindow: 32000,
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 8000,
    characterLimit: 32000,
    wordLimit: 6000,
    category: 'medium',
    notes: 'MiniCPM3 model'
  },
  {
    modelId: 'Qwen/Qwen2.5-1.5B-Instruct',
    contextWindow: 32000,
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 8000,
    characterLimit: 32000,
    wordLimit: 6000,
    category: 'medium',
    notes: 'Qwen 2.5 1.5B model'
  },
  {
    modelId: 'ozone-ai/0x-lite',
    contextWindow: 32000,
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 8000,
    characterLimit: 32000,
    wordLimit: 6000,
    category: 'medium',
    notes: 'Ozone 0x-lite model'
  },

  // ===== SMALL CONTEXT MODELS (8K tokens and below) =====
  {
    modelId: 'Qwen/Qwen3-235B-A22B-FP8',
    contextWindow: 8000,
    maxTokens: 1000,
    systemTokenLimit: 250,
    userTokenLimit: 750,
    totalTokenLimit: 4000,
    characterLimit: 16000,
    wordLimit: 3000,
    category: 'small',
    notes: 'Qwen 3 model with small context'
  },
  {
    modelId: 'google/gemma-3-27b-it',
    contextWindow: 8000,
    maxTokens: 1000,
    systemTokenLimit: 250,
    userTokenLimit: 750,
    totalTokenLimit: 4000,
    characterLimit: 16000,
    wordLimit: 3000,
    category: 'small',
    notes: 'Google Gemma 3 model'
  },
  {
    modelId: 'CohereForAI/aya-expanse-32b',
    contextWindow: 8000,
    maxTokens: 1000,
    systemTokenLimit: 250,
    userTokenLimit: 750,
    totalTokenLimit: 4000,
    characterLimit: 16000,
    wordLimit: 3000,
    category: 'small',
    notes: 'Cohere Aya model'
  },
  {
    modelId: 'nvidia/AceMath-7B-Instruct',
    contextWindow: 4000,
    maxTokens: 500,
    systemTokenLimit: 125,
    userTokenLimit: 375,
    totalTokenLimit: 2000,
    characterLimit: 8000,
    wordLimit: 1500,
    category: 'small',
    notes: 'NVIDIA AceMath model, specialized for math'
  },

  // ===== CAPTAIN AGENT (Special orchestration model) =====
  {
    modelId: 'captain-agent',
    contextWindow: 32000,
    maxTokens: 2000,
    systemTokenLimit: 500,
    userTokenLimit: 1500,
    totalTokenLimit: 8000,
    characterLimit: 32000,
    wordLimit: 6000,
    category: 'medium',
    notes: 'Multi-model orchestration system'
  }
];

// Utility functions
export function getModelTokenLimits(modelId: string): ModelTokenLimits | null {
  return MODEL_TOKEN_LIMITS.find(model => model.modelId === modelId) || null;
}

export function getDefaultTokenLimits(): ModelTokenLimits {
  // Return conservative defaults for unknown models
  return {
    modelId: 'default',
    contextWindow: 8000,
    maxTokens: 1000,
    systemTokenLimit: 250,
    userTokenLimit: 750,
    totalTokenLimit: 4000,
    characterLimit: 16000,
    wordLimit: 3000,
    category: 'small',
    notes: 'Default limits for unknown models'
  };
}

export function getTokenLimitsForModel(modelId: string): ModelTokenLimits {
  return getModelTokenLimits(modelId) || getDefaultTokenLimits();
}

export function getModelsByCategory(category: ModelTokenLimits['category']): ModelTokenLimits[] {
  return MODEL_TOKEN_LIMITS.filter(model => model.category === category);
}

export function getModelsByContextSize(minContextWindow: number): ModelTokenLimits[] {
  return MODEL_TOKEN_LIMITS.filter(model => model.contextWindow >= minContextWindow);
}

// Industry-standard content limits based on model capabilities
export function getContentLimitsForModel(modelId: string) {
  const limits = getTokenLimitsForModel(modelId);
  
  return {
    // Token limits
    MAX_TOKENS_SYSTEM: limits.systemTokenLimit,
    MAX_TOKENS_USER: limits.userTokenLimit,
    MAX_TOKENS_TOTAL: limits.totalTokenLimit,
    
    // Character limits (conservative estimates)
    MAX_CHARS_SYSTEM: limits.characterLimit * 0.25, // 25% for system
    MAX_CHARS_USER: limits.characterLimit * 0.75,   // 75% for user
    MAX_CHARS_TOTAL: limits.characterLimit,
    
    // Word limits
    MAX_WORDS_SYSTEM: limits.wordLimit * 0.25,
    MAX_WORDS_USER: limits.wordLimit * 0.75,
    MAX_WORDS_TOTAL: limits.wordLimit
  };
}

// Model recommendations based on content size
export function recommendModelForContent(contentLength: number, contentType: 'text' | 'image' | 'document' = 'text'): ModelTokenLimits[] {
  const recommendations: ModelTokenLimits[] = [];
  
  // Estimate tokens (rough: 1 token ≈ 4 characters)
  const estimatedTokens = Math.ceil(contentLength / 4);
  
  // Find models that can handle this content
  const suitableModels = MODEL_TOKEN_LIMITS.filter(model => {
    if (contentType === 'image') {
      return model.category === 'vision';
    }
    if (contentType === 'document') {
      return model.category === 'document' || model.category === 'large' || model.category === 'xlarge';
    }
    return model.userTokenLimit >= estimatedTokens;
  });
  
  // Sort by efficiency (prefer smaller models for smaller content)
  return suitableModels.sort((a, b) => {
    // For large content, prefer larger models
    if (estimatedTokens > 8000) {
      return b.contextWindow - a.contextWindow;
    }
    // For small content, prefer smaller models
    return a.contextWindow - b.contextWindow;
  }).slice(0, 3); // Return top 3 recommendations
} 