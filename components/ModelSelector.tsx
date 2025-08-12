import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Check, ChevronDown, Crown, Star, DollarSign, Cpu, AlertTriangle, CheckCircle, Clock, XCircle, FileText, Image, Code } from 'lucide-react';
import { formatModelName, getCategoryColor, getCategoryTextColor } from '../utils/modelFormatter';
import { supportsFileUpload, isVisionModel, isDocumentAnalysisModel, isCodeAnalysisModel } from '../utils/modelCapabilities';

// CANONICAL MODEL MAPPING: Official Oraicle.me pricing page ↔ IO.NET API
// This ensures perfect sync with https://oraicle.me/#pricing
const OFFICIAL_MODEL_MAPPING_OLD = {
  // Premium Models
  'DeepSeek-R1': {
    apiId: 'deepseek-ai/DeepSeek-R1',
    displayName: 'DeepSeek-R1',
    tier: 'premium',
    pricing: { input: 0.41860, output: 1.49500 }
  },
  'DeepSeek-R1-Distill-Llama-70B': {
    apiId: 'deepseek-ai/DeepSeek-R1-Distill-Llama-70B',
    displayName: 'DeepSeek-R1-Distill-Llama-70B',
    tier: 'premium',
    pricing: { input: 0.15600, output: 0.45500 }
  },
  'DeepSeek-R1-Distill-Qwen-32B': {
    apiId: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
    displayName: 'DeepSeek-R1-Distill-Qwen-32B',
    tier: 'premium',
    pricing: { input: 0.08970, output: 0.13455 }
  },
  'Mistral-Large-Instruct': {
    apiId: 'mistralai/Mistral-Large-Instruct-2411',
    displayName: 'Mistral-Large-Instruct',
    tier: 'premium',
    pricing: { input: 1.30000, output: 3.90000 }
  },

  // Standard Models
  'QwQ-32B': {
    apiId: 'Qwen/QwQ-32B',
    displayName: 'QwQ-32B',
    tier: 'standard',
    pricing: { input: 0.08970, output: 0.13455 }
  },
  'Qwen2.5-Coder-32B-Instruct': {
    apiId: 'Qwen/Qwen2.5-Coder-32B-Instruct',
    displayName: 'Qwen2.5-Coder-32B-Instruct',
    tier: 'standard',
    pricing: { input: 0.05980, output: 0.11960 }
  },
  'Qwen2.5-1.5B-Instruct': {
    apiId: 'Qwen/Qwen2.5-1.5B-Instruct',
    displayName: 'Qwen2.5-1.5B-Instruct',
    tier: 'standard',
    pricing: { input: 0.01495, output: 0.04485 }
  },
  'Llama-3.3-70B-Instruct': {
    apiId: 'meta-llama/Llama-3.3-70B-Instruct', // Try regular first, fallback to private
    apiIdFallback: 'private-meta-llama/Llama-3.3-70B-Instruct',
    displayName: 'Llama-3.3-70B-Instruct',
    tier: 'standard',
    pricing: { input: 0.07800, output: 0.19500 }
  },
  'Ministral-8B-Instruct': {
    apiId: 'mistralai/Ministral-8B-Instruct-2410',
    displayName: 'Ministral-8B-Instruct',
    tier: 'standard',
    pricing: { input: 0.06500, output: 0.06500 }
  },

  // Economy Models
  'Phi-4': {
    apiId: 'microsoft/phi-4',
    displayName: 'Phi-4',
    tier: 'economy',
    pricing: { input: 0.05200, output: 0.09100 }
  },
  'Phi-3.5-mini-instruct': {
    apiId: 'microsoft/Phi-3.5-mini-instruct',
    displayName: 'Phi-3.5-mini-instruct',
    tier: 'economy',
    pricing: { input: 0.06500, output: 0.19500 }
  },
  'dbrx-instruct': {
    apiId: 'databricks/dbrx-instruct',
    displayName: 'dbrx-instruct',
    tier: 'economy',
    pricing: { input: 0.78000, output: 0.78000 }
  },
  'Confucius-o1-14B': {
    apiId: 'netease-youdao/Confucius-o1-14B',
    displayName: 'Confucius-o1-14B',
    tier: 'economy',
    pricing: { input: 0.01495, output: 0.04485 }
  },
  'AceMath-7B-Instruct': {
    apiId: 'nvidia/AceMath-7B-Instruct',
    displayName: 'AceMath-7B-Instruct',
    tier: 'economy',
    pricing: { input: 0.01300, output: 0.03900 }
  },
  'Llama-3.1-Nemotron-70B': {
    apiId: 'neuralmagic/Llama-3.1-Nemotron-70B-Instruct-HF-FP8-dynamic',
    displayName: 'Llama-3.1-Nemotron-70B',
    tier: 'economy',
    pricing: { input: 0.07800, output: 0.19500 }
  },
  'Bespoke-Stratos-32B': {
    apiId: 'bespokelabs/Bespoke-Stratos-32B',
    displayName: 'Bespoke-Stratos-32B',
    tier: 'economy',
    pricing: { input: 0.01300, output: 0.03900 }
  },
  'Sky-T1-32B-Preview': {
    apiId: 'NovaSky-AI/Sky-T1-32B-Preview',
    displayName: 'Sky-T1-32B-Preview',
    tier: 'economy',
    pricing: { input: 0.01300, output: 0.03900 }
  },
  'Falcon3-10B-Instruct': {
    apiId: 'tiiuae/Falcon3-10B-Instruct',
    displayName: 'Falcon3-10B-Instruct',
    tier: 'economy',
    pricing: { input: 0.01300, output: 0.03900 }
  },
  'glm-4-9b-chat': {
    apiId: 'THUDM/glm-4-9b-chat',
    displayName: 'glm-4-9b-chat',
    tier: 'economy',
    pricing: { input: 0.01495, output: 0.04485 }
  },
  'aya-expanse-32b': {
    apiId: 'CohereForAI/aya-expanse-32b',
    displayName: 'aya-expanse-32b',
    tier: 'economy',
    pricing: { input: 0.01300, output: 0.03900 }
  },
  'ReaderLM-v2': {
    apiId: 'jinaai/ReaderLM-v2',
    displayName: 'ReaderLM-v2',
    tier: 'economy',
    pricing: { input: 0.01300, output: 0.03900 }
  },
  'MiniCPM3-4B': {
    apiId: 'openbmb/MiniCPM3-4B',
    displayName: 'MiniCPM3-4B',
    tier: 'economy',
    pricing: { input: 0.01495, output: 0.04485 }
  },
  '0x-lite': {
    apiId: 'ozone-ai/0x-lite',
    displayName: '0x-lite',
    tier: 'economy',
    pricing: { input: 0.01300, output: 0.03900 }
  },
  'granite-3.1-8b-instruct': {
    apiId: 'ibm-granite/granite-3.1-8b-instruct',
    displayName: 'granite-3.1-8b-instruct',
    tier: 'economy',
    pricing: { input: 0.01300, output: 0.03900 }
  }
};

