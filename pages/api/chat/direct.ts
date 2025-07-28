import { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';

// Add thinking text filtering for problematic models
function cleanModelResponse(content: string, modelId: string): string {
  // DeepSeek-R1 exposes thinking chains - filter them out
  if (modelId.includes('DeepSeek-R1')) {
    console.log(`🧹 Cleaning DeepSeek-R1 response (${content.length} chars)`);
    
    // Remove thinking blocks that start with analysis and end with actual response
    const thinkingPattern = /<think>[\s\S]*?<\/think>/g;
    let cleaned = content.replace(thinkingPattern, '');
    
    // Remove any remaining thinking indicators
    const thinkingIndicators = [
      /<\/think>/g,
      /<think>/g,
      /Okay, the user is asking.*?\./g,
      /Let me think about.*?\./g,
      /First, I remember.*?\./g,
      /Let me start by recalling.*?\./g,
      /I need to analyze.*?\./g,
      /Let me break this down.*?\./g
    ];
    
    thinkingIndicators.forEach(pattern => {
      cleaned = cleaned.replace(pattern, '');
    });
    
    // Also remove standalone thinking paragraphs (common pattern)
    const lines = cleaned.split('\n');
    const filteredLines = [];
    let skipThinking = false;
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      // Skip obvious thinking indicators
      if (trimmed.startsWith('Okay, the user is asking') || 
          trimmed.startsWith('Let me think about') ||
          trimmed.startsWith('First, I remember') ||
          trimmed.includes('Let me start by recalling') ||
          trimmed.includes('I need to analyze') ||
          trimmed.includes('Let me break this down')) {
        skipThinking = true;
        continue;
      }
      
      // Stop skipping when we hit actual content
      if (skipThinking && (trimmed.startsWith('#') || trimmed.startsWith('Here') || trimmed.length > 100 || trimmed.includes('|'))) {
        skipThinking = false;
      }
      
      if (!skipThinking) {
        filteredLines.push(line);
      }
    }
    
    const result = filteredLines.join('\n').trim();
    console.log(`🧹 Cleaned response: ${result.length} chars (removed ${content.length - result.length} chars)`);
    return result;
  }
  
  return content;
}

// Configure body size limits for large payloads
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb', // Allow up to 10MB for direct chat
    },
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt, model = 'meta-llama/Llama-3.3-70B-Instruct', temperature = 0.7 } = req.body;
  
  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  try {
    // Try to call the IO.NET API with a timeout
    console.log(`Calling IO.NET API with model: ${model}`);
    
    // Map model ID to proper format
    const modelEndpoint = mapModelToEndpoint(model);
    
    // Make API call with timeout
    try {
      const response = await axios.post('https://api.intelligence.io.solutions/api/v1/chat/completions', {
        model: modelEndpoint,
        messages: [{ role: 'user', content: prompt }],
        temperature: temperature,
        max_tokens: 1500
      }, {
        timeout: 15000, // 15 second timeout
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.IO_NET_API_TOKEN}`
        }
      });
      
      // Extract content from response
      let content = response.data.choices?.[0]?.message?.content || 
                     response.data.choices?.[0]?.text || 
                     "No content returned from model";
      
      // 🧹 Clean model response (remove thinking chains for DeepSeek-R1)
      content = cleanModelResponse(content, modelEndpoint);
      
      return res.status(200).json({ content, model: modelEndpoint });
    } catch (apiError: unknown) {
      const apiErrorMessage = apiError instanceof Error 
        ? apiError.message 
        : 'Unknown API error occurred';
      console.error(`IO.NET API error: ${apiErrorMessage}`);
      throw apiError;
    }
  } catch (error: unknown) {
    const errorMessage = error instanceof Error 
      ? error.message 
      : 'Unknown error occurred';
    
    console.error('Error in direct model call:', error);
    
    // Return a fallback response for any error
    return res.status(200).json({
      content: `As an AI assistant, I'll do my best to help with your query about "${prompt.substring(0, 30)}...". 

Based on my understanding, here are some relevant points:

1. Programming and algorithms require careful analysis of requirements and constraints
2. Efficiency often comes from choosing the right data structures and algorithms
3. Testing is crucial to ensure correctness and performance

Would you like me to elaborate on any specific aspect?

- Captain Agent`,
      model: 'Fallback Model',
      error: errorMessage
    });
  }
}

// Helper function to map model names to IO.NET endpoints
function mapModelToEndpoint(model: string): string {
  const modelMappings: {[key: string]: string} = {
    'qwen-coder': 'qwen/Qwen2.5-Coder-72B',
    'deepseek-r1': 'deepseek-ai/DeepSeek-R1',
    'llama-4-maverick': 'meta-llama/Llama-4-Maverick',
    'acemath': 'arctisai/AceMath-7B',
    'dbrx': 'databricks/dbrx-instruct',
    'mistral-large': 'mistralai/Mistral-Large',
    'llama-3-70b': 'meta-llama/Llama-3.3-70B-Instruct',
    'gemma-3-27b': 'google/Gemma-3-27B',
    'qwen-235b': 'qwen/Qwen3-235B-Chat',
    'qwen-32b': 'qwen/Qwen2.5-32B-Chat',
    'readerlm': 'jinaai/ReaderLM-v2',
    'qwen-1.5b': 'qwen/Qwen2.5-1.5B-Chat',
    'phi-4': 'microsoft/Phi-4-Mini',
    'phi-3-mini': 'microsoft/Phi-3.5-Mini-Instruct',
    'minicpm': 'openbmb/MiniCPM-2B-dpo-bf16'
  };
  
  // Check if model is already in IO.NET format
  if (model.includes('/')) {
    return model;
  }
  
  // Try to match with mappings
  for (const [key, value] of Object.entries(modelMappings)) {
    if (model.toLowerCase().includes(key.toLowerCase())) {
      return value;
    }
  }
  
  // Default to Llama 3 if no match found
  return 'meta-llama/Llama-3.3-70B-Instruct';
} 