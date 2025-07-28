// Model Capabilities Database - Industry Standards
// Identifies which models support file uploads and their capabilities

interface ModelCapabilities {
  modelId: string;
  supportsFiles: boolean;
  maxFileSize: number; // in MB (industry standard: 512MB for PDFs, 20MB for images)
  maxFilesPerRequest: number; // industry standard: 10 files
  supportedFileTypes: {
    documents: boolean;
    images: boolean;
    code: boolean;
  };
  processingTimeout: number; // in seconds
  notes?: string;
}

// OpenAI-style file size limits
const OPENAI_LIMITS = {
  PDF: 512, // 512MB (OpenAI's limit)
  IMAGE: 20, // 20MB (OpenAI's limit)
  TEXT: 100, // 100MB (OpenAI's limit)
  MAX_FILES: 10, // OpenAI's limit
  TIMEOUT: 30, // 30 seconds
};

// Models that support file uploads with industry standards
export const FILE_COMPATIBLE_MODELS: ModelCapabilities[] = [
  // Vision Models (Image Analysis) - OpenAI GPT-4V style
  {
    modelId: 'meta-llama/Llama-3.2-90B-Vision-Instruct',
    supportsFiles: true,
    supportedFileTypes: {
      documents: false,
      images: true,
      code: false,
    },
    maxFileSize: OPENAI_LIMITS.IMAGE,
    maxFilesPerRequest: OPENAI_LIMITS.MAX_FILES,
    processingTimeout: OPENAI_LIMITS.TIMEOUT,
    notes: 'Primary vision model, OpenAI GPT-4V equivalent for image analysis'
  },
  {
    modelId: 'Qwen/Qwen2.5-VL-32B-Instruct',
    supportsFiles: true,
    supportedFileTypes: {
      documents: false,
      images: true,
      code: false,
    },
    maxFileSize: OPENAI_LIMITS.IMAGE,
    maxFilesPerRequest: OPENAI_LIMITS.MAX_FILES,
    processingTimeout: OPENAI_LIMITS.TIMEOUT,
    notes: 'Qwen vision model, OpenAI GPT-4V alternative'
  },

  // Document Analysis Models (PDF, Text files) - OpenAI GPT-4 style
  {
    modelId: 'deepseek-ai/DeepSeek-R1-0528',
    supportsFiles: true,
    supportedFileTypes: {
      documents: true,
      images: false,
      code: true,
    },
    maxFileSize: OPENAI_LIMITS.PDF,
    maxFilesPerRequest: OPENAI_LIMITS.MAX_FILES,
    processingTimeout: OPENAI_LIMITS.TIMEOUT,
    notes: 'OpenAI GPT-4 equivalent for document and code analysis'
  },
  {
    modelId: 'deepseek-ai/DeepSeek-R1-Distill-Llama-70B',
    supportsFiles: true,
    supportedFileTypes: {
      documents: true,
      images: false,
      code: true,
    },
    maxFileSize: OPENAI_LIMITS.PDF,
    maxFilesPerRequest: OPENAI_LIMITS.MAX_FILES,
    processingTimeout: OPENAI_LIMITS.TIMEOUT,
    notes: 'OpenAI GPT-4 alternative for document analysis'
  },
  {
    modelId: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
    supportsFiles: true,
    supportedFileTypes: {
      documents: true,
      images: false,
      code: true,
    },
    maxFileSize: OPENAI_LIMITS.PDF,
    maxFilesPerRequest: OPENAI_LIMITS.MAX_FILES,
    processingTimeout: OPENAI_LIMITS.TIMEOUT,
    notes: 'Efficient OpenAI GPT-4 alternative'
  },

  // Large Language Models with File Support - OpenAI GPT-3.5 style
  {
    modelId: 'mistralai/Mistral-Large-Instruct-2411',
    supportsFiles: true,
    supportedFileTypes: {
      documents: true,
      images: false,
      code: true,
    },
    maxFileSize: OPENAI_LIMITS.PDF,
    maxFilesPerRequest: OPENAI_LIMITS.MAX_FILES,
    processingTimeout: OPENAI_LIMITS.TIMEOUT,
    notes: 'OpenAI GPT-3.5 Turbo equivalent for document processing'
  },
  {
    modelId: 'Qwen/Qwen3-235B-A22B-FP8',
    supportsFiles: true,
    supportedFileTypes: {
      documents: true,
      images: false,
      code: true,
    },
    maxFileSize: OPENAI_LIMITS.PDF,
    maxFilesPerRequest: OPENAI_LIMITS.MAX_FILES,
    processingTimeout: OPENAI_LIMITS.TIMEOUT,
    notes: 'Large model with OpenAI GPT-4 level document processing'
  },
  {
    modelId: 'meta-llama/Llama-3.3-70B-Instruct',
    supportsFiles: true,
    supportedFileTypes: {
      documents: true,
      images: false,
      code: true,
    },
    maxFileSize: OPENAI_LIMITS.PDF,
    maxFilesPerRequest: OPENAI_LIMITS.MAX_FILES,
    processingTimeout: OPENAI_LIMITS.TIMEOUT,
    notes: 'OpenAI GPT-3.5 Turbo alternative for document analysis'
  },
  {
    modelId: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
    supportsFiles: true,
    supportedFileTypes: {
      documents: true,
      images: false,
      code: true,
    },
    maxFileSize: OPENAI_LIMITS.PDF,
    maxFilesPerRequest: OPENAI_LIMITS.MAX_FILES,
    processingTimeout: OPENAI_LIMITS.TIMEOUT,
    notes: 'Efficient OpenAI GPT-3.5 Turbo alternative'
  },

  // Standard Models with Basic File Support - OpenAI GPT-3 style
  {
    modelId: 'google/gemma-3-27b-it',
    supportsFiles: true,
    supportedFileTypes: {
      documents: true,
      images: false,
      code: true,
    },
    maxFileSize: OPENAI_LIMITS.TEXT,
    maxFilesPerRequest: 5, // Reduced for smaller model
    processingTimeout: 20, // Faster processing for smaller model
    notes: 'OpenAI GPT-3 equivalent for text analysis'
  },
  {
    modelId: 'CohereForAI/aya-expanse-32b',
    supportsFiles: true,
    supportedFileTypes: {
      documents: true,
      images: false,
      code: true,
    },
    maxFileSize: OPENAI_LIMITS.TEXT,
    maxFilesPerRequest: 5,
    processingTimeout: 20,
    notes: 'OpenAI GPT-3 alternative for text analysis'
  },
  {
    modelId: 'bespokelabs/Bespoke-Stratos-32B',
    supportsFiles: true,
    supportedFileTypes: {
      documents: true,
      images: false,
      code: true,
    },
    maxFileSize: OPENAI_LIMITS.TEXT,
    maxFilesPerRequest: 5,
    processingTimeout: 20,
    notes: 'Specialized OpenAI GPT-3 alternative for document analysis'
  },
];