interface ModelMappingConfig {
  apiId: string;
  displayName: string;
  tier: string;
  pricing: { input: number; output: number };
  apiIdFallback?: string;
}

const OFFICIAL_MODEL_MAPPING: Record<string, ModelMappingConfig> = {
  "DeepSeek-R1": {
    "apiId": "deepseek-ai/DeepSeek-R1-0528",
    "displayName": "DeepSeek-R1",
    "tier": "premium",
    "pricing": {
      "input": 0.468,
      "output": 2.236
    }
  },
  "DeepSeek-R1-Distill-Llama-70B": {
    "apiId": "deepseek-ai/DeepSeek-R1-Distill-Llama-70B",
    "displayName": "DeepSeek-R1-Distill-Llama-70B",
    "tier": "premium",
    "pricing": {
      "input": 0.104,
      "output": 0.416
    }
  },
  "DeepSeek-R1-Distill-Qwen-32B": {
    "apiId": "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B",
    "displayName": "DeepSeek-R1-Distill-Qwen-32B",
    "tier": "premium",
    "pricing": {
      "input": 0.13,
      "output": 0.182
    }
  },
  "Mistral-Large-Instruct": {
    "apiId": "mistralai/Mistral-Large-Instruct-2411",
    "displayName": "Mistral-Large-Instruct",
    "tier": "premium",
    "pricing": {
      "input": 2.08,
      "output": 6.24
    }
  },
  "Ministral-8B-Instruct": {
    "apiId": "mistralai/Ministral-8B-Instruct-2410",
    "displayName": "Ministral-8B-Instruct",
    "tier": "standard",
    "pricing": {
      "input": 0.104,
      "output": 0.104
    }
  },
  "Phi-4": {
    "apiId": "microsoft/phi-4",
    "displayName": "Phi-4",
    "tier": "economy",
    "pricing": {
      "input": 0.078,
      "output": 0.143
    }
  },
  "AceMath-7B-Instruct": {
    "apiId": "nvidia/AceMath-7B-Instruct",
    "displayName": "AceMath-7B-Instruct",
    "tier": "economy",
    "pricing": {
      "input": 0.052,
      "output": 0.182
    }
  },
  "Bespoke-Stratos-32B": {
    "apiId": "bespokelabs/Bespoke-Stratos-32B",
    "displayName": "Bespoke-Stratos-32B",
    "tier": "economy",
    "pricing": {
      "input": 0.052,
      "output": 0.182
    }
  },
  "glm-4-9b-chat": {
    "apiId": "THUDM/glm-4-9b-chat",
    "displayName": "glm-4-9b-chat",
    "tier": "economy",
    "pricing": {
      "input": 0.052,
      "output": 0.182
    }
  },
  "MiniCPM3-4B": {
    "apiId": "openbmb/MiniCPM3-4B",
    "displayName": "MiniCPM3-4B",
    "tier": "economy",
    "pricing": {
      "input": 0.052,
      "output": 0.182
    }
  },
  "granite-3.1-8b-instruct": {
    "apiId": "ibm-granite/granite-3.1-8b-instruct",
    "displayName": "granite-3.1-8b-instruct",
    "tier": "economy",
    "pricing": {
      "input": 0.052,
      "output": 0.182
    }
  },
      "meta-llama/Llama-3.3-70B-Instruct": {
      "apiId": "meta-llama/Llama-3.3-70B-Instruct",
      "displayName": "meta-llama/Llama-3.3-70B-Instruct",
    "tier": "standard",
    "pricing": {
      "input": 0.156,
      "output": 0.624
    }
  },
  "deepseek-ai/DeepSeek-R1-0528": {
    "apiId": "deepseek-ai/DeepSeek-R1-0528",
    "displayName": "deepseek-ai/DeepSeek-R1-0528",
    "tier": "standard",
    "pricing": {
      "input": 0.52,
      "output": 2.236
    }
  },
  "Qwen/Qwen3-235B-A22B-FP8": {
    "apiId": "Qwen/Qwen3-235B-A22B-FP8",
    "displayName": "Qwen/Qwen3-235B-A22B-FP8",
    "tier": "standard",
    "pricing": {
      "input": 0.13,
      "output": 0.624
    }
  },
  "meta-llama/Llama-3.3-70B-Instruct": {
    "apiId": "meta-llama/Llama-3.3-70B-Instruct",
    "displayName": "meta-llama/Llama-3.3-70B-Instruct",
    "tier": "standard",
    "pricing": {
      "input": 0.052,
      "output": 0.182
    }
  },
  "google/gemma-3-27b-it": {
    "apiId": "google/gemma-3-27b-it",
    "displayName": "google/gemma-3-27b-it",
    "tier": "standard",
    "pricing": {
      "input": 0.104,
      "output": 0.208
    }
  },
  "mistralai/Magistral-Small-2506": {
    "apiId": "mistralai/Magistral-Small-2506",
    "displayName": "mistralai/Magistral-Small-2506",
    "tier": "standard",
    "pricing": {
      "input": 0.52,
      "output": 1.56
    }
  },
  "mistralai/Devstral-Small-2505": {
    "apiId": "mistralai/Devstral-Small-2505",
    "displayName": "mistralai/Devstral-Small-2505",
    "tier": "standard",
    "pricing": {
      "input": 0.065,
      "output": 0.13
    }
  },
  "netease-youdao/Confucius-01-14B": {
    "apiId": "netease-youdao/Confucius-01-14B",
    "displayName": "netease-youdao/Confucius-01-14B",
    "tier": "standard",
    "pricing": {
      "input": 0.052,
      "output": 0.182
    }
  },
  "CohereForAI/aya-expanse-32b": {
    "apiId": "CohereForAI/aya-expanse-32b",
    "displayName": "CohereForAI/aya-expanse-32b",
    "tier": "standard",
    "pricing": {
      "input": 0.052,
      "output": 0.182
    }
  },
  "Qwen/Qwen2.5-VL-32B-Instruct": {
    "apiId": "Qwen/Qwen2.5-VL-32B-Instruct",
    "displayName": "Qwen/Qwen2.5-VL-32B-Instruct",
    "tier": "standard",
    "pricing": {
      "input": 0.936,
      "output": 0.936
    }
  },
  "meta-llama/Llama-3.2-90B-Vision-Instruct": {
    "apiId": "meta-llama/Llama-3.2-90B-Vision-Instruct",
    "displayName": "meta-llama/Llama-3.2-90B-Vision-Instruct",
    "tier": "standard",
    "pricing": {
      "input": 0.364,
      "output": 0.416
    }
  },
  "BAAI/bge-multilingual-gemma2": {
    "apiId": "BAAI/bge-multilingual-gemma2",
    "displayName": "BAAI/bge-multilingual-gemma2",
    "tier": "standard",
    "pricing": {
      "input": 0.052,
      "output": 0.182
    }
  }
};

