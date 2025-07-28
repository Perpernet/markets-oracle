export interface ModelPricing {
  id: string;
  name: string;
  category: 'Economy' | 'Standard' | 'Premium';
  inputPrice: number;  // USD per 1M tokens
  outputPrice: number; // USD per 1M tokens
  description: string;
}

// Pricing data from oraicle.me - Pay-As-You-Go rates
export const MODEL_PRICING: Record<string, ModelPricing> = {
  // Premium Models
  'deepseek-ai/DeepSeek-R1': {
    id: 'deepseek-ai/DeepSeek-R1',
    name: 'DeepSeek-R1',
    category: 'Premium',
    inputPrice: 0.41860,
    outputPrice: 1.49500,
    description: 'Advanced reasoning model with superior problem-solving capabilities'
  },
  'deepseek-ai/DeepSeek-R1-Distill-Llama-70B': {
    id: 'deepseek-ai/DeepSeek-R1-Distill-Llama-70B',
    name: 'DeepSeek-R1-Distill-Llama-70B',
    category: 'Premium',
    inputPrice: 0.15600,
    outputPrice: 0.45500,
    description: 'Distilled version with maintained reasoning quality'
  },
  'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B': {
    id: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
    name: 'DeepSeek-R1-Distill-Qwen-32B',
    category: 'Premium',
    inputPrice: 0.08970,
    outputPrice: 0.13455,
    description: 'Efficient reasoning model with cost optimization'
  },
  'mistralai/Mistral-Large-Instruct-2411': {
    id: 'mistralai/Mistral-Large-Instruct-2411',
    name: 'Mistral-Large-Instruct',
    category: 'Premium',
    inputPrice: 1.30000,
    outputPrice: 3.90000,
    description: 'Large-scale multilingual model with excellent instruction following'
  },

  // Standard Models
  'Qwen/QwQ-32B': {
    id: 'Qwen/QwQ-32B',
    name: 'QwQ-32B',
    category: 'Standard',
    inputPrice: 0.08970,
    outputPrice: 0.13455,
    description: 'Question-answering specialist with strong comprehension'
  },
  'Qwen/Qwen2.5-Coder-32B-Instruct': {
    id: 'Qwen/Qwen2.5-Coder-32B-Instruct',
    name: 'Qwen2.5-Coder-32B-Instruct',
    category: 'Standard',
    inputPrice: 0.05980,
    outputPrice: 0.11960,
    description: 'Specialized coding assistant with advanced programming capabilities'
  },
  'Qwen/Qwen2.5-1.5B-Instruct': {
    id: 'Qwen/Qwen2.5-1.5B-Instruct',
    name: 'Qwen2.5-1.5B-Instruct',
    category: 'Standard',
    inputPrice: 0.01495,
    outputPrice: 0.04485,
    description: 'Lightweight model for fast, cost-effective conversations'
  },
  'meta-llama/Llama-3.3-70B-Instruct': {
    id: 'meta-llama/Llama-3.3-70B-Instruct',
    name: 'Llama-3.3-70B-Instruct',
    category: 'Standard',
    inputPrice: 0.07800,
    outputPrice: 0.19500,
    description: 'High-performance model for complex reasoning and analysis'
  },
  'mistralai/Ministral-8B-Instruct-2410': {
    id: 'mistralai/Ministral-8B-Instruct-2410',
    name: 'Ministral-8B-Instruct',
    category: 'Standard',
    inputPrice: 0.06500,
    outputPrice: 0.06500,
    description: 'Balanced model for general instruction following'
  },

  // Economy Models
  'microsoft/phi-4': {
    id: 'microsoft/phi-4',
    name: 'Phi-4',
    category: 'Economy',
    inputPrice: 0.05200,
    outputPrice: 0.09100,
    description: 'Small language model optimized for efficiency and reasoning'
  },
  'microsoft/Phi-3.5-mini-instruct': {
    id: 'microsoft/Phi-3.5-mini-instruct',
    name: 'Phi-3.5-mini-instruct',
    category: 'Economy',
    inputPrice: 0.06500,
    outputPrice: 0.19500,
    description: 'Compact model for general conversations and tasks'
  },
  'databricks/dbrx-instruct': {
    id: 'databricks/dbrx-instruct',
    name: 'dbrx-instruct',
    category: 'Economy',
    inputPrice: 0.78000,
    outputPrice: 0.78000,
    description: 'Databricks optimized instruction-following model'
  },
  'cloudwise-aisolutions/Confucius-o1-14B': {
    id: 'cloudwise-aisolutions/Confucius-o1-14B',
    name: 'Confucius-o1-14B',
    category: 'Economy',
    inputPrice: 0.01495,
    outputPrice: 0.04485,
    description: 'Philosophical reasoning model with ethical considerations'
  },
  'PygmalionAI/AceMath-7B-Instruct': {
    id: 'PygmalionAI/AceMath-7B-Instruct',
    name: 'AceMath-7B-Instruct',
    category: 'Economy',
    inputPrice: 0.01300,
    outputPrice: 0.03900,
    description: 'Mathematical problem-solving specialist'
  },
  'nvidia/Llama-3.1-Nemotron-70B-Instruct': {
    id: 'nvidia/Llama-3.1-Nemotron-70B-Instruct',
    name: 'Llama-3.1-Nemotron-70B',
    category: 'Economy',
    inputPrice: 0.07800,
    outputPrice: 0.19500,
    description: 'NVIDIA-optimized large language model'
  },
  'captain-agent': {
    id: 'captain-agent',
    name: 'Captain Agent',
    category: 'Premium',
    inputPrice: 0.20000,
    outputPrice: 0.40000,
    description: 'Oraicle\'s intelligent AI orchestrator with real-time capabilities and tool access'
  }
  // ... Add all other models from your pricing table
};

export class PricingCalculator {
  static calculateCost(
    inputTokens: number,
    outputTokens: number,
    modelId: string
  ): { inputCost: number; outputCost: number; totalCost: number } {
    const pricing = MODEL_PRICING[modelId];
    if (!pricing) {
      return { inputCost: 0, outputCost: 0, totalCost: 0 };
    }

    const inputCost = (inputTokens / 1000000) * pricing.inputPrice;
    const outputCost = (outputTokens / 1000000) * pricing.outputPrice;
    const totalCost = inputCost + outputCost;

    return {
      inputCost: Math.round(inputCost * 10000) / 10000, // 4 decimal places
      outputCost: Math.round(outputCost * 10000) / 10000,
      totalCost: Math.round(totalCost * 10000) / 10000
    };
  }

  static formatCost(cost: number): string {
    if (cost < 0.0001) return '<$0.0001';
    if (cost < 0.01) return `$${cost.toFixed(4)}`;
    return `$${cost.toFixed(3)}`;
  }
} 