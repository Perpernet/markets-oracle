// Model name formatter for industry-standard display
export interface ModelDisplayInfo {
  shortName: string;
  fullName: string;
  category: 'premium' | 'standard' | 'economy';
  provider: string;
}

// Mapping of full model IDs to user-friendly display names
const MODEL_DISPLAY_MAP: Record<string, ModelDisplayInfo> = {
  // Meta Llama models
  'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8': {
    shortName: 'Llama 4 Maverick',
    fullName: 'Llama 4 Maverick 17B',
    category: 'premium',
    provider: 'Meta'
  },
  'meta-llama/Llama-3.2-90B-Vision-Instruct': {
    shortName: 'Llama 3.2 Vision',
    fullName: 'Llama 3.2 90B Vision',
    category: 'premium',
    provider: 'Meta'
  },
  'meta-llama/Llama-3.3-70B-Instruct': {
    shortName: 'Llama 3.3',
    fullName: 'Llama 3.3 70B',
    category: 'premium',
    provider: 'Meta'
  },

  // Qwen models
  'Qwen/Qwen3-235B-A22B-FP8': {
    shortName: 'Qwen 3',
    fullName: 'Qwen 3 235B',
    category: 'premium',
    provider: 'Qwen'
  },
  'Qwen/Qwen2.5-VL-32B-Instruct': {
    shortName: 'Qwen 2.5 Vision',
    fullName: 'Qwen 2.5 Vision 32B',
    category: 'standard',
    provider: 'Qwen'
  },

  // Google models
  'google/gemma-3-27b-it': {
    shortName: 'Gemma 3',
    fullName: 'Gemma 3 27B',
    category: 'standard',
    provider: 'Google'
  },

  // Mistral models
  'mistralai/Mistral-Large-Instruct-2411': {
    shortName: 'Mistral Large',
    fullName: 'Mistral Large',
    category: 'premium',
    provider: 'Mistral'
  },
  'mistralai/Devstral-Small-2505': {
    shortName: 'Devstral Small',
    fullName: 'Devstral Small',
    category: 'economy',
    provider: 'Mistral'
  },
  'mistralai/Magistral-Small-2506': {
    shortName: 'Magistral Small',
    fullName: 'Magistral Small',
    category: 'economy',
    provider: 'Mistral'
  },
  'mistralai/Ministral-8B-Instruct-2410': {
    shortName: 'Ministral',
    fullName: 'Ministral 8B',
    category: 'economy',
    provider: 'Mistral'
  },

  // DeepSeek models
  'deepseek-ai/DeepSeek-R1-0528': {
    shortName: 'DeepSeek R1',
    fullName: 'DeepSeek R1',
    category: 'premium',
    provider: 'DeepSeek'
  },
  'deepseek-ai/DeepSeek-R1-Distill-Llama-70B': {
    shortName: 'DeepSeek R1 Distill',
    fullName: 'DeepSeek R1 Distill 70B',
    category: 'standard',
    provider: 'DeepSeek'
  },
  'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B': {
    shortName: 'DeepSeek R1 Distill',
    fullName: 'DeepSeek R1 Distill 32B',
    category: 'standard',
    provider: 'DeepSeek'
  },

  // Other models
  'netease-youdao/Confucius-o1-14B': {
    shortName: 'Confucius',
    fullName: 'Confucius 14B',
    category: 'standard',
    provider: 'NetEase'
  },
  'nvidia/AceMath-7B-Instruct': {
    shortName: 'AceMath',
    fullName: 'AceMath 7B',
    category: 'economy',
    provider: 'NVIDIA'
  },
  'microsoft/phi-4': {
    shortName: 'Phi-4',
    fullName: 'Microsoft Phi-4',
    category: 'standard',
    provider: 'Microsoft'
  },
  'bespokelabs/Bespoke-Stratos-32B': {
    shortName: 'Stratos',
    fullName: 'Stratos 32B',
    category: 'standard',
    provider: 'Bespoke'
  },
  'THUDM/glm-4-9b-chat': {
    shortName: 'GLM-4',
    fullName: 'GLM-4 9B',
    category: 'economy',
    provider: 'THUDM'
  },
  'CohereForAI/aya-expanse-32b': {
    shortName: 'Aya Expanse',
    fullName: 'Aya Expanse 32B',
    category: 'standard',
    provider: 'Cohere'
  },
  'openbmb/MiniCPM3-4B': {
    shortName: 'MiniCPM-3',
    fullName: 'MiniCPM-3 4B',
    category: 'economy',
    provider: 'OpenBMB'
  },
  'ibm-granite/granite-3.1-8b-instruct': {
    shortName: 'Granite 3.1',
    fullName: 'Granite 3.1 8B',
    category: 'economy',
    provider: 'IBM'
  }
};

// Oracle display mapping
const ORACLE_DISPLAY_MAP: Record<string, { shortName: string; fullName: string; icon: string }> = {
  'web-oracle': {
    shortName: 'Web Search',
    fullName: 'Web Search Oracle',
    icon: '🌐'
  },
  'stock-oracle': {
    shortName: 'Stock Data',
    fullName: 'Stock Data Oracle',
    icon: '📈'
  },
  'weather-oracle': {
    shortName: 'Weather',
    fullName: 'Weather Data Oracle',
    icon: '🌤️'
  }
};

export function formatModelName(modelId: string): ModelDisplayInfo {
  const displayInfo = MODEL_DISPLAY_MAP[modelId];
  
  if (displayInfo) {
    return displayInfo;
  }

  // Fallback for unknown models - create a reasonable display name
  const parts = modelId.split('/');
  const modelName = parts[parts.length - 1];
  const provider = parts[0] || 'Unknown';
  
  // Remove common suffixes
  let shortName = modelName
    .replace(/-Instruct-FP8$/, '')
    .replace(/-Instruct$/, '')
    .replace(/-FP8$/, '')
    .replace(/-128E$/, '')
    .replace(/-VL$/, ' Vision')
    .replace(/-Distill-.*$/, ' Distill');

  return {
    shortName,
    fullName: modelName,
    category: 'standard',
    provider
  };
}

export function formatOracleName(oracleId: string): { shortName: string; fullName: string; icon: string } {
  const displayInfo = ORACLE_DISPLAY_MAP[oracleId];
  
  if (displayInfo) {
    return displayInfo;
  }

  // Fallback for unknown oracles
  return {
    shortName: oracleId.replace('-oracle', '').replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    fullName: oracleId.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    icon: '🔮'
  };
}

export function getCategoryColor(category: string): string {
  switch (category) {
    case 'premium':
      return 'bg-gradient-to-r from-purple-500 to-pink-500';
    case 'standard':
      return 'bg-gradient-to-r from-blue-500 to-cyan-500';
    case 'economy':
      return 'bg-gradient-to-r from-green-500 to-emerald-500';
    default:
      return 'bg-gradient-to-r from-gray-500 to-slate-500';
  }
}

export function getCategoryTextColor(category: string): string {
  switch (category) {
    case 'premium':
      return 'text-purple-100';
    case 'standard':
      return 'text-blue-100';
    case 'economy':
      return 'text-green-100';
    default:
      return 'text-gray-100';
  }
} 