interface ModelData {
  id: string;
  name: string;
  provider?: string;
  tier: string;
  pricing: {
    input: number;
    output: number;
  };
  healthStatus?: 'healthy' | 'warning' | 'error' | 'unknown';
  apiId: string; // The actual ID to send to API
  displayName: string; // What user sees
  apiIdFallback?: string;
}

// Model health tracking
const MODEL_HEALTH_CACHE = new Map<string, { status: 'healthy' | 'warning' | 'error'; lastTested: number; failures: number }>();

// Known problematic models (from user reports)
const PROBLEMATIC_MODELS = [
  'private-meta-llama/Llama-3.3-70B-Instruct', // User reported no response
];

// Health tracking functions
const updateModelHealth = (modelId: string, success: boolean) => {
  const current = MODEL_HEALTH_CACHE.get(modelId) || { status: 'unknown' as const, lastTested: 0, failures: 0 };
  
  if (success) {
    MODEL_HEALTH_CACHE.set(modelId, {
      status: 'healthy',
      lastTested: Date.now(),
      failures: 0
    });
  } else {
    const newFailures = current.failures + 1;
    MODEL_HEALTH_CACHE.set(modelId, {
      status: newFailures >= 3 ? 'error' : 'warning',
      lastTested: Date.now(),
      failures: newFailures
    });
  }
};

