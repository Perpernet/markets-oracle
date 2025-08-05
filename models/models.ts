import { getTokenLimitsForModel } from '../utils/modelTokenLimits';

export const models = [
  {
    id: "meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8",
    name: "🚀 Llama 4 Maverick",
    description: "Massive context window model for long document processing",
    maxTokens: 8000,
    contextWindow: 430000,
    systemInstruction: "You are an AI assistant with massive context window for processing long documents.",
    category: "XLARGE",
    tags: ["large-context", "document-processing", "long-form"],
    capabilities: ["Long document analysis", "Comprehensive reasoning", "Deep research"],
    specialties: ["document-analysis", "research", "long-form-content"],
    defaults: { temperature: 0.4, topP: 0.9 },
    provider: 'meta-llama',
    cost: { input: 0.0005, output: 0.0005 }
  },
  {
    id: "mistralai/Mistral-Large-Instruct-2411",
    name: "🌪️ Mistral Large",
    description: "High-performance model with excellent language understanding",
    maxTokens: 4000,
    contextWindow: 128000,
    systemInstruction: "You are Mistral Large, a high-performance AI assistant with excellent language understanding.",
    category: "LARGE",
    tags: ["high-performance", "language", "understanding"],
    capabilities: ["Language understanding", "High performance", "Versatile"],
    specialties: ["language-processing", "versatility", "performance"],
    defaults: { temperature: 0.3, topP: 0.9 },
    provider: 'mistralai',
    cost: { input: 0.0005, output: 0.0005 }
  }
];

// Utility function to get model with token limits
export function getModelWithLimits(modelId: string) {
  const model = models.find(m => m.id === modelId);
  if (!model) return null;
  
  // Get industry-standard token limits for this model
  const tokenLimits = getTokenLimitsForModel(modelId);
  
  return {
    ...model,
    tokenLimits
  };
}

// Export all models with their token limits
export const modelsWithLimits = models.map(model => ({
  ...model,
  tokenLimits: getTokenLimitsForModel(model.id)
})); 