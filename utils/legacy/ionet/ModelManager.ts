interface IONetModel {
  id: string;
  object: string;
  created: number;
  owned_by: string;
  root: string | null;
  parent: string | null;
  max_model_len: number | null;
  permission: Array<{
    id: string;
    object: string;
    created: number;
    allow_create_engine: boolean;
    allow_sampling: boolean;
    allow_logprobs: boolean;
    allow_search_indices: boolean;
    allow_view: boolean;
    allow_fine_tuning: boolean;
    organization: string;
    group: string | null;
    is_blocking: boolean;
  }>;
}

interface ModelQuota {
  dailyChatQuota: string;
  dailyApiQuota: string;
  dailyEmbeddingsQuota: string;
  contextLength: string;
}

export class IONetModelManager {
  private static instance: IONetModelManager;
  private availableModels: IONetModel[] = [];
  private modelQuotas: Record<string, ModelQuota> = {};
  private lastFetch: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  constructor() {
    // Model quotas from the documentation
    this.modelQuotas = {
      'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '430,000 tk'
      },
      'deepseek-ai/DeepSeek-R1-Distill-Llama-70B': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '128,000 tk'
      },
      'Qwen/Qwen3-235B-A22B-FP8': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '8,000 tk'
      },
      'deepseek-ai/DeepSeek-R1': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '128,000 tk'
      },
      'Qwen/QwQ-32B': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '32,000 tk'
      },
      'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '128,000 tk'
      },
      'meta-llama/Llama-3.3-70B-Instruct': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '128,000 tk'
      },
      'databricks/dbrx-instruct': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '32,000 tk'
      },
      'neuralmagic/Llama-3.1-Nemotron-70B-Instruct-HF-FP8-dynamic': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '128,000 tk'
      },
      'microsoft/phi-4': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '16,000 tk'
      },
      'nvidia/AceMath-7B-Instruct': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '4,000 tk'
      },
      'google/gemma-3-27b-it': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '8,000 tk'
      },
      'mistralai/Mistral-Large-Instruct-2411': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '128,000 tk'
      },
      'watt-ai/watt-tool-70B': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '128,000 tk'
      },
      'SentientAGI/Dobby-Mini-Unhinged-Llama-3.1-8B': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '128,000 tk'
      },
      'tiiuae/Falcon3-10B-Instruct': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '32,000 tk'
      },
      'bespokelabs/Bespoke-Stratos-32B': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '32,000 tk'
      },
      'netease-youdao/Confucius-o1-14B': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '32,000 tk'
      },
      'CohereForAI/aya-expanse-32b': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '8,000 tk'
      },
      'Qwen/Qwen2.5-Coder-32B-Instruct': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '32,000 tk'
      },
      'NovaSky-AI/Sky-T1-32B-Preview': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '32,000 tk'
      },
      'THUDM/glm-4-9b-chat': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '128,000 tk'
      },
      'mistralai/Ministral-8B-Instruct-2410': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '32,000 tk'
      },
      'jinaai/ReaderLM-v2': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '512,000 tk'
      },
      'openbmb/MiniCPM3-4B': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '32,000 tk'
      },
      'Qwen/Qwen2.5-1.5B-Instruct': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '32,000 tk'
      },
      'ibm-granite/granite-3.1-8b-instruct': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '128,000 tk'
      },
      'ozone-ai/0x-lite': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '32,000 tk'
      },
      'microsoft/Phi-3.5-mini-instruct': {
        dailyChatQuota: '1,000,000 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '128,000 tk'
      },
      'meta-llama/Llama-3.2-90B-Vision-Instruct': {
        dailyChatQuota: '0 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: '16,000 tk'
      },
      'Qwen/Qwen2-VL-7B-Instruct': {
        dailyChatQuota: '0 tk',
        dailyApiQuota: '500,000 tk',
        dailyEmbeddingsQuota: 'N/A',
        contextLength: 'N/A'
      }
    };
  }

  static getInstance(): IONetModelManager {
    if (!IONetModelManager.instance) {
      IONetModelManager.instance = new IONetModelManager();
    }
    return IONetModelManager.instance;
  }

  async fetchAvailableModels(): Promise<IONetModel[]> {
    try {
      // Check cache first
      const now = Date.now();
      if (this.availableModels.length > 0 && now - this.lastFetch < this.CACHE_DURATION) {
        console.log('📋 Using cached model list');
        return this.availableModels;
      }

      console.log('🔄 Fetching Oraicle AI model catalog...');
      
      // Fetch from backend service (hiding actual provider)
      const response = await fetch('https://api.intelligence.io.solutions/api/v1/models', {
        headers: {
          'Authorization': `Bearer ${process.env.IO_NET_API_TOKEN}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        this.availableModels = data.data;
        this.lastFetch = now;
        console.log(`✅ Oraicle AI catalog updated: ${this.availableModels.length} models available`);
        return this.availableModels;
      } else {
        console.warn('⚠️ Oraicle AI catalog service unavailable, using fallback models');
        throw new Error('Service unavailable');
      }
    } catch (error) {
      console.warn('⚠️ Using fallback Oraicle AI models');
      
      // Return fallback list if API fails
      const fallbackModels: IONetModel[] = Object.keys(this.modelQuotas).map(id => ({
        id,
        object: 'model',
        created: Date.now(),
        owned_by: 'io-intelligence',
        root: null,
        parent: null,
        max_model_len: null,
        permission: [{
          id: `modelperm-${id.replace(/[^a-zA-Z0-9]/g, '')}`,
          object: 'model_permission',
          created: Date.now(),
          allow_create_engine: false,
          allow_sampling: true,
          allow_logprobs: true,
          allow_search_indices: false,
          allow_view: true,
          allow_fine_tuning: false,
          organization: '*',
          group: null,
          is_blocking: false
        }]
      }));
      
      console.log('📋 Using fallback model list');
      return fallbackModels;
    }
  }

  async validateModel(modelId: string): Promise<boolean> {
    const models = await this.fetchAvailableModels();
    return models.some(model => model.id === modelId);
  }

  async getModelQuota(modelId: string): Promise<ModelQuota | null> {
    return this.modelQuotas[modelId] || null;
  }

  async getBestModelForIntent(intent: string, maxTokens: number = 1000): Promise<string> {
    const models = await this.fetchAvailableModels();
    
    // Smart model selection based on intent and context length
    const modelPreferences = {
      'simple': ['microsoft/Phi-3.5-mini-instruct', 'Qwen/Qwen2.5-1.5B-Instruct'],
      'realtime': ['meta-llama/Llama-3.3-70B-Instruct', 'deepseek-ai/DeepSeek-R1'],
      'analytical': ['deepseek-ai/DeepSeek-R1', 'meta-llama/Llama-3.3-70B-Instruct'],
      'creative': ['microsoft/phi-4', 'Qwen/Qwen2.5-Coder-32B-Instruct'],
      'knowledge': ['Qwen/Qwen2.5-Coder-32B-Instruct', 'meta-llama/Llama-3.3-70B-Instruct'],
      'problem': ['meta-llama/Llama-3.3-70B-Instruct', 'deepseek-ai/DeepSeek-R1'],
      'general': ['microsoft/Phi-3.5-mini-instruct', 'microsoft/phi-4']
    };

    const preferred = modelPreferences[intent as keyof typeof modelPreferences] || modelPreferences['general'];
    
    // Return first available preferred model
    for (const modelId of preferred) {
      if (models.some(m => m.id === modelId)) {
        const quota = this.modelQuotas[modelId];
        if (quota && quota.dailyApiQuota !== '0 tk') {
          console.log(`🎯 Selected model for ${intent}: ${modelId}`);
          return modelId;
        }
      }
    }
    
    // Fallback to first available model with API quota
    const fallback = models.find(m => {
      const quota = this.modelQuotas[m.id];
      return quota && quota.dailyApiQuota !== '0 tk';
    });
    
    return fallback?.id || 'meta-llama/Llama-3.3-70B-Instruct';
  }

  async logModelUsage(): Promise<void> {
    const models = await this.fetchAvailableModels();
    console.log('\n📊 Oraicle AI Model Summary:');
    console.log(`📝 Total Available Models: ${models.length}`);
    
    const withQuota = models.filter(m => {
      const quota = this.modelQuotas[m.id];
      return quota && quota.dailyApiQuota !== '0 tk';
    });
    
    console.log(`✅ Models with API access: ${withQuota.length}`);
    console.log(`🚫 Models without API access: ${models.length - withQuota.length}`);
    
    // Log top models by context length
    const topModels = withQuota
      .map(m => ({
        id: m.id,
        contextLength: parseInt(this.modelQuotas[m.id]?.contextLength?.replace(/[^\d]/g, '') || '0')
      }))
      .sort((a, b) => b.contextLength - a.contextLength)
      .slice(0, 5);
      
    console.log('\n🏆 Top Models by Context Length:');
    topModels.forEach((model, i) => {
      console.log(`${i + 1}. ${model.id} (${model.contextLength.toLocaleString()} tokens)`);
    });
  }
}

export const modelManager = IONetModelManager.getInstance(); 