const getModelHealth = (modelId: string): 'healthy' | 'warning' | 'error' | 'unknown' => {
  // Check if it's a known problematic model
  if (PROBLEMATIC_MODELS.includes(modelId)) {
    return 'warning';
  }
  
  const health = MODEL_HEALTH_CACHE.get(modelId);
  return health?.status || 'unknown';
};

// Models that don't support tools/function calling
const MODELS_WITHOUT_TOOL_SUPPORT = [
  // Small models (usually < 7B parameters)
  'microsoft/phi-4',
  'openbmb/MiniCPM3-4B',
  'ibm-granite/granite-3.1-8b-instruct',
  'THUDM/glm-4-9b-chat',
  'nvidia/AceMath-7B-Instruct',
  
  // Vision models (may not support function calling)
  'meta-llama/Llama-3.2-90B-Vision-Instruct',
  'Qwen/Qwen2.5-VL-32B-Instruct',
  
  // Some economy models (but not all - Ministral works!)
  'mistralai/Devstral-Small-2505',
  'mistralai/Magistral-Small-2506'
  // Removed 'mistralai/Ministral-8B-Instruct-2410' - it actually works!
];

interface ModelSelectorProps {
  selectedModel: string;
  onModelChange: (modelId: string) => void;
  selectedOracles?: string[]; // Add oracle selection for compatibility checking
  toolSupportedOnly?: boolean; // When true, show only models that support tools/function calling
}

