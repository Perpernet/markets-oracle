// Update the MODEL_PRICING in your completion API to match exactly
const MODEL_PRICING = {
  // DeepSeek Models (Premium)
  'deepseek-ai/DeepSeek-R1': { input: 0.41860, output: 1.49500 },
  'deepseek-ai/DeepSeek-R1-Distill-Llama-70B': { input: 0.15600, output: 0.45500 },
  'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B': { input: 0.08970, output: 0.13455 },
  
  // Mistral (Premium)
  'mistralai/Mistral-Large-Instruct': { input: 1.30000, output: 3.90000 },
  
  // Qwen Models (Standard)
  'Qwen/QwQ-32B': { input: 0.08970, output: 0.13455 },
  'Qwen/Qwen2.5-Coder-32B-Instruct': { input: 0.05980, output: 0.11960 },
  'Qwen/Qwen2.5-1.5B-Instruct': { input: 0.01495, output: 0.04485 },
  
  // Meta Llama (Standard)
  'meta-llama/Llama-3.3-70B-Instruct': { input: 0.07800, output: 0.19500 },
  
  // Microsoft (Economy)
  'microsoft/Ministral-8B-Instruct': { input: 0.06500, output: 0.06500 },
  'microsoft/Phi-4': { input: 0.05200, output: 0.09100 },
  'microsoft/Phi-3.5-mini-instruct': { input: 0.06500, output: 0.19500 },
  
  // Others (Economy)
  'databricks/dbrx-instruct': { input: 0.78000, output: 0.78000 },
  'netease-youdao/Confucius-o1-14B': { input: 0.01495, output: 0.04485 },
  'nvidia/AceMath-7B-Instruct': { input: 0.01300, output: 0.03900 },
  'neuralmagic/Llama-3.1-Nemotron-70B': { input: 0.07800, output: 0.19500 },
  'bespokelabs/Bespoke-Stratos-32B': { input: 0.01300, output: 0.03900 }
}; 