// Models that DON'T support file uploads
export const FILE_INCOMPATIBLE_MODELS: string[] = [
  // Small models (usually < 7B parameters)
  'microsoft/phi-4',
  'openbmb/MiniCPM3-4B',
  'ibm-granite/granite-3.1-8b-instruct',
  'THUDM/glm-4-9b-chat',
  'nvidia/AceMath-7B-Instruct',
  
  // Economy models without file support
  'mistralai/Devstral-Small-2505',
  'mistralai/Magistral-Small-2506',
  'mistralai/Ministral-8B-Instruct-2410'
];

// Utility functions
export function getModelCapabilities(modelId: string): ModelCapabilities | null {
  return FILE_COMPATIBLE_MODELS.find(model => model.modelId === modelId) || null;
}

export function supportsFileUpload(modelId: string): boolean {
  return FILE_COMPATIBLE_MODELS.some(model => model.modelId === modelId);
}

export function getSupportedFileTypes(modelId: string): string[] {
  const capabilities = getModelCapabilities(modelId);
  if (!capabilities) return [];
  
  const types: string[] = [];
  
  if (capabilities.supportedFileTypes.images) {
    types.push('image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml', 'image/bmp', 'image/tiff');
  }
  
  if (capabilities.supportedFileTypes.documents) {
    types.push('application/pdf', 'text/plain', 'text/markdown', 'text/csv', 'application/json', 'text/xml');
  }
  
  if (capabilities.supportedFileTypes.code) {
    types.push('text/plain', 'text/markdown', 'application/json', 'text/xml');
  }
  
  // Remove duplicates
  return [...new Set(types)];
}

