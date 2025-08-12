// Load available models for the Captain Agent to use

// Sample model data structure
interface Model {
  id: string;
  name: string;
  provider: string;
  contextSize: number;
  specialties?: string[];
  strengths?: string[];
}

/**
 * Loads all available models that can be used by the Captain Agent
 */
export async function loadAvailableModels(): Promise<Model[]> {
  console.log("Loading models.ts");
  
  // In a production app, this would come from an API or database
  // For now, we'll hardcode a representative set of models
  const models: Model[] = [
    {
      id: "qwen-coder",
      name: "Qwen Coder",
      provider: "Qwen",
      contextSize: 128000,
      specialties: ["coding", "code-generation"],
      strengths: ["code-writing", "debugging", "code-explanation"]
    },
    {
      id: "deepseek-r1",
      name: "DeepSeek R1",
      provider: "DeepSeek",
      contextSize: 32768,
      specialties: ["reasoning", "problem-solving"],
      strengths: ["step-by-step reasoning", "mathematical-reasoning"]
    },
    {
      id: "llama-4-maverick",
      name: "Llama 4 Maverick",
      provider: "Meta",
      contextSize: 128000,
      specialties: ["general", "coding"],
      strengths: ["instruction-following", "reasoning", "code-generation"]
    },
    {
      id: "dbrx",
      name: "DBRX",
      provider: "Databricks",
      contextSize: 32768,
      specialties: ["data-science", "coding"],
      strengths: ["data-processing", "sql", "python"]
    },
    {
      id: "acemath",
      name: "AceMath",
      provider: "Arctis",
      contextSize: 16384,
      specialties: ["mathematics", "physics"],
      strengths: ["mathematical-reasoning", "equation-solving"]
    },
    {
      id: "llama-3-70b",
      name: "Llama 3 70B",
      provider: "Meta",
      contextSize: 8192,
      specialties: ["general", "reasoning"],
      strengths: ["task-solving", "reasoning"]
    },
    {
      id: "gemma-3-27b",
      name: "Gemma 3 27B",
      provider: "Google",
      contextSize: 32768,
      specialties: ["general", "instruction-following"],
      strengths: ["reasoning", "instruction-following"]
    },
    {
      id: "qwen-32b",
      name: "Qwen 32B",
      provider: "Qwen",
      contextSize: 8192,
      specialties: ["general"],
      strengths: ["task-solving", "reasoning"]
    },
    {
      id: "readerlm",
      name: "ReaderLM",
      provider: "JinaAI",
      contextSize: 32768,
      specialties: ["document-processing", "summarization"],
      strengths: ["text-understanding", "summarization"]
    },
    {
      id: "phi-4",
      name: "Phi-4",
      provider: "Microsoft",
      contextSize: 4096,
      specialties: ["general", "coding"],
      strengths: ["instruction-following", "code-generation"]
    },
    {
      id: "claude-3-5-sonnet",
      name: "Claude 3.5 Sonnet",
      provider: "Anthropic",
      contextSize: 200000,
      specialties: ["reasoning", "writing"],
      strengths: ["reasoning", "writing", "instruction-following"]
    },
    {
      id: "gpt-4o",
      name: "GPT-4o",
      provider: "OpenAI",
      contextSize: 128000,
      specialties: ["general"],
      strengths: ["instruction-following", "reasoning"]
    },
    {
      id: "pi",
      name: "Pi",
      provider: "Inflection",
      contextSize: 32768,
      specialties: ["conversation", "assistance"],
      strengths: ["helpfulness", "conversation"]
    },
    {
      id: "claude-3-opus",
      name: "Claude 3 Opus",
      provider: "Anthropic",
      contextSize: 200000,
      specialties: ["reasoning", "writing"],
      strengths: ["reasoning", "writing", "instruction-following"]
    },
    {
      id: "mistral-large",
      name: "Mistral Large",
      provider: "Mistral",
      contextSize: 32768,
      specialties: ["general"],
      strengths: ["reasoning", "instruction-following"]
    }
  ];
  
  console.log(`Models loaded: ${models.length}`);
  return models;
}