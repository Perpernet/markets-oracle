import { NextApiRequest, NextApiResponse } from 'next';

// Dynamic pricing tiers based on model characteristics
function determineTier(modelId: string): 'premium' | 'standard' | 'economy' {
  const lowerId = modelId.toLowerCase();
  
  // Premium models (high-end, large models)
  if (lowerId.includes('deepseek-r1') || 
      lowerId.includes('mistral-large') || 
      lowerId.includes('llama-3.1-405b') ||
      lowerId.includes('qwen3-235b') ||
      lowerId.includes('hermes-3-llama-3.1-405b')) {
    return 'premium';
  }
  
  // Economy models (small, fast models)
  if (lowerId.includes('phi-') || 
      lowerId.includes('llama-3.1-8b') ||
      lowerId.includes('qwen2.5-1.5b') ||
      lowerId.includes('minicpm')) {
    return 'economy';
  }
  
  // Standard models (everything else)
  return 'standard';
}

// Estimate pricing based on model characteristics
function estimatePricing(modelId: string): { input: number; output: number } {
  const lowerId = modelId.toLowerCase();
  
  // Premium pricing
  if (lowerId.includes('deepseek-r1')) {
    return { input: 0.41860, output: 1.49500 };
  }
  if (lowerId.includes('mistral-large')) {
    return { input: 1.30000, output: 3.90000 };
  }
  if (lowerId.includes('llama-3.1-405b')) {
    return { input: 0.002, output: 0.002 };
  }
  
  // Economy pricing
  if (lowerId.includes('phi-')) {
    return { input: 0.0001, output: 0.0002 };
  }
  if (lowerId.includes('llama-3.1-8b')) {
    return { input: 0.00006, output: 0.00006 };
  }
  
  // Standard pricing (default)
  return { input: 0.0005, output: 0.0005 };
}

// Make sure this is a default export function - this is critical for Next.js
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    console.log('🔍 Models API: Fetching ALL available models from IO.NET...');
    
    // Fetch ALL models from IO.NET API
    let ioNetModels: any[] = [];
    try {
      // Check for API token before making the request
      if (!process.env.IO_NET_API_TOKEN) {
        throw new Error('IO_NET_API_TOKEN is not set');
      }

      const response = await fetch('https://api.intelligence.io.solutions/api/v1/models', {
        headers: {
          'Authorization': `Bearer ${process.env.IO_NET_API_TOKEN}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        ioNetModels = data.data || [];
        console.log(`✅ IO.NET API: Found ${ioNetModels.length} models`);
      } else {
        console.warn('⚠️ IO.NET API unavailable, using fallback models');
      }
    } catch (error) {
      console.warn('⚠️ IO.NET API error, using fallback models:', error);
    }

    // Process ALL models from IO.NET
    const models = ioNetModels
      .filter((model: any) => {
        // Filter out non-chat models
        const lowerId = model.id.toLowerCase();
        return !lowerId.includes('embedding') && 
               !lowerId.includes('whisper') && 
               !lowerId.includes('tts') &&
               !lowerId.includes('vision') &&
               !lowerId.includes('text-to-speech');
      })
      .map((model: any) => {
        const tier = determineTier(model.id);
        const pricing = estimatePricing(model.id);
        const displayName = model.id.split('/').pop()?.replace(/-/g, ' ') || model.id;
        
        return {
          id: model.id,
          name: displayName,
          provider: model.id.split('/')[0],
          tier: tier,
          pricing: pricing,
          available: true, // All IO.NET models are available
          displayName: displayName,
          maxTokens: model.max_model_len || 128000,
          contextWindow: model.max_model_len || 128000
        };
      })
      .sort((a, b) => {
        // Sort by tier (premium -> standard -> economy)
        const tierOrder = { premium: 0, standard: 1, economy: 2 };
        const tierDiff = tierOrder[a.tier as keyof typeof tierOrder] - tierOrder[b.tier as keyof typeof tierOrder];
        
        if (tierDiff !== 0) return tierDiff;
        
        // Then by name
        return a.displayName.localeCompare(b.displayName);
      });

    console.log(`📊 Models API: Returning ${models.length} models (ALL available)`);
    console.log(`🎯 Model breakdown:`, {
      premium: models.filter(m => m.tier === 'premium').length,
      standard: models.filter(m => m.tier === 'standard').length,
      economy: models.filter(m => m.tier === 'economy').length
    });

    // Return ALL models
    return res.status(200).json({
      success: true,
      models: models,
      source: ioNetModels.length > 0 ? 'io-net-api' : 'fallback',
      totalModels: models.length,
      availableModels: models.length
    });

  } catch (error) {
    console.error('❌ Models API error:', error);
    
    // Return comprehensive fallback models on error
    return res.status(200).json({
      success: true,
      models: [
        { id: 'deepseek-ai/DeepSeek-R1', name: 'DeepSeek-R1', provider: 'DeepSeek', tier: 'premium', available: true },
        { id: 'meta-llama/Llama-3.3-70B-Instruct', name: 'Llama-3.3-70B-Instruct', provider: 'Meta', tier: 'standard', available: true },
        { id: 'mistralai/Mistral-Large-Instruct-2411', name: 'Mistral-Large-Instruct', provider: 'Mistral', tier: 'premium', available: true },
        { id: 'Qwen/Qwen2.5-Coder-32B-Instruct', name: 'Qwen2.5-Coder-32B-Instruct', provider: 'Qwen', tier: 'standard', available: true },
        { id: 'microsoft/phi-4', name: 'Microsoft Phi-4', provider: 'Microsoft', tier: 'economy', available: true }
      ],
      source: 'fallback-error',
      totalModels: 5,
      availableModels: 5
    });
  }
} 