export function getMaxFileSize(modelId: string): number {
  const capabilities = getModelCapabilities(modelId);
  return capabilities?.maxFileSize || 0;
}

export function getMaxFilesPerRequest(modelId: string): number {
  const capabilities = getModelCapabilities(modelId);
  return capabilities?.maxFilesPerRequest || 0;
}

export function isVisionModel(modelId: string): boolean {
  const capabilities = getModelCapabilities(modelId);
  return capabilities?.supportedFileTypes.images || false;
}

export function isDocumentAnalysisModel(modelId: string): boolean {
  const capabilities = getModelCapabilities(modelId);
  return capabilities?.supportedFileTypes.documents || false;
}

export function isCodeAnalysisModel(modelId: string): boolean {
  const capabilities = getModelCapabilities(modelId);
  return capabilities?.supportedFileTypes.code || false;
}

// File type validation
export function validateFileType(file: File, modelId: string): { valid: boolean; error?: string } {
  const capabilities = getModelCapabilities(modelId);
  if (!capabilities) {
    return { valid: false, error: 'Model does not support file uploads' };
  }

  if (!capabilities.supportedFileTypes.documents && !capabilities.supportedFileTypes.images && !capabilities.supportedFileTypes.code) {
    return { valid: false, error: 'Model does not support any file types' };
  }

  // Check file size first
  if (file.size > capabilities.maxFileSize * 1024 * 1024) {
    return { 
      valid: false, 
      error: `File too large. Maximum size: ${capabilities.maxFileSize}MB` 
    };
  }

  // Get file extension for fallback validation
  const fileExtension = file.name.split('.').pop()?.toLowerCase();
  const isPDFByExtension = fileExtension === 'pdf';
  const isPDFByType = file.type === 'application/pdf';

  // Special handling for PDF files
  if (isPDFByType || isPDFByExtension) {
    if (capabilities.supportedFileTypes.documents) {
      return { valid: true };
    } else {
      return { valid: false, error: 'Model does not support PDF documents' };
    }
  }

  // Handle images
  if (file.type.startsWith('image/')) {
    if (capabilities.supportedFileTypes.images) {
      return { valid: true };
    } else {
      return { valid: false, error: 'Model does not support images' };
    }
  }

  // Handle text-based files
  if (file.type.startsWith('text/') || 
      file.type === 'application/json' || 
      file.type === 'application/xml' ||
      file.type === 'text/csv') {
    if (capabilities.supportedFileTypes.documents || capabilities.supportedFileTypes.code) {
      return { valid: true };
    } else {
      return { valid: false, error: 'Model does not support text documents' };
    }
  }

  // Fallback for files with no MIME type or unrecognized types
  if (!file.type || file.type === '') {
    // Try to determine type by extension
    if (isPDFByExtension && capabilities.supportedFileTypes.documents) {
      return { valid: true };
    }
    if (['txt', 'md', 'csv', 'json', 'xml'].includes(fileExtension || '') && 
        (capabilities.supportedFileTypes.documents || capabilities.supportedFileTypes.code)) {
      return { valid: true };
    }
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExtension || '') && 
        capabilities.supportedFileTypes.images) {
      return { valid: true };
    }
  }

  return { valid: false, error: 'Unsupported file type' };
}

// Get model recommendations based on file type
export function getRecommendedModels(fileType: string): ModelCapabilities[] {
  return FILE_COMPATIBLE_MODELS.filter(model => 
    model.supportedFileTypes.documents || model.supportedFileTypes.images || model.supportedFileTypes.code
  ).sort((a, b) => {
    // Prioritize vision models for images
    if (fileType.startsWith('image/')) {
      if (a.supportedFileTypes.images && !b.supportedFileTypes.images) return -1;
      if (!a.supportedFileTypes.images && b.supportedFileTypes.images) return 1;
    }
    // Prioritize larger models for better analysis
    return b.maxFileSize - a.maxFileSize;
  });
} 