const ModelSelector: React.FC<ModelSelectorProps> = ({ selectedModel, onModelChange, selectedOracles = [], toolSupportedOnly = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [availableModels, setAvailableModels] = useState<ModelData[]>([]);
  const [modelCheckStatus, setModelCheckStatus] = useState<'idle' | 'checking' | 'done'>('idle');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: Event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch available models and sync with official mapping
  useEffect(() => {
    const fetchModels = async () => {
      try {
        setModelCheckStatus('checking');
        console.log('🔍 ModelSelector: Syncing with IO.NET API...');
        
        const response = await fetch('/api/models');
        const data = await response.json();
        
        console.log('📊 ModelSelector: API response:', {
          success: data.success,
          modelCount: data.models?.length,
          source: data.source
        });
        
        if (data.success && data.models && Array.isArray(data.models)) {
          // Convert API models to ModelData format
          const availableModels: ModelData[] = data.models
            .filter((model: any) => model.available)
            .map((model: any) => {
              const healthStatus = getModelHealth(model.id);
              
              return {
                id: model.id, // Use the actual API ID
                name: model.name,
                provider: model.provider,
                tier: model.tier,
                pricing: model.pricing,
                healthStatus: healthStatus === 'unknown' ? 'healthy' : healthStatus,
                apiId: model.id, // This is what gets sent to API
                displayName: model.displayName || model.name
              };
            })
            .sort((a: ModelData, b: ModelData) => {
              // Healthy models first
              if (a.healthStatus === 'healthy' && b.healthStatus !== 'healthy') return -1;
              if (b.healthStatus === 'healthy' && a.healthStatus !== 'healthy') return 1;
              
              // Then by tier (premium -> standard -> economy)
              const tierOrder = { premium: 0, standard: 1, economy: 2 };
              return tierOrder[a.tier as keyof typeof tierOrder] - tierOrder[b.tier as keyof typeof tierOrder];
            });
          
          console.log(`✅ Model processing complete:`, {
            totalModels: data.models.length,
            availableModels: availableModels.length,
            source: data.source,
            modelList: availableModels.map(m => `${m.displayName} (${m.tier})`)
          });
          
          setAvailableModels(availableModels);
          
          console.log(`✅ Model sync complete: ${availableModels.length}/${data.totalModels} models available`);
          console.log('🔍 Available models:', availableModels.map(m => `${m.displayName} (${m.apiId})`));
        } else {
          console.error('❌ Invalid API response format');
          setAvailableModels([]);
        }
      } catch (error) {
        console.error('❌ Error syncing models:', error);
        setAvailableModels([]);
      } finally {
        setModelCheckStatus('done');
      }
    };

    fetchModels();
  }, []);

  // Determine the set of models to display (optionally filter to tool-supported)
  const displayModels = useMemo(() => {
    if (!toolSupportedOnly) return availableModels;
    return availableModels.filter(m => !MODELS_WITHOUT_TOOL_SUPPORT.includes(m.apiId));
  }, [availableModels, toolSupportedOnly]);

  // Categorize models by tier
  const categorizedModels = useMemo(() => {
    const categories = {
      premium: [] as ModelData[],
      standard: [] as ModelData[],
      economy: [] as ModelData[]
    };

    displayModels.forEach(model => {
      categories[model.tier as keyof typeof categories].push(model);
    });

    console.log('📊 Model categories:', {
      premium: categories.premium.length,
      standard: categories.standard.length,
      economy: categories.economy.length
    });

    return categories;
  }, [displayModels]);

  // Helper functions
  const formatPrice = (pricing: { input: number; output: number }) => {
    const avg = (pricing.input + pricing.output) / 2;
    return `$${avg.toFixed(4)}`;
  };

  const getTierIcon = (tier: string) => {
    switch (tier) {
      case 'premium': return <Crown className="w-3 h-3 text-yellow-500" />;
      case 'standard': return <Star className="w-3 h-3 text-blue-500" />;
      default: return <DollarSign className="w-3 h-3 text-green-500" />;
    }
  };

  const getTierLabel = (tier: string) => {
    switch (tier) {
      case 'premium': return 'Premium';
      case 'standard': return 'Standard';
      default: return 'Economy';
    }
  };

  // Health status display helpers
  const getHealthIcon = (status?: 'healthy' | 'warning' | 'error' | 'unknown') => {
    switch (status) {
      case 'healthy': return <CheckCircle className="w-3 h-3 text-green-500" />;
      case 'warning': return <AlertTriangle className="w-3 h-3 text-yellow-500" />;
      case 'error': return <XCircle className="w-3 h-3 text-red-500" />;
      default: return <Clock className="w-3 h-3 text-gray-400" />;
    }
  };

  const getHealthTooltip = (status?: 'healthy' | 'warning' | 'error' | 'unknown') => {
    switch (status) {
      case 'healthy': return 'Model is responding well';
      case 'warning': return 'Model may have response issues';
      case 'error': return 'Model is not responding';
      default: return 'Model status unknown';
    }
  };

  const handleModelSelect = (model: ModelData) => {
    console.log('🎯 Model selected:', {
      displayName: model.displayName,
      apiId: model.apiId,
      tier: model.tier,
      health: model.healthStatus
    });
    
    // Send the API ID to the parent, but user sees display name
    onModelChange(model.apiId);
    setIsOpen(false);
    
    // Update health status
    updateModelHealth(model.apiId, true);
  };

  // Find selected model for display
  const selectedModelData = displayModels.find(model => 
    model.apiId === selectedModel || model.id === selectedModel
  );

  // Check if current model supports tools
  const currentModelSupportsTools = !MODELS_WITHOUT_TOOL_SUPPORT.includes(selectedModel);
  const hasOraclesSelected = selectedOracles.length > 0;
  const showToolWarning = hasOraclesSelected && !currentModelSupportsTools;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Tool Compatibility Warning */}
      {showToolWarning && (
        <div className="mb-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <div className="flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <div className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                Tool Compatibility Warning
              </div>
              <div className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                This model may not support oracle tools. Consider switching to a larger model for better tool compatibility.
              </div>
            </div>
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-left hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
        disabled={modelCheckStatus === 'checking'}
      >
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          {modelCheckStatus === 'checking' ? (
            <>
              <div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full" />
              <span className="text-gray-500 dark:text-gray-300">Syncing models...</span>
            </>
          ) : selectedModelData ? (
            <>
              <div className="flex items-center space-x-2">
                {getTierIcon(selectedModelData.tier)}
                {getHealthIcon(selectedModelData.healthStatus)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-900 dark:text-white truncate">
                  {selectedModelData.displayName}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-300 flex items-center space-x-2">
                  <span>{getTierLabel(selectedModelData.tier)}</span>
                  <span>•</span>
                  <span>{formatPrice(selectedModelData.pricing)}</span>
                </div>
              </div>
            </>
          ) : (
            <span className="text-gray-500 dark:text-gray-300">Select a model...</span>
          )}
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-400 dark:text-gray-300 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
          {modelCheckStatus === 'checking' ? (
            <div className="p-4 text-center">
              <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2" />
              <p className="text-sm text-gray-500 dark:text-gray-300">Syncing with official pricing...</p>
            </div>
          ) : (
            <>
              {(['premium', 'standard', 'economy'] as const).map(tier => {
                const models = categorizedModels[tier];
                if (models.length === 0) return null;

                return (
                  <div key={tier}>
                    <div className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                      <div className="flex items-center space-x-2">
                        {getTierIcon(tier)}
                        <span className="text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wide">
                          {getTierLabel(tier)} ({models.length})
                        </span>
                      </div>
                    </div>
                    {models.map((model) => (
                      <button
                        key={model.id}
                        onClick={() => handleModelSelect(model)}
                        className={`w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-700 ${
                          model.healthStatus === 'error' ? 'opacity-60' : ''
                        }`}
                        title={getHealthTooltip(model.healthStatus)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2">
                              <span className="font-medium text-sm text-gray-900 dark:text-white">{model.displayName}</span>
                              {getHealthIcon(model.healthStatus)}
                              {model.healthStatus === 'warning' && (
                                <span className="text-xs text-yellow-600 dark:text-yellow-400">May have issues</span>
                              )}
                              {/* Tool compatibility indicator */}
                              {MODELS_WITHOUT_TOOL_SUPPORT.includes(model.apiId) && (
                                <span className="text-xs text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20 px-1.5 py-0.5 rounded">
                                  No Tools
                                </span>
                              )}
                              {/* File compatibility indicators */}
                              {supportsFileUpload(model.apiId) && (
                                <div className="flex items-center space-x-1">
                                  {isVisionModel(model.apiId) && (
                                    <span className="text-xs text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20 px-1.5 py-0.5 rounded flex items-center">
                                      <Image className="w-3 h-3 mr-1" />
                                      Images
                                    </span>
                                  )}
                                  {isDocumentAnalysisModel(model.apiId) && (
                                    <span className="text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-1.5 py-0.5 rounded flex items-center">
                                      <FileText className="w-3 h-3 mr-1" />
                                      Docs
                                    </span>
                                  )}
                                  {isCodeAnalysisModel(model.apiId) && (
                                    <span className="text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-1.5 py-0.5 rounded flex items-center">
                                      <Code className="w-3 h-3 mr-1" />
                                      Code
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-300 mt-1">
                              {model.provider} • {formatPrice(model.pricing)} avg
                            </div>
                          </div>
                          {(model.apiId === selectedModel || model.id === selectedModel) && (
                            <Check className="w-4 h-4 text-blue-500" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                );
              })}
              
               <div className="p-3 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600">
                <div className="text-xs text-gray-500 dark:text-gray-300 text-center">
                  ✅ Synced with official Oraicle pricing • {displayModels.length}/{availableModels.length} shown
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ModelSelector; 