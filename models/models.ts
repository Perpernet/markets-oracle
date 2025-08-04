import { getTokenLimitsForModel } from '../utils/modelTokenLimits';

export const models = [
  {
    id: "meta-llama/Llama-3.3-70B-Instruct",
    name: "🦙 Llama 3.3 70B",
    description: "Meta's latest Llama 3.3 model with advanced instruction following - PRIMARY MODEL",
    maxTokens: 4000,
    contextWindow: 128000,
    systemInstruction: "You are Llama 3.3 70B, an advanced AI assistant with excellent instruction following capabilities.",
    category: "LARGE",
    tags: ["llama", "advanced", "instruction", "primary"],
    capabilities: ["Advanced reasoning", "Task completion", "Information synthesis", "Instruction following"],
    specialties: ["general-purpose", "reasoning", "instruction-following"],
    defaults: { temperature: 0.4, topP: 0.9 },
    provider: 'meta-llama',
    cost: { input: 0.00088, output: 0.00088 }
  },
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
    cost: { input: 0.0008, output: 0.0016 }
  },
  {
    id: "Qwen/Qwen3-235B-A22B-Thinking-2507",
    name: "🧠 Qwen3 235B Thinking",
    description: "Latest Qwen model with thinking capabilities and advanced reasoning",
    maxTokens: 4000,
    contextWindow: 32000,
    systemInstruction: "You are Qwen3 235B Thinking, an advanced AI assistant with thinking capabilities.",
    category: "LARGE",
    tags: ["qwen", "thinking", "advanced"],
    capabilities: ["Advanced reasoning", "Thinking processes", "Complex analysis"],
    specialties: ["reasoning", "thinking", "analysis"],
    defaults: { temperature: 0.3, topP: 0.9 },
    provider: 'Qwen',
    cost: { input: 0.000936, output: 0.000936 }
  },
  {
    id: "meta-llama/Llama-3.2-90B-Vision-Instruct",
    name: "🖼️ Llama 3.2 Vision",
    description: "Advanced vision model for image analysis and understanding",
    maxTokens: 4000,
    contextWindow: 16000,
    systemInstruction: "You are a vision AI assistant. Analyze images and provide detailed insights.",
    category: "VISION",
    tags: ["vision", "image-analysis", "multimodal"],
    capabilities: ["Image analysis", "Visual reasoning", "Object detection"],
    specialties: ["computer-vision", "image-understanding"],
    defaults: { temperature: 0.3, topP: 0.9 },
    provider: 'meta-llama',
    cost: { input: 0.001, output: 0.002 }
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