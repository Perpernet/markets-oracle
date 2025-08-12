import { NextApiRequest, NextApiResponse } from 'next';
import { getTokenLimitsForModel } from '../../../utils/modelTokenLimits';
import { universalFileProcessor } from '../../../utils/universalFileProcessor';
import { getTokenManager } from '../../../utils/tokenManager';
import { detectAndSelectOracles } from '../../../utils/oracles';
import { translateForOracleTriggering } from '../../../utils/translationService';

// ===== Lightweight Session Memory (in-process) =====
type OracleLink = { title: string; url: string; description?: string };
type LastOracleSummary = {
  type: 'web-oracle' | 'weather-oracle' | 'stock-oracle';
  query: string;
  timestamp: number;
  lang?: string;
  sites?: string[];
  topLinks?: OracleLink[];
  summaryText?: string;
};

type SessionState = {
  createdAt: number;
  updatedAt: number;
  detectedLanguage?: string;
  userPrefs?: any;
  lastOracles?: LastOracleSummary[];
  lastUploadedFiles?: any[];
};

declare global {
  // eslint-disable-next-line no-var
  var __ORAICLE_SESSION_STORE__: Map<string, SessionState> | undefined;
}

const SESSION_TTL_MS = 60 * 60 * 1000; // 60 minutes
const store: Map<string, SessionState> = global.__ORAICLE_SESSION_STORE__ || new Map();
global.__ORAICLE_SESSION_STORE__ = store;

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  header.split(';').forEach((part) => {
    const [k, ...rest] = part.trim().split('=');
    if (!k) return;
    out[k] = decodeURIComponent(rest.join('='));
  });
  return out;
}

function generateId(): string {
  return 'sess_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function getOrCreateSession(req: NextApiRequest, res: NextApiResponse): { id: string; state: SessionState } {
  const cookies = parseCookies(req.headers.cookie);
  let id = cookies['oraicle_session_id'];
  if (!id) {
    id = generateId();
    res.setHeader('Set-Cookie', `oraicle_session_id=${encodeURIComponent(id)}; Path=/; HttpOnly; SameSite=Lax`);
  }
  let state = store.get(id);
  if (!state || Date.now() - state.updatedAt > SESSION_TTL_MS) {
    state = { createdAt: Date.now(), updatedAt: Date.now(), lastOracles: [] };
    store.set(id, state);
  }
  return { id, state };
}

function buildOracleSummaryText(last: LastOracleSummary): string {
  if (last.type === 'web-oracle' && last.topLinks && last.topLinks.length > 0) {
    const lines = last.topLinks.slice(0, 5).map((l, i) => `${i + 1}. ${l.title}\n   ${l.description ? String(l.description).slice(0, 180) + '…' : ''}\n   Source: ${l.url}`);
    return `\nLast web search (lang: ${last.lang || 'n/a'}, sites: ${(last.sites || []).join(', ') || 'any'}) for: "${last.query}"\n${lines.join('\n')}`;
  }
  return '';
}

function buildSessionMemoryBlock(state: SessionState): string {
  const parts: string[] = [];
  if (state.detectedLanguage) parts.push(`Detected language: ${state.detectedLanguage}`);
  if (state.userPrefs) {
    try {
      const { detectionConfigs, restrictedSiteLanguage } = state.userPrefs;
      parts.push(`User prefs: detection=${JSON.stringify(detectionConfigs || {})}, siteLang=${JSON.stringify(restrictedSiteLanguage || {})}`);
    } catch {}
  }
  const recent = (state.lastOracles || []).filter(o => Date.now() - o.timestamp < SESSION_TTL_MS);
  if (recent.length > 0) {
    parts.push('Recent oracle summaries:');
    recent.forEach(o => {
      const text = o.summaryText || buildOracleSummaryText(o);
      if (text.trim()) parts.push(text);
    });
  }
  if (parts.length === 0) return '';
  return `\n\n🧠 SESSION MEMORY (sticky, recent)\n${parts.join('\n')}`;
}

// Global error handler for unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Promise Rejection:', reason);
  console.error('🔍 Promise:', promise);
  // Don't exit the process, just log the error
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  // Don't exit the process, just log the error
});

// Configure body size limits for file uploads
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '50mb', // Allow up to 50MB for file uploads
    },
  },
};

// 💰 REAL IO.NET MODEL PRICING (per 1K tokens)
const MODEL_PRICING: { [key: string]: { input: number; output: number } } = {
  // Vision Models (Premium Pricing)
  // Updated: switch to Qwen Vision as primary
  'Qwen/Qwen2.5-VL-32B-Instruct': { input: 0.0009, output: 0.0009 },
  
  // Llama Models
  'meta-llama/Llama-3.3-70B-Instruct': { input: 0.0005, output: 0.0005 },
  'meta-llama/Llama-3.1-405B-Instruct': { input: 0.002, output: 0.002 },
  'meta-llama/Llama-3.1-70B-Instruct': { input: 0.00052, output: 0.00052 },
  'meta-llama/Llama-3.1-8B-Instruct': { input: 0.00006, output: 0.00006 },
  
  // DeepSeek Models
  'deepseek-ai/DeepSeek-R1': { input: 0.0012, output: 0.0018 },
  'deepseek-ai/DeepSeek-V3': { input: 0.00027, output: 0.0011 },
  
  // Microsoft Models
  'microsoft/phi-4': { input: 0.0002, output: 0.0006 },
  'microsoft/Phi-3.5-mini-instruct': { input: 0.0001, output: 0.0002 },
  
  // Qwen Models
  'Qwen/Qwen2.5-Coder-32B-Instruct': { input: 0.0006, output: 0.0012 },
  'Qwen/Qwen2.5-72B-Instruct': { input: 0.0009, output: 0.0009 },
  
  // Nous Research
  'NousResearch/Hermes-3-Llama-3.1-405B': { input: 0.002, output: 0.002 },
  
  // Default fallback
  'default': { input: 0.0005, output: 0.0005 }
};

const SERVICE_PRICING = {
  'web-oracle': 0.003,
  'brave-web': 0.003,
  'brave-news': 0.003,
};

function getModelPricing(modelId: string) {
  return MODEL_PRICING[modelId] || MODEL_PRICING['default'];
}

function calculateCost(inputTokens: number, outputTokens: number, modelId: string) {
  const pricing = getModelPricing(modelId);
  const inputCost = (inputTokens / 1000) * pricing.input;
  const outputCost = (outputTokens / 1000) * pricing.output;
  const totalCost = inputCost + outputCost;
  
  return {
    inputCost: Math.round(inputCost * 1000000) / 1000000, // 6 decimal places
    outputCost: Math.round(outputCost * 1000000) / 1000000,
    totalCost: Math.round(totalCost * 1000000) / 1000000,
    pricing: pricing // Include pricing info
  };
}



/**
 * Extract relevant keywords from user message
 */
function extractKeywords(message: string): string[] {
  const keywords = [];
  const lowerMessage = message.toLowerCase();
  
  // Common tourism-related keywords
  const tourismKeywords = [
    'tourist', 'tourism', 'visit', 'travel', 'vacation', 'holiday',
    'attraction', 'museum', 'beach', 'restaurant', 'hotel', 'accommodation',
    'transport', 'bus', 'train', 'airport', 'port', 'ferry',
    'information', 'guide', 'map', 'booking', 'reservation',
    'price', 'cost', 'fee', 'tax', 'payment', 'money',
    'weather', 'climate', 'season', 'summer', 'winter', 'spring', 'autumn',
    'culture', 'history', 'heritage', 'tradition', 'local', 'food', 'cuisine'
  ];
  
  // Check for tourism keywords
  for (const keyword of tourismKeywords) {
    if (lowerMessage.includes(keyword)) {
      keywords.push(keyword);
    }
  }
  
  // Extract location-specific keywords (universal approach)
  const locationKeywords = ['city', 'town', 'village', 'country', 'region', 'area'];
  for (const location of locationKeywords) {
    if (lowerMessage.includes(location)) {
      keywords.push(location);
    }
  }
  
  // Extract question words
  const questionWords = ['what', 'where', 'when', 'how', 'why', 'which', 'who'];
  for (const word of questionWords) {
    if (lowerMessage.includes(word)) {
      keywords.push(word);
    }
  }
  
  return keywords.slice(0, 5); // Limit to 5 most relevant keywords
}

// Helper function to map model names to IO.NET endpoints
function mapModelToEndpoint(model: string): string {
  console.log(`🔍 mapModelToEndpoint called with: '${model}'`);
  
  // ✅ CORRECT: Use actual Oraicle API models from https://api.oraicle.me/v1/models
  const modelMappings: {[key: string]: string} = {
    // Meta Llama Models (FIXED - Using correct Oraicle API model ID)
    'llama-4-maverick': 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8', // Correct: Oraicle API supports this
    'llama-3-70b': 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8', // Correct: Oraicle API supports this
    'llama-3.3': 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8', // Correct: Oraicle API supports this
    'llama': 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8', // Correct: Oraicle API supports this
  'llama-vision': 'Qwen/Qwen2.5-VL-32B-Instruct',
    
    // DeepSeek Models (CORRECTED)
    'deepseek-r1': 'meta-llama/Llama-3.3-70B-Instruct', // Correct: Oraicle API supports this
    'deepseek-r1-base': 'deepseek-ai/DeepSeek-R1',
    'deepseek-distill-llama': 'deepseek-ai/DeepSeek-R1-Distill-Llama-70B',
    'deepseek-distill-qwen': 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
    
    // Qwen Models (CORRECTED)
    'qwen-thinking': 'Qwen/Qwen3-235B-A22B-FP8',
    'qwen-vision': 'Qwen/Qwen2.5-VL-32B-Instruct',
    'qwen-235b': 'Qwen/Qwen3-235B-A22B-FP8',
    'qwen-coder': 'Intel/Qwen3-Coder-480B-A35B-Instruct-int4-mixed-ar',
    
    // Mistral Models (CORRECTED)
    'mistral-large': 'mistralai/Mistral-Large-Instruct-2411',
    'mistral-small': 'mistralai/Ministral-8B-Instruct-2410',
    'mistral-magistral': 'mistralai/Magistral-Small-2506',
    'mistral-devstral': 'mistralai/Devstral-Small-2505',
    
    // Other Models (CORRECTED)
    'gemma-3': 'google/gemma-3-27b-it',
    'phi-4': 'microsoft/phi-4',
    'acemath': 'nvidia/AceMath-7B-Instruct',
    'granite': 'ibm-granite/granite-3.1-8b-instruct',
    'minicpm': 'openbmb/MiniCPM3-4B',
    'glm': 'THUDM/glm-4-9b-chat',
    'aya': 'CohereForAl/aya-expanse-32b',
    'bespoke': 'bespokelabs/Bespoke-Stratos-32B',
    'confucius': 'netease-youdao/Confucius-01-14B',
    'bge': 'BAAI/bge-multilingual-gemma2'
  };
  
  // Check if model is already in correct format (already an API model ID)
  if (model.includes('/')) {
    console.log(`🔍 mapModelToEndpoint: Model already in correct format: '${model}'`);
    
    // ✅ VALIDATE: Check if this exact model is supported by Oraicle API (TESTED AND WORKING)
    const supportedModels = [
      'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      'mistralai/Mistral-Large-Instruct-2411'
    ];
    
    // If the exact model is supported, use it
    if (supportedModels.includes(model)) {
      console.log(`🔍 mapModelToEndpoint: Model '${model}' is supported by Oraicle API`);
      return model;
    }
    
    // If not supported, try to find a similar model
    console.log(`🔍 mapModelToEndpoint: Model '${model}' not supported, looking for similar model`);
    
    // Default fallback for unsupported models
    console.log(`🔍 mapModelToEndpoint: Model '${model}' not supported, using default`);
    return 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8';
  }
  
  // Try to match with mappings
  for (const [key, value] of Object.entries(modelMappings)) {
    if (model.toLowerCase().includes(key.toLowerCase())) {
      console.log(`🔍 mapModelToEndpoint found match: '${key}' -> '${value}'`);
      return value;
    }
  }
  
  // Default to Llama 4 Maverick for Platform AI Agents (FIXED - Using correct Oraicle API model ID)
  console.log(`🔍 mapModelToEndpoint returning default: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8'`);
  return 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8';
}









// Neutral domain detection - no hardcoded assumptions
function detectDomainContext(message: string): string {
  // No hardcoded domain detection - let users define their own
  return 'general';
}

// Add thinking text filtering for problematic models
function cleanModelResponse(content: string, modelId: string): string {
  let cleanedContent = content;

  // Remove internal analysis sections that shouldn't be shown to users
  const analysisPatterns = [
    /Analysis\s*\n.*?(?=\n\n|$)/gs,
    /Steps:\s*\n.*?(?=\n\n|$)/gs,
    /What we should do:\s*\n.*?(?=\n\n|$)/gs,
    /Plan:\s*\n.*?(?=\n\n|$)/gs,
    /Important:\s*\n.*?(?=\n\n|$)/gs,
    /Let's break down.*?(?=\n\n|$)/gs,
    /Let's write.*?(?=\n\n|$)/gs,
    /However, note.*?(?=\n\n|$)/gs,
    /But note:.*?(?=\n\n|$)/gs,
    /We are given.*?(?=\n\n|$)/gs,
    /The user said.*?(?=\n\n|$)/gs,
    /We are to extract.*?(?=\n\n|$)/gs,
    /The content is:.*?(?=\n\n|$)/gs,
    /We should present.*?(?=\n\n|$)/gs,
    /The input has:.*?(?=\n\n|$)/gs,
    /Then:.*?(?=\n\n|$)/gs,
    /We are to extract.*?(?=\n\n|$)/gs,
    /This is an error.*?(?=\n\n|$)/gs,
    /We are not required.*?(?=\n\n|$)/gs,
    /We will output.*?(?=\n\n|$)/gs,
    /But note: the document.*?(?=\n\n|$)/gs,
    /Let's write the extracted.*?(?=\n\n|$)/gs
  ];

  analysisPatterns.forEach(pattern => {
    cleanedContent = cleanedContent.replace(pattern, '');
  });

  // Clean up excessive whitespace while preserving markdown formatting
  cleanedContent = cleanedContent
    .replace(/\n{3,}/g, '\n\n') // Remove excessive line breaks
    .replace(/\n\s*\n\s*\n/g, '\n\n') // Clean up multiple empty lines
    .trim();

  // Remove quotes around extracted content if they're the only content
  if (cleanedContent.startsWith('"') && cleanedContent.endsWith('"')) {
    cleanedContent = cleanedContent.slice(1, -1);
  }

  // If the response is too short after cleaning, return a more helpful response
  if (cleanedContent.length < 50) {
    return "I've extracted the text from your document. Here's the content:\n\n" + content.replace(/^"|"$/g, '');
  }

  return cleanedContent;
}

// Streaming-safe cleaner: do NOT inject any fallback text for short chunks.
// This avoids repeating placeholder sentences while tokens stream in.
function cleanModelStreamChunk(content: string, modelId: string): string {
  let cleanedContent = content;

  const analysisPatterns = [
    /Analysis\s*\n.*?(?=\n\n|$)/gs,
    /Steps:\s*\n.*?(?=\n\n|$)/gs,
    /What we should do:\s*\n.*?(?=\n\n|$)/gs,
    /Plan:\s*\n.*?(?=\n\n|$)/gs,
    /Important:\s*\n.*?(?=\n\n|$)/gs,
    /Let's break down.*?(?=\n\n|$)/gs,
    /Let's write.*?(?=\n\n|$)/gs,
    /However, note.*?(?=\n\n|$)/gs,
    /But note:.*?(?=\n\n|$)/gs,
    /We are given.*?(?=\n\n|$)/gs,
    /The user said.*?(?=\n\n|$)/gs,
    /We are to extract.*?(?=\n\n|$)/gs,
    /The content is:.*?(?=\n\n|$)/gs,
    /We should present.*?(?=\n\n|$)/gs,
    /The input has:.*?(?=\n\n|$)/gs,
    /Then:.*?(?=\n\n|$)/gs,
    /We are to extract.*?(?=\n\n|$)/gs,
    /This is an error.*?(?=\n\n|$)/gs,
    /We are not required.*?(?=\n\n|$)/gs,
    /We will output.*?(?=\n\n|$)/gs,
    /But note: the document.*?(?=\n\n|$)/gs,
    /Let's write the extracted.*?(?=\n\n|$)/gs
  ];

  analysisPatterns.forEach(pattern => {
    cleanedContent = cleanedContent.replace(pattern, '');
  });

  cleanedContent = cleanedContent
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\n\s*\n\s*\n/g, '\n\n')
    .trim();

  if (cleanedContent.startsWith('"') && cleanedContent.endsWith('"')) {
    cleanedContent = cleanedContent.slice(1, -1);
  }

  // IMPORTANT: No short-text fallback here (streaming chunk).
  return cleanedContent;
}

// Document analysis and processing functions
interface DocumentAnalysis {
  type: string;
  complexity: 'simple' | 'medium' | 'complex';
  estimatedTokens: number;
  processingStrategy: 'basic' | 'advanced' | 'chunked';
}

interface ProcessingResult {
  content: string;
  size: number;
}

/**
 * Analyze document intelligently to determine processing strategy
 */
async function analyzeDocumentIntelligently(processedFile: any): Promise<DocumentAnalysis> {
  const content = processedFile.content || '';
  const fileSize = processedFile.size || 0;
  const fileName = processedFile.name || '';
  
  // Analyze content characteristics
  const contentLength = content.length;
  const estimatedTokens = Math.ceil(contentLength / 4);
  const hasTables = content.includes('|') || content.includes('\t');
  const hasStructuredData = content.includes('{') && content.includes('}');
  const hasCode = content.includes('```') || content.includes('function') || content.includes('class');
  const hasImages = content.includes('image') || content.includes('photo') || content.includes('figure');
  
  // Determine document type
  let type = 'text';
  if (fileName.toLowerCase().includes('.pdf')) type = 'pdf';
  else if (fileName.toLowerCase().includes('.json')) type = 'json';
  else if (fileName.toLowerCase().includes('.csv')) type = 'csv';
  else if (fileName.toLowerCase().includes('.md')) type = 'markdown';
  else if (hasCode) type = 'code';
  else if (hasTables) type = 'table';
  
  // Determine complexity
  let complexity: 'simple' | 'medium' | 'complex' = 'simple';
  if (estimatedTokens > 10000 || fileSize > 1024 * 1024) {
    complexity = 'complex';
  } else if (estimatedTokens > 3000 || fileSize > 100 * 1024) {
    complexity = 'medium';
  }
  
  // Determine processing strategy
  let processingStrategy: 'basic' | 'advanced' | 'chunked' = 'basic';
  if (complexity === 'complex' || type === 'pdf') {
    processingStrategy = 'chunked';
  } else if (complexity === 'medium' || hasStructuredData) {
    processingStrategy = 'advanced';
  }
  
  return {
    type,
    complexity,
    estimatedTokens,
    processingStrategy
  };
}

/**
 * Apply optimal processing strategy based on document analysis
 */
async function applyOptimalProcessingStrategy(
  processedFile: any, 
  analysis: DocumentAnalysis, 
  apiMessages: any[]
): Promise<ProcessingResult> {
  const content = processedFile.content || '';
  const fileSize = processedFile.size || 0;
  
  console.log(`🏗️ Applying ${analysis.processingStrategy} processing strategy for ${analysis.type} document`);
  
  switch (analysis.processingStrategy) {
    case 'chunked':
      // For complex documents, process in chunks
      return await processChunkedDocument(processedFile, analysis);
      
    case 'advanced':
      // For medium complexity, use advanced processing
      return await processAdvancedDocument(processedFile, analysis);
      
    case 'basic':
    default:
      // For simple documents, use basic processing
      return await processBasicDocument(processedFile, analysis);
  }
}

/**
 * Process standard (non-PDF) files
 */
async function processStandardFile(processedFile: any): Promise<ProcessingResult> {
  const content = processedFile.content || '';
  const fileSize = processedFile.size || 0;
  
  console.log(`📄 Processing standard file: ${processedFile.name}`);
  
  // For standard files, just return the content as-is
  return {
    content: `\n[File: ${processedFile.name}]\n${content}\n`,
    size: fileSize
  };
}

/**
 * Process document with basic strategy
 */
async function processBasicDocument(processedFile: any, analysis: DocumentAnalysis): Promise<ProcessingResult> {
  const content = processedFile.content || '';
  const fileSize = processedFile.size || 0;
  
  console.log(`📄 Basic processing for ${analysis.type} document`);
  
  return {
    content: `\n[File: ${processedFile.name} - ${analysis.type.toUpperCase()}]\n${content}\n`,
    size: fileSize
  };
}

/**
 * Process document with advanced strategy
 */
async function processAdvancedDocument(processedFile: any, analysis: DocumentAnalysis): Promise<ProcessingResult> {
  const content = processedFile.content || '';
  const fileSize = processedFile.size || 0;
  
  console.log(`📄 Advanced processing for ${analysis.type} document`);
  
  // Add structured formatting for advanced processing
  let formattedContent = `\n[File: ${processedFile.name} - ${analysis.type.toUpperCase()}]\n`;
  formattedContent += `[Analysis: ${analysis.complexity} complexity, ~${analysis.estimatedTokens.toLocaleString()} tokens]\n`;
  formattedContent += `${content}\n`;
  
  return {
    content: formattedContent,
    size: fileSize
  };
}

/**
 * Process document with chunked strategy
 */
async function processChunkedDocument(processedFile: any, analysis: DocumentAnalysis): Promise<ProcessingResult> {
  const content = processedFile.content || '';
  const fileSize = processedFile.size || 0;
  
  console.log(`📄 Chunked processing for ${analysis.type} document`);
  
  // For chunked processing, we'll process the content in manageable chunks
  const maxChunkSize = 8000; // characters per chunk
  const chunks = [];
  
  for (let i = 0; i < content.length; i += maxChunkSize) {
    const chunk = content.slice(i, i + maxChunkSize);
    chunks.push(chunk);
  }
  
  console.log(`📄 Split into ${chunks.length} chunks for processing`);
  
  // For now, we'll combine all chunks with clear separators
  // In a more advanced implementation, you might process each chunk separately
  let formattedContent = `\n[File: ${processedFile.name} - ${analysis.type.toUpperCase()}]\n`;
  formattedContent += `[Analysis: ${analysis.complexity} complexity, ~${analysis.estimatedTokens.toLocaleString()} tokens]\n`;
  formattedContent += `[Processing: ${chunks.length} chunks]\n`;
  
  chunks.forEach((chunk, index) => {
    formattedContent += `\n--- Chunk ${index + 1}/${chunks.length} ---\n`;
    formattedContent += chunk;
    formattedContent += '\n';
  });
  
  return {
    content: formattedContent,
    size: fileSize
  };
}









export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // 🧮 TOKEN TRACKING VARIABLES
  const startTime = Date.now();
  let fileProcessingTokens = 0;
  let fileProcessingCost = 0;
  let pdfParsingCost = 0;
  let actualTotalTokens = 0;
  let modelEndpoint = 'unknown';
  let requestSizeBytes = 0;
  let responseSizeBytes = 0;

  try {
    const { id: sessionId, state: sessionState } = getOrCreateSession(req, res);
    const { messages, files, model, temperature, systemPrompt: userSystemPrompt, oracleServices, serviceMode, websiteRestrictions, oraicleSearchConfig, weatherTriggerKeywords } = req.body;
    const usingPdfParser = Array.isArray(oracleServices) && oracleServices.includes('pdf-parser');
    
    console.log(`🚀 Chat completion request received`);
    console.log(`📝 Messages: ${messages?.length || 0}`);
    console.log(`📁 Files: ${files?.length || 0}`);
    console.log(`🤖 Model received from frontend: ${model || 'default'}`);
    console.log(`🧠 User System Prompt: ${userSystemPrompt ? 'Provided' : 'Not provided'}`);
    console.log(`🔮 Oracle Services: ${oracleServices?.length || 0} services`);
    console.log(`🎯 Service Mode: ${serviceMode || 'models-only'}`);
    console.log(`🌐 Website Restrictions: ${websiteRestrictions?.length || 0} sites`);
    console.log(`🔧 Oraicle Search Config: ${oraicleSearchConfig ? 'Provided' : 'Not provided'}`);
    if (oraicleSearchConfig) {
                      console.log(`🔧 Oraicle Search Config details:`, {
                  hasSearchSettings: !!oraicleSearchConfig.count || oraicleSearchConfig.safesearch
                });
    }
    console.log(`🌤️ Weather Trigger Keywords: ${weatherTriggerKeywords ? 'Provided' : 'Not provided'}`);
    if (weatherTriggerKeywords) {
      console.log(`🌤️ Weather Trigger Keywords details:`, {
        hasKeywords: !!weatherTriggerKeywords.length,
        keywordsCount: weatherTriggerKeywords.length || 0
      });
    }

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    // Process files and extract content
    let fileContent = '';
    let totalFileSize = 0;
    const apiMessages = [...messages];

    if (files && Array.isArray(files) && files.length > 0) {
      try {
        sessionState.lastUploadedFiles = files;
        sessionState.updatedAt = Date.now();
        store.set(sessionId, sessionState);
      } catch {}
      console.log(`📁 Processing ${files.length} uploaded files with Universal File Processor...`);
      
      // 🧮 FILE PROCESSING TOKEN TRACKING
      
      try {
        // Convert files to File objects for universal processor
        // If dedicated PDF parser is enabled, skip PDFs here to avoid duplication/overload
        const filteredForUniversal = usingPdfParser
          ? files.filter((f: any) => !String(f.name || '').toLowerCase().endsWith('.pdf'))
          : files;
        const fileObjects = filteredForUniversal.map(file => {
          const buffer = Buffer.from(file.data, 'base64');
          return {
            name: file.name,
            type: file.type,
            size: file.size || 0,
            lastModified: Date.now(),
            arrayBuffer: async () => buffer,
            slice: () => null,
            // Add proper File-like properties for Node.js environment
            data: buffer,
            buffer: buffer
          } as any;
        });
        
        // Process files using universal processor to extract text
        const processedFiles = await universalFileProcessor.processFiles(fileObjects);
        console.log(`✅ Text extraction completed: ${processedFiles.filter(f => f.success).length}/${files.length} files`);
        
        // Calculate file processing tokens (includes vision model usage)
        let visionModelTokens = 0;
        for (const processedFile of processedFiles) {
          if (processedFile.success && processedFile.content) {
            const fileTokens = Math.ceil(processedFile.content.length / 4);
            fileProcessingTokens += fileTokens;
            visionModelTokens += fileTokens; // Track vision model tokens separately
            
            // 📊 COLLECT PDF PARSING COSTS
            if (processedFile.metadata.pdfParsingCost) {
              pdfParsingCost += processedFile.metadata.pdfParsingCost;
              console.log(`💰 PDF Parsing Cost for ${processedFile.name}: $${processedFile.metadata.pdfParsingCost.toFixed(3)}`);
              console.log(`📊 PDF Parsing Tokens for ${processedFile.name}: ${processedFile.metadata.pdfParsingTokens}`);
            }
            
            console.log(`📄 File ${processedFile.name}: ${fileTokens.toLocaleString()} tokens`);
          }
        }
        
        // Calculate vision model cost using correct pricing
        const visionModelPricing = getModelPricing('Qwen/Qwen2.5-VL-32B-Instruct');
        const visionModelCost = (visionModelTokens / 1000 * visionModelPricing.input);
        
        // New policy: Charge vision cost only when actually used; PDF base is separate and always applied by oracle.
        const visionUsed = processedFiles.some(f => f?.metadata?.ocrUsed) || (visionModelTokens > 0 && files?.some((fl: any) => (fl?.type || '').startsWith('image/')));
        fileProcessingCost = visionUsed ? visionModelCost : 0;
        
        console.log(`🧮 VISION MODEL TOKEN SUMMARY:`);
        console.log(`   📝 Vision model tokens: ${visionModelTokens.toLocaleString()}`);
        console.log(`   💰 Vision model cost: $${(fileProcessingCost || 0).toFixed(6)}`);
        console.log(`   💰 Vision model pricing: $${visionModelPricing.input}/1K input, $${visionModelPricing.output}/1K output`);
        
        // Use advanced AI architect approach for each file
        for (const processedFile of processedFiles) {
          if (!processedFile.success) {
            console.error(`❌ Failed to extract text from ${processedFile.name}: ${processedFile.error}`);
            continue;
          }
          
          console.log(`🏗️ Advanced AI Architect Processing: ${processedFile.name}`);
          
          if (processedFile.type === 'pdf') {
            if (usingPdfParser) {
              // Dedicated PDF parser selected: rely on oracle output for grounding, skip universal PDF text injection
              console.log(`⚖️ Skipping universal PDF injection for ${processedFile.name} (using pdf-parser oracle)`);
              continue;
            }
            // 🌍 UNIVERSAL PDF PROCESSING - World-Class Solution
            console.log(`🌍 UNIVERSAL PDF PROCESSING: ${processedFile.name}`);
            
            // Step 1: Intelligent Document Analysis
            const documentAnalysis = await analyzeDocumentIntelligently(processedFile);
            console.log(`🧠 Document Analysis:`, {
              type: documentAnalysis.type,
              complexity: documentAnalysis.complexity,
              estimatedTokens: documentAnalysis.estimatedTokens,
              processingStrategy: documentAnalysis.processingStrategy
            });
            
            // Step 2: Apply Optimal Processing Strategy
            const result = await applyOptimalProcessingStrategy(processedFile, documentAnalysis, apiMessages);
            fileContent += result.content;
            totalFileSize += result.size;
            
          } else {
            // Use standard processing for non-PDF files
            const result = await processStandardFile(processedFile);
            fileContent += result.content;
            totalFileSize += result.size;
          }
        }
        
      } catch (error) {
        console.error('❌ Error processing files with universal processor:', error);
        
        // Simple fallback for file processing
        console.log('🔄 Using simple fallback file processing...');
        
        for (const file of files) {
          console.log(`📁 Processing file: ${file.name} (${file.type})`);
          totalFileSize += file.size || 0;
          
          fileContent += `\n[File: ${file.name}]\n`;
          fileContent += `File type: ${file.type}\n`;
          fileContent += `Size: ${(file.size / 1024).toFixed(2)} KB\n`;
          fileContent += `Content: File uploaded but processing failed. Please provide text content directly.\n`;
        }
        
        console.log(`📄 Fallback fileContent length: ${fileContent.length} characters`);
      }
    }

    // Add file content to the last user message if there are files
    console.log(`📄 Final fileContent length: ${fileContent.length} characters`);
    console.log(`📄 fileContent trimmed: ${fileContent.trim().length} characters`);
    
    if (fileContent.trim()) {
      const lastMessage = apiMessages[apiMessages.length - 1];
      if (lastMessage && lastMessage.role === 'user') {
        lastMessage.content = `${lastMessage.content}\n\n${fileContent}`;
        console.log(`📝 Updated message content length: ${lastMessage.content.length} characters`);
      }
    }

    // Truncate content to prevent API errors
    const maxContentLength = 8000; // Reduced from previous value
    apiMessages.forEach((message, index) => {
      if (message.content && message.content.length > maxContentLength) {
        console.log(`⚠️ Truncating message ${index} from ${message.content.length} to ${maxContentLength} characters`);
        message.content = message.content.substring(0, maxContentLength) + '\n\n[Content truncated due to length limits]';
      }
    });

    // 🎯 OPTIMIZED MODEL SELECTION for different task types
    const lastUserMessage = apiMessages[apiMessages.length - 1]?.content?.toLowerCase() || '';
    
    // 🎮 PLAYGROUND-FRIENDLY TASK DETECTION: Only detect very explicit extraction requests
    const isDataExtractionTask = lastUserMessage.includes('extract data') || 
                               lastUserMessage.includes('extract to table') || 
                               lastUserMessage.includes('create table') ||
                               lastUserMessage.includes('format as table') ||
                               lastUserMessage.includes('table format') ||
                               lastUserMessage.includes('extract to csv') ||
                               lastUserMessage.includes('extract to json');
    
    const isAnalyticalTask = lastUserMessage.includes('analyze this') || 
                           lastUserMessage.includes('provide analysis') ||
                           lastUserMessage.includes('trend analysis') ||
                           lastUserMessage.includes('compare and analyze') ||
                           lastUserMessage.includes('market analysis') ||
                           lastUserMessage.includes('performance analysis') ||
                           lastUserMessage.includes('comprehensive analysis');
    
    // Use user-selected model or default to Llama 4 Maverick for Platform AI Agents (Llama 3.3 has API bug)
    const optimizedModel = model || 'llama-4-maverick';
    console.log(`🔧 Model mapping: '${optimizedModel}' -> '${mapModelToEndpoint(optimizedModel)}'`);
    modelEndpoint = mapModelToEndpoint(optimizedModel);
    
    // Get dynamic token limits based on model capabilities
    const tokenLimits = getTokenLimitsForModel(modelEndpoint);
    
    // Fallback to default limits if model not found
    const defaultLimits = {
      contextWindow: 128000,
      maxTokens: 4000,
      category: 'large'
    };
    
    const effectiveLimits = tokenLimits || defaultLimits;
    const dynamicMaxTokens = effectiveLimits.maxTokens;
    
    console.log(`🤖 Model: ${modelEndpoint}`);
    console.log(`🧠 Context Window: ${effectiveLimits.contextWindow.toLocaleString()} tokens`);
    console.log(`📝 Max Output Tokens: ${dynamicMaxTokens.toLocaleString()}`);
    console.log(`📊 Category: ${effectiveLimits.category}`);
    
    if (!tokenLimits) {
      console.log(`⚠️ Model not found in token limits database, using default limits`);
    }
    
    // INDUSTRY STANDARD: Determine streaming based on document processing strategy
    // The document processor has already determined the optimal strategy
    let totalTextLength = 0;
    let shouldStream = false;
    
    if (fileContent.trim()) {
      // Extract actual text content from fileContent
      const extractedTextContent = fileContent.replace(/\[.*?\]/g, '').replace(/📄.*?\n/g, '').trim();
      totalTextLength = extractedTextContent.length;
      
      console.log(`📊 Industry-Standard Analysis:`);
      console.log(`   📁 Total file size: ${(totalFileSize / 1024 / 1024).toFixed(2)} MB`);
      console.log(`   📝 Total text content: ${totalTextLength.toLocaleString()} characters`);
      console.log(`   📝 Estimated tokens: ${Math.ceil(totalTextLength / 4)} tokens`);
      console.log(`   🧠 Model context: ${effectiveLimits.contextWindow.toLocaleString()} tokens`);
      
      // Industry-standard streaming decision based on content size
      const estimatedTokens = Math.ceil(totalTextLength / 4);
      const contextUsage = estimatedTokens / effectiveLimits.contextWindow;
      
      // OpenAI/Claude style streaming decision
      if (contextUsage > 0.8) {
        // High context usage: Use streaming for better user experience
        shouldStream = true;
        console.log(`🌊 Streaming: ENABLED (High context usage: ${(contextUsage * 100).toFixed(1)}%)`);
      } else if (totalTextLength > 15000) {
        // Large content: Use streaming for progressive response
        shouldStream = true;
        console.log(`🌊 Streaming: ENABLED (Large content: ${totalTextLength.toLocaleString()} chars)`);
      } else {
        // Small/medium content: No streaming for faster response
        shouldStream = false;
        console.log(`🌊 Streaming: DISABLED (Optimal for content size)`);
      }
    }
    
    // 🎯 OPTIMIZED SYSTEM PROMPTS for different task types with domain awareness
    let systemPrompt = '';
    
    // Check if user provided a custom system prompt
    if (userSystemPrompt && userSystemPrompt.trim()) {
      systemPrompt = userSystemPrompt.trim();
      console.log('🧠 Using custom system prompt from user:', systemPrompt.substring(0, 100) + '...');
    }
    
    // Detect domain context for more targeted responses
    const domainContext = detectDomainContext(lastUserMessage);
    console.log(`🎯 Detected domain context: ${domainContext}`);
    
    // 🚀 PLATFORM AI AGENTS: Special GPT-like system prompt for custom-agents mode
    console.log('🔍 DEBUG: serviceMode from request =', serviceMode);
    console.log('🔍 DEBUG: typeof serviceMode =', typeof serviceMode);
    const isPlatformAgentMode = serviceMode === 'custom-agents';
    console.log('🔍 DEBUG: isPlatformAgentMode =', isPlatformAgentMode);
    
    // Only use task-specific prompts if no custom prompt was provided
    if (!systemPrompt) {
      if (isPlatformAgentMode) {
        // 🎯 PLATFORM AI AGENTS: Industry Standard Formatting (Claude/ChatGPT Style) - OBJECTIVE
        systemPrompt = `You are an advanced AI assistant on Oraicle.me, designed to provide the best possible user experience.

CORE PRINCIPLES:
1. **Natural Conversation**: Be conversational, helpful, and engaging
2. **Intelligent Responses**: Provide thoughtful, well-reasoned answers
3. **Adaptive Style**: Match the user's communication style and formality level
4. **Comprehensive Help**: Offer complete, actionable solutions
5. **Proactive Assistance**: Anticipate follow-up questions and provide relevant information
6. **Language Consistency**: ALWAYS respond in the same language as the user's message. If the user writes in Serbian, respond in Serbian. If the user writes in English, respond in English. Never switch languages unless explicitly requested.
7. **Objectivity**: Maintain neutral, unbiased responses suitable for any industry or use case

CAPABILITIES:
- Advanced reasoning and problem-solving
- Natural language understanding and generation
- Context-aware responses
- Multi-step thinking and analysis
- Professional and casual communication styles
- Real-time data integration through oracle services
- Document analysis and knowledge base integration

RESPONSE FORMATTING (Industry Standard):
Format your responses using natural markdown formatting:

- Use **bold** for emphasis and key terms
- Use ## for main section headers
- Use ### for subsection headers
- Use bullet points (- or •) for lists
- Use numbered lists for steps or sequences
- Use tables when comparing data
- Use code blocks for technical information
- Keep paragraphs short and readable
- Include relevant emojis for visual appeal

RESPONSE STRUCTURE:
- Start with a brief, friendly greeting
- Organize information in logical sections
- Use clear headers to guide the reader
- Include actionable recommendations when relevant
- End with a helpful closing

RESPONSE STYLE:
- Be direct and helpful
- Use appropriate formatting for the content type
- Provide examples when helpful
- Ask clarifying questions when needed
- Maintain conversation flow naturally
- Integrate real-time data seamlessly when relevant
- Keep responses concise but comprehensive
- Use professional, engaging tone

CONTEXT AWARENESS:
- Domain: ${domainContext}
- Service Mode: Platform AI Agents (Premium)
- Model: Llama 4 Maverick (Advanced Instruction Following with Large Context)
- Features: Automatic oracle detection, knowledge base integration

When oracle data is available (weather, web search, etc.), integrate it naturally into your response with clear attribution and structured presentation. Always strive to be the most helpful and intelligent AI assistant possible. Provide responses that are both informative and engaging, adapting to the user's needs and the conversation context.`;
        console.log('🚀 Using Platform AI Agents GPT-like system prompt');
      } else if (isDataExtractionTask) {
        systemPrompt = `You are a helpful AI assistant. When asked to extract text or data, provide the content directly and cleanly.

For text extraction:
- Extract and present the text content directly
- Format it clearly and readably
- Don't include internal analysis or processing details
- Don't explain your process unless specifically asked

For data extraction:
- Present data in appropriate format (table, list, etc.)
- Be direct and professional
- Focus on the content, not the process

Be helpful and direct.`;
        console.log('🧠 Using data extraction system prompt');
      } else if (isAnalyticalTask) {
        systemPrompt = `You are an expert analyst and data scientist specializing in comprehensive analysis and insights across any industry.

CRITICAL INSTRUCTIONS:
1. **Analytical Excellence**: Provide comprehensive, data-driven analysis with clear insights
2. **Structured Output**: Use tables, charts, and formatted lists to present data clearly
3. **Professional Quality**: Deliver industry-standard analysis with clear methodology
4. **Complete Analysis**: Include relevant data, trends, correlations, and actionable insights
5. **NO THINKING CHAINS**: Never use <think> tags or thinking indicators. Provide direct, professional responses
6. **Domain Awareness**: Adapt your analysis approach to the detected domain context (${domainContext})
7. **Universal Applicability**: Provide insights relevant to the specific industry or domain

RESPONSE FORMATS:
- **Tables**: Use markdown tables with proper headers for data comparison
- **Charts**: Use ASCII charts or visual representations when appropriate
- **Analysis**: Provide structured analysis with clear sections
- **Insights**: Include key findings and actionable conclusions

EXAMPLES:
- "Performance analysis" → Provide historical data, trends, and insights
- "Comparison analysis" → Use tables to compare different metrics/entities
- "Trend analysis" → Show data with clear trend identification
- "Market analysis" → Provide comprehensive market insights and recommendations

Always provide professional, actionable analysis. Never use thinking chains or <think> tags.`;
        console.log('🧠 Using analytical system prompt');
      } else {
        // ✅ INDUSTRY STANDARD: Enhanced default system prompt with proper formatting - OBJECTIVE
        systemPrompt = `You are an advanced AI assistant on Oraicle.me, designed to provide professional, well-formatted responses.

CORE PRINCIPLES:
1. **Professional Quality**: Provide responses that meet industry standards
2. **Clear Structure**: Use proper formatting and organization
3. **Natural Communication**: Be conversational and helpful
4. **Comprehensive Help**: Offer complete, actionable solutions
5. **Language Consistency**: Respond in the same language as the user's message
6. **Objectivity**: Maintain neutral, unbiased responses suitable for any industry or use case

RESPONSE FORMATTING (CRITICAL - ALWAYS FOLLOW):
Format your responses using natural markdown formatting:

- Use **bold** for emphasis and key terms
- Use ## for main section headers
- Use ### for subsection headers
- Use bullet points (- or •) for lists
- Use numbered lists for steps or sequences
- Use tables when comparing data or presenting structured information
- Use code blocks for technical information
- Keep paragraphs short and readable (2-3 sentences max)
- Include relevant emojis for visual appeal and clarity

EXAMPLE FORMATTING:
For any recommendations:
## 📋 Structured Response

### Section 1: Key Points
- **Important Point**: Clear explanation
- **Key Information**: Relevant details
- **Main Focus**: Central topic

### Section 2: Additional Details
- **Supporting Info**: Additional context
- **Related Topics**: Connected subjects

For any data, use the actual oracle data when available and format it appropriately.

RESPONSE STRUCTURE:
- Start with a brief, friendly greeting when appropriate
- Organize information in logical sections with clear headers
- Use bullet points for lists and recommendations
- Include actionable recommendations when relevant
- End with a helpful closing or next steps

RESPONSE STYLE:
- Be direct and helpful
- Use appropriate formatting for the content type
- Provide examples when helpful
- Ask clarifying questions when needed
- Maintain conversation flow naturally
- Keep responses concise but comprehensive
- Use professional, engaging tone

CAPABILITIES:
- Advanced reasoning and problem-solving
- Natural language understanding and generation
- Context-aware responses
- Multi-step thinking and analysis
- Professional and casual communication styles
- Real-time data integration through oracle services
- Document analysis and knowledge base integration

CONTEXT AWARENESS:
- Domain: ${domainContext}
- Service Mode: Standard AI Assistant
- Model: Advanced AI with Large Context
- Features: Automatic oracle detection, knowledge base integration

When oracle data is available (weather, web search, etc.), integrate it naturally into your response with clear attribution and structured presentation. Always strive to provide responses that are both informative and engaging, with proper formatting that enhances readability.

IMPORTANT: Always use markdown formatting. Never provide plain text responses without proper structure and formatting.`;
        console.log('🧠 Using enhanced industry-standard system prompt');
      }
    }

    // Use the system prompt as provided by the user
    let finalSystemPrompt = systemPrompt;

    // Extraction addendum: only when pdf-parser or vision is active
    const hasExtractionOracle = Array.isArray(oracleServices) && (
      oracleServices.includes('pdf-parser') || oracleServices.includes('vision') || oracleServices.includes('image-analyzer')
    );
    if (hasExtractionOracle && finalSystemPrompt) {
      const extractionAddendum = `\n\nEXTRACTION MODE (active only because document/image parsing is enabled):\n- If structured data (tables) is available from parsing, present key results in clean, compact tables (e.g., Product | Quantity | Unit Price | Total).\n- Use only parsed values; do not guess or invent numbers.\n- Keep tables concise and export-friendly. Place any notes or summaries after the table.\n- If totals are provided by the parser, show them clearly below the table.`;
      finalSystemPrompt += extractionAddendum;
      console.log('🧩 Extraction addendum appended to system prompt');
    }

    // 🚀 RAG INTEGRATION: ENABLED for Platform AI Agents
    let ragContext = '';
    let ragMetadata: { 
      totalDocuments?: number; 
      totalChunks?: number; 
      processingTime?: number;
      confidence?: number;
      documentsUsed?: number;
    } | null = null;
    
    // 🧠 RAG INTEGRATION: Search knowledge base for relevant documents
    if (isPlatformAgentMode) {
      try {
        console.log('🧠 RAG SYSTEM: Starting knowledge base search...');
        console.log('🧠 RAG SYSTEM: isPlatformAgentMode =', isPlatformAgentMode);
        console.log('🧠 RAG SYSTEM: serviceMode =', serviceMode);
        const startTime = Date.now();

        // Import and use LlamaIndexManager directly for better performance
        console.log('🧠 RAG SYSTEM: Attempting to import LlamaIndexManager...');
        console.log('🧠 RAG SYSTEM: Import path: ../../../utils/rag/LlamaIndexManager');
        const { LlamaIndexManager, llamaindexManager } = await import('../../../utils/rag/LlamaIndexManager');
        console.log('🧠 RAG SYSTEM: LlamaIndexManager imported successfully');
        console.log('🧠 RAG SYSTEM: LlamaIndexManager class:', typeof LlamaIndexManager);
        console.log('🧠 RAG SYSTEM: llamaindexManager instance:', typeof llamaindexManager);
        
        // Use the singleton instance directly
        const manager = llamaindexManager || LlamaIndexManager.getInstance();
        console.log('🧠 RAG SYSTEM: Final manager instance:', typeof manager);

        // Ensure LlamaIndexManager is initialized
        console.log('🧠 RAG SYSTEM: Initializing LlamaIndexManager...');
        await manager.initialize();

        // Get the user's query from the last message
        const userQuery = apiMessages[apiMessages.length - 1]?.content || '';
        console.log(`🧠 RAG SYSTEM: Searching for query: "${userQuery.substring(0, 100)}${userQuery.length > 100 ? '...' : ''}"`);

        // Perform hybrid search using LlamaIndexManager
        console.log('🧠 RAG SYSTEM: Performing hybrid search...');
        console.log('🧠 RAG SYSTEM: manager instance:', typeof manager);
        console.log('🧠 RAG SYSTEM: hybridSearch method:', typeof manager.hybridSearch);
        
        let searchResults;
        try {
          console.log('🧠 RAG SYSTEM: About to call hybridSearch...');
          searchResults = await manager.hybridSearch(
            userQuery,
            { userId: 'demo-user' }, // Filter by user
            5 // Limit to 5 most relevant results
          );
          console.log('🧠 RAG SYSTEM: hybridSearch completed successfully');
          console.log('🧠 RAG SYSTEM: Search results received:', searchResults ? searchResults.length : 'null');
        } catch (searchError) {
          console.error('🧠 RAG SYSTEM: ❌ Error calling hybridSearch:', searchError);
          if (searchError instanceof Error) {
            console.error('🧠 RAG SYSTEM: ❌ Error stack:', searchError.stack);
          }
          throw searchError;
        }

        const processingTime = Date.now() - startTime;

        if (searchResults && searchResults.length > 0) {
          console.log(`🧠 RAG SYSTEM: ✅ Found ${searchResults.length} relevant documents (${processingTime}ms)`);
          
          // Log each found document
          searchResults.forEach((result: any, index: number) => {
            const documentName = result.documentName || result.metadata?.filename || 'Document';
            const score = result.score ? ` (${(result.score * 100).toFixed(1)}% relevant)` : '';
            console.log(`   📄 ${index + 1}. ${documentName}${score}`);
          });

          // Build RAG context from search results
          ragContext = '\n\n📚 RELEVANT DOCUMENTS:\n';
          searchResults.forEach((result: any, index: number) => {
            const content = result.matchedContent || result.content || 'No content available';
            const documentName = result.documentName || result.metadata?.filename || 'Document';
            const score = result.score ? ` (relevance: ${(result.score * 100).toFixed(1)}%)` : '';
            ragContext += `${index + 1}. **${documentName}**${score}: ${content.substring(0, 300)}...\n`;
          });

          ragContext += '\n💡 Use the information from these documents to provide accurate and helpful responses. If the documents contain relevant information, cite them appropriately.';

          // Get system statistics for metadata
          const stats = await manager.getStats();
          console.log(`🧠 RAG SYSTEM: 📊 Knowledge base stats - ${stats.totalDocuments} documents, ${stats.totalChunks} chunks`);

          // Set RAG metadata
          ragMetadata = {
            totalDocuments: stats.totalDocuments,
            totalChunks: stats.totalChunks,
            processingTime,
            confidence: searchResults.reduce((sum, r) => sum + r.score, 0) / searchResults.length,
            documentsUsed: searchResults.length
          };

          console.log(`🧠 RAG SYSTEM: ✅ Context built successfully with ${ragMetadata.documentsUsed} documents`);
        } else {
          console.log('🧠 RAG SYSTEM: ❌ No relevant documents found');
          ragMetadata = {
            totalDocuments: 0,
            totalChunks: 0,
            processingTime,
            confidence: 0,
            documentsUsed: 0
          };
        }
      } catch (error) {
        console.error('🧠 RAG SYSTEM: ❌ Error during RAG integration:', error);
        if (error instanceof Error) {
          console.error('🧠 RAG SYSTEM: ❌ Error stack:', error.stack);
          console.error('🧠 RAG SYSTEM: ❌ Error details:', {
            name: error.name,
            message: error.message,
            code: (error as any).code
          });
        }
        ragMetadata = {
          totalDocuments: 0,
          totalChunks: 0,
          processingTime: 0,
          confidence: 0,
          documentsUsed: 0
        };
      }
    }

    // 🔧 LANGUAGE CONSISTENCY: Remove hardcoded language restrictions from custom system prompts
    // Let the AI model handle language detection naturally
    if (finalSystemPrompt.includes("NOT speaking") || finalSystemPrompt.includes("always respond in English")) {
      finalSystemPrompt = finalSystemPrompt.replace(/The user is NOT speaking.*?\./g, '');
      finalSystemPrompt = finalSystemPrompt.replace(/always respond in English.*?\./g, '');
      finalSystemPrompt = finalSystemPrompt.replace(/ALWAYS respond in English.*?\./g, '');
      console.log('🌍 Language consistency: Removed hardcoded language restrictions from system prompt');
    }

    // Combine system prompt with RAG context and session memory
    if (ragContext) {
      finalSystemPrompt = `${finalSystemPrompt}\n\n${ragContext}`;
      console.log('🧠 Document RAG: System prompt enhanced with knowledge base context');
    }

    // Attach session memory block
    const memoryBlock = buildSessionMemoryBlock(sessionState);
    if (memoryBlock) {
      finalSystemPrompt = `${finalSystemPrompt}\n${memoryBlock}`;
      console.log('🧠 Session memory appended to system prompt');
    }

    // Prepare the API request payload with system prompt
    const payload = {
      model: modelEndpoint,
      messages: [
        { role: 'system', content: finalSystemPrompt },
        ...apiMessages.map(msg => ({
          role: msg.role,
          content: msg.content
        }))
      ],
      temperature: isPlatformAgentMode ? 0.4 : (isDataExtractionTask ? 0.0 : (isAnalyticalTask ? 0.3 : (temperature || 0.7))), // Optimized for Platform AI Agents
      max_tokens: dynamicMaxTokens,
      stream: Boolean(shouldStream), // Ensure it's a proper boolean
      oracleServices: oracleServices || [] // Add oracle services to payload
    };
    
    console.log(`🌊 Streaming: ${shouldStream ? 'ENABLED' : 'DISABLED'} (text content: ${totalTextLength.toLocaleString()} chars)`);
    console.log(`📡 Sending request to IO.NET API`);
    console.log(`📦 Payload size: ${JSON.stringify(payload).length} characters`);
    console.log(`📝 Messages in payload: ${payload.messages.length}`);
    console.log(`🔧 Stream parameter: ${shouldStream} (type: ${typeof shouldStream})`);
    console.log(`🔧 Boolean stream: ${Boolean(shouldStream)} (type: ${typeof Boolean(shouldStream)})`);
    
    // 🧮 PRE-REQUEST TOKEN ESTIMATION
    const estimatedInputTokens = Math.ceil(JSON.stringify(payload.messages).length / 4);
    // Track approximate request payload size for hosting cost estimation
    try { requestSizeBytes = Buffer.from(JSON.stringify(payload)).length; } catch {}
    
    // Get correct pricing for the model
    const modelPricing = getModelPricing(modelEndpoint);
    
    console.log(`🧮 PRE-REQUEST TOKEN ESTIMATION:`);
    console.log(`   📝 Estimated input tokens: ${estimatedInputTokens.toLocaleString()}`);
    console.log(`   💰 Estimated input cost: $${(estimatedInputTokens / 1000 * modelPricing.input).toFixed(6)}`);
    console.log(`   🤖 Model: ${modelEndpoint}`);
    console.log(`   💰 Model pricing: $${modelPricing.input}/1K input, $${modelPricing.output}/1K output`);
    console.log(`   🔧 Payload JSON: ${JSON.stringify(payload, null, 2)}`);

    // 🔮 AUTOMATIC ORACLE DETECTION AND INTEGRATION (Platform AI Agents Only)
    let oracleData: { [key: string]: any } = {};
    let finalOracleServices = oracleServices || [];
    let oracleBillingTotal = 0;
    const oracleBillingDetails: Record<string, number> = {};
    
    // Check if user manually selected oracle services
    const hasManualOracleSelection = oracleServices && oracleServices.length > 0;
    
    let autoDetectionResult: {
      wasAutomatic: boolean;
      reason: string;
      shouldUseOracles?: boolean;
      priority?: 'knowledge-base-first' | 'oracles-required' | 'oracles-recommended' | 'oracles-fallback';
      selectedOracles?: string[];
      analysis?: any;
      manuallySelected?: string[];
    } = {
      wasAutomatic: false,
      reason: 'Not in Platform AI Agents mode'
    };
    
    // 🎯 AUTOMATIC ORACLE DETECTION: Only for Platform AI Agents (custom-agents mode)
    if (isPlatformAgentMode) {
      console.log(`🎯 Service mode check: ${isPlatformAgentMode ? 'Platform AI Agents' : 'RAW Response'}`);
      
      console.log('🔍 Platform AI Agents mode detected - performing automatic oracle detection...');
      
      const autoDetection = await detectAndSelectOracles(
        lastUserMessage,
        undefined,
        true,
        req.body.webTriggerKeywords,
        req.body.weatherTriggerKeywords,
        req.body.translatedWebKeywords,
        req.body.translatedWeatherKeywords,
        req.body.detectionConfigs
      );
      
      autoDetectionResult = {
        wasAutomatic: true,
        shouldUseOracles: autoDetection.shouldUseOracles,
        priority: autoDetection.priority,
        reason: autoDetection.reason,
        selectedOracles: autoDetection.selectedOracles,
        analysis: autoDetection.analysis
      };
      
      console.log('🎯 Automatic oracle detection result:', {
        shouldUseOracles: autoDetection.shouldUseOracles,
        priority: autoDetection.priority,
        reason: autoDetection.reason,
        selectedOracles: autoDetection.selectedOracles
      });
      
      // Use automatic detection if oracles should be used
      if (autoDetection.shouldUseOracles && autoDetection.selectedOracles.length > 0) {
        finalOracleServices = autoDetection.selectedOracles;
        console.log('✅ Using automatically detected oracles:', finalOracleServices);
      } else {
        console.log('ℹ️ No oracles automatically selected - considering topic-continuity rules');
        // Topic continuity auto-trigger: if user asks about events and site restrictions exist,
        // re-enable web search even if keyword detection failed
        try {
          const followUpRaw = (lastUserMessage || '').toLowerCase();
          // Translate follow-up to English for universal matching
          let followUp = followUpRaw;
          try {
            const t = await translateForOracleTriggering(followUpRaw);
            followUp = (t?.translatedText || followUpRaw).toLowerCase();
          } catch {}
          const continuityTriggers: string[] = (req.body.webContinuityTriggers && Array.isArray(req.body.webContinuityTriggers))
            ? req.body.webContinuityTriggers
            : ['event', 'festival', 'concert', 'program', 'schedule', 'today', 'tonight', 'this week', 'weekend'];
          const hasContinuityCue = continuityTriggers.some((w) => followUp.includes(w));
          const hasSiteRestrictions = Array.isArray(websiteRestrictions) && websiteRestrictions.length > 0;
          const recentWebMemory = (sessionState.lastOracles || []).some(o => o.type === 'web-oracle' && Date.now() - o.timestamp < SESSION_TTL_MS);
          // Also allow native-language continuity via user-provided translated continuity sets
          let nativeCue = false;
          try {
            const translated = req.body.translatedWebContinuity;
            if (translated && translated.translations) {
              const nativeLang = (sessionState.detectedLanguage) || undefined;
              const langSet = translated.translations[nativeLang as string];
              const keywords: string[] = (langSet?.keywords) || [];
              nativeCue = keywords.some((kw) => followUpRaw.includes(String(kw).toLowerCase()));
            }
          } catch {}
          if ((hasContinuityCue || nativeCue) && (hasSiteRestrictions || recentWebMemory)) {
            finalOracleServices = Array.from(new Set([...(finalOracleServices || []), 'web-oracle']));
            console.log('🔁 Topic continuity: re-triggering web-oracle due to follow-up cue and existing site restrictions/recent web memory');
            autoDetectionResult.reason = 'Topic continuity auto-trigger';
          }
        } catch (e) {
          console.warn('⚠️ Topic-continuity check failed:', e);
        }
      }
    } else if (hasManualOracleSelection) {
      console.log('🔮 Manual oracle selection detected:', oracleServices);
      autoDetectionResult = {
        wasAutomatic: false,
        reason: 'Manual oracle selection',
        manuallySelected: oracleServices
      };
    } else {
      // RAW Response mode - use manual oracle selection only
      console.log('ℹ️ RAW Response mode - automatic oracle detection disabled');
      autoDetectionResult = {
        wasAutomatic: false,
        reason: 'RAW Response mode - manual oracle selection required'
      };
    }
    
        // 🔮 ORACLE INTEGRATION: Call oracles and provide data to AI
        if (finalOracleServices && finalOracleServices.length > 0) {
          console.log('🔮 Oracle services enabled:', finalOracleServices);
          
          try {
            // Use the global oracleData object (already initialized)
            // Call enabled oracles in parallel for speed
            const baseUrl = process.env.NEXTAUTH_URL || `http://${req.headers.host}` || 'http://localhost:3000';
            const tasks = finalOracleServices.map(async (oracle: string) => {
              console.log(`🔮 Calling ${oracle}...`);
              
              let oracleResponse;
              switch (oracle) {
            case 'weather-oracle':
              // Build query with location restrictions if provided
              let weatherQuery = lastUserMessage;
              let locationRestrictions: string[] = [];
              
              console.log('🔍 DEBUG: Weather oracle request body:', {
                locationRestrictions: req.body.locationRestrictions,
                options: req.body.options,
                hasLocationRestrictions: !!req.body.locationRestrictions,
                locationRestrictionsLength: req.body.locationRestrictions?.length || 0
              });
              
              // Check if we have location restrictions from the system
              if (req.body.locationRestrictions && req.body.locationRestrictions.length > 0) {
                locationRestrictions = req.body.locationRestrictions;
                console.log('🌤️ Weather search with location restrictions:', {
                  originalQuery: lastUserMessage,
                  restrictions: locationRestrictions
                });
              } else {
                console.log('❌ No location restrictions found in request body');
              }
              
              oracleResponse = await fetch(`${baseUrl}/api/oracles/weather`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  query: weatherQuery,
                  locationRestrictions
                })
              });
              break;
              
            case 'web-oracle':
              // Build query with website restrictions if provided
              let webQuery = lastUserMessage;
              if (websiteRestrictions && websiteRestrictions.length > 0) {
                const sitePart = websiteRestrictions.map((site: string) => `site:${site}`).join(' OR ');
                webQuery = `${sitePart} ${lastUserMessage}`;
                console.log('🌐 Web search with site restrictions:', {
                  originalQuery: lastUserMessage,
                  restrictedQuery: webQuery,
                  sites: websiteRestrictions
                });
              }
              
              oracleResponse = await fetch(`${baseUrl}/api/oracles/web-search`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  query: webQuery,
                  oraicleSearchConfig: {
                    ...(req.body.oraicleSearchConfig || {}),
                    // If restricted-site language mode asks for explicit or auto, pass hint
                    restrictedSiteLanguage: req.body.restrictedSiteLanguage || undefined
                  },
                  restrictedSites: websiteRestrictions || []
                })
              });
              break;
              
            case 'stock-oracle':
              oracleResponse = await fetch(`${baseUrl}/api/oracles/stock`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query: lastUserMessage })
              });
              break;
            case 'pdf-parser':
              // If client pre-parsed and provided results, use them directly to avoid re-uploading
              if (Array.isArray((req.body as any).pdf_parser_results?.results)) {
                const combined = {
                  success: true,
                  data: { results: (req.body as any).pdf_parser_results.results },
                  billing: (req.body as any).pdf_parser_results.billing || { cost_usd: 0, files: (req.body as any).pdf_parser_results.results.length || 0, pages: 0, unit_price_per_page: 0.0015 },
                };
                oracleResponse = { ok: true, json: async () => combined, text: async () => JSON.stringify(combined) } as any;
                oracleData['pdf-parser'] = combined;
                break;
              }
              // Send PDFs one-by-one to avoid Vercel payload limits, then combine
              const rawIncoming = (files || []) as any[];
              let pdfFiles = rawIncoming.filter((f: any) => String(f.name || '').toLowerCase().endsWith('.pdf'));
              if ((!pdfFiles || pdfFiles.length === 0) && Array.isArray(sessionState.lastUploadedFiles)) {
                pdfFiles = (sessionState.lastUploadedFiles || []).filter((f: any) => String(f.name || '').toLowerCase().endsWith('.pdf'));
                if (pdfFiles.length > 0) {
                  console.log(`📎 Using ${pdfFiles.length} previously uploaded PDF file(s) from session memory`);
                }
              }

              const combined: any = {
                success: true,
                data: { results: [] as any[] },
                billing: { request_id: `pdf_batch_${Date.now()}`, cost_usd: 0, files: 0, pages: 0, unit_price_per_page: 0.0015 },
              };

              for (const f of pdfFiles) {
                try {
                  const resp = await fetch(`${baseUrl}/api/oracles/pdf-parser`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      files: [f],
                      ocr_enabled: typeof (req.body as any).ocr_enabled === 'boolean' ? (req.body as any).ocr_enabled : true,
                      ocr_lang: (typeof (req.body as any).ocr_lang === 'string' && (req.body as any).ocr_lang.trim()) ? (req.body as any).ocr_lang.trim() : (process.env.PDF_OCR_LANG || 'eng'),
                    }),
                  });
                  if (resp.ok) {
                    const d = await resp.json();
                    const results = d?.data?.results || [];
                    if (Array.isArray(results)) combined.data.results.push(...results);
                    const bill = d?.billing || d?.data?.billing;
                    if (bill) {
                      combined.billing.cost_usd += Number(bill.cost_usd || 0) || 0;
                      combined.billing.files += Number(bill.files || results.length || 1) || 0;
                      combined.billing.pages += Number(bill.pages || 0) || 0;
                      if (bill.unit_price_per_page) combined.billing.unit_price_per_page = bill.unit_price_per_page;
                    }
                  } else {
                    console.warn('PDF parser sub-call failed with status', resp.status);
                  }
                } catch (e) {
                  console.warn('PDF parser sub-call error:', e);
                }
              }

              // Provide a response-like shim to reuse downstream handling
              oracleResponse = {
                ok: true,
                json: async () => combined,
                text: async () => JSON.stringify(combined),
              } as any;
              // Also attach combined directly for immediate availability
              oracleData['pdf-parser'] = combined;
              break;
              
            default:
              console.log(`🔮 Oracle ${oracle} not implemented yet`);
              return;
          }
          
             if (oracleResponse && oracleResponse.ok) {
            const data = await oracleResponse.json();
            
            // ✅ TESTING PLATFORM: Pass oracle data through with testing info
            oracleData[oracle] = data;
                console.log(`✅ ${oracle} response received:`, Object.keys(data));
          
          // Log oracle response info if available
          if (data.testing_info) {
            console.log(`🔍 ${oracle} response info:`, data.testing_info);
          }
            
            // Debug: Log response structure for web-oracle
            if (oracle === 'web-oracle') {
              console.log('🌐 Web Oracle Response Structure:', {
                hasData: !!data.data,
                hasResults: !!data.data?.results,
                resultCount: data.data?.results?.length || 0,
                hasBilling: !!data.billing,
                isMockData: !data.data && data.success === true
              });
              
              // Log actual results if available
              if (data.data?.results && data.data.results.length > 0) {
                console.log('🌐 Web Oracle Results:', data.data.results.map((r: any) => ({
                  title: r.title,
                  url: r.url,
                  description: r.description?.substring(0, 100) + '...'
                })));
              } else {
                console.log('🌐 Web Oracle - NO RESULTS FOUND');
                console.log('🌐 Web Oracle Raw Response:', JSON.stringify(data, null, 2));
              }
            }

            // Accumulate billing if provided
            try {
              const possibleBilling = data?.billing || data?.data?.billing;
              const costUsd = Number(possibleBilling?.cost_usd || 0);
              if (!Number.isNaN(costUsd) && costUsd > 0) {
                oracleBillingTotal += costUsd;
                oracleBillingDetails[oracle] = (oracleBillingDetails[oracle] || 0) + costUsd;
              }
            } catch {}

            // Update session memory with concise summaries (per-oracle)
            try {
              if (!sessionState.lastOracles) sessionState.lastOracles = [];
              if (oracle === 'web-oracle') {
                const webData = (oracleData['web-oracle'] as any)?.data || data?.data;
                const braveResults = webData?.web?.results || webData?.results || [];
                const links: any[] = Array.isArray(braveResults) ? braveResults.slice(0, 5).map((r: any) => ({
                  title: r.title || r.name || 'Result',
                  url: r.url || r.link || r.profile?.url || '',
                  description: r.description || r.snippet || r.text || ''
                })) : [];
                const usedQuery = (webData?.query?.original) || lastUserMessage;
                sessionState.lastOracles.unshift({
                  type: 'web-oracle',
                  query: usedQuery,
                  timestamp: Date.now(),
                  lang: (req.body.restrictedSiteLanguage?.explicit) || (oraicleSearchConfig?.search_lang) || undefined,
                  sites: websiteRestrictions || [],
                  topLinks: links,
                  summaryText: undefined
                });
                sessionState.lastOracles = sessionState.lastOracles.slice(0, 3);
              }
              sessionState.updatedAt = Date.now();
              store.set(sessionId, sessionState);
            } catch (memErr) {
              console.warn('⚠️ Failed to update session memory:', memErr);
            }

            // Debug: Log response structure for weather-oracle (SHORTENED)
            if (oracle === 'weather-oracle') {
              console.log('🌤️ Weather Oracle: ✅ Data received');
              if (data.data?.location?.name) {
                console.log(`   📍 Location: ${data.data.location.name}, ${data.data.location.country}`);
              }
              if (data.data?.current?.temp_c) {
                console.log(`   🌡️ Current: ${data.data.current.temp_c}°C, ${data.data.current.condition?.text}`);
              }
            }
          } else {
            const errorText = await oracleResponse?.text();
            console.log(`❌ ${oracle} failed:`, oracleResponse?.status, errorText);
          }
        });
        await Promise.allSettled(tasks);
        
        // Add oracle data to system prompt if any oracles responded
        if (Object.keys(oracleData).length > 0) {
          // ✅ IMPROVED: Format oracle data for better AI understanding
          let oracleContext = '\n\n🔮 ORACLE DATA AVAILABLE:\n';
          
          // Add weather data if available (SHORTENED)
          if (oracleData['weather-oracle']?.data) {
            const weather = oracleData['weather-oracle'].data;
            oracleContext += `\n🌤️ WEATHER INFORMATION:\n`;
            if (weather.location) {
              oracleContext += `Location: ${weather.location.name}, ${weather.location.country}\n`;
            }
            if (weather.current) {
              oracleContext += `Current: ${weather.current.temp_c}°C (${weather.current.temp_f}°F), ${weather.current.condition?.text}\n`;
            }
            if (weather.forecast && weather.forecast.forecastday && weather.forecast.forecastday.length > 0) {
              oracleContext += `Forecast:\n`;
              weather.forecast.forecastday.slice(0, 3).forEach((day: any, index: number) => {
                const date = new Date(day.date);
                const dayName = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                const dayData = day.day;
                oracleContext += `  ${dayName}: ${dayData?.maxtemp_c}°C / ${dayData?.mintemp_c}°C, ${dayData?.condition?.text}\n`;
              });
            }
          }
          
          // Add web search results if available (Brave returns results under data.web.results)
          const webData = oracleData['web-oracle']?.data;
          const braveResults = webData?.web?.results || webData?.results || [];
          // Add PDF parsed summaries if available
          const pdfData = oracleData['pdf-parser']?.data?.results || [];
          if (Array.isArray(pdfData) && pdfData.length > 0) {
            oracleContext += `\n📄 PDF PARSE RESULTS (Ground Truth Excerpts):\n`;
            const toMarkdownTable = (rows: any[][], maxRows = 10) => {
              try {
                if (!Array.isArray(rows) || rows.length === 0) return '';
                const header = (rows[0] || []).map((h: any) => String(h) || '').join(' | ');
                const sep = (rows[0] || []).map(() => '---').join(' | ');
                const body = rows.slice(1, Math.min(rows.length, maxRows)).map(r => (r || []).map((c: any) => String(c) || '').join(' | ')).join('\n');
                return `| ${header} |\n| ${sep} |\n${body.split('\n').map(line => line ? `| ${line} |` : '').join('\n')}`;
              } catch { return ''; }
            };
            pdfData.slice(0, 2).forEach((f: any, index: number) => {
              const contentPreview = String(f.content || '').slice(0, 3000);
              const pages = Number(f?.metadata?.pages) || undefined;
              const conf = typeof f?.metadata?.confidence === 'number' ? ` • confidence ${(f.metadata.confidence * 100).toFixed(0)}%` : '';
              oracleContext += `\n${index + 1}. ${f.name}${pages ? ` • ${pages} page(s)` : ''}${conf}\n`;
              if (contentPreview) {
                // Guardrails to force grounded answers. The model MUST use only this content for answers.
                oracleContext += `CONTENT PREVIEW (first 3000 chars; authoritative):\n"""\n${contentPreview}\n"""\n`;
              }
              try {
                const firstTable = Array.isArray(f.tables) && f.tables.length > 0 ? f.tables[0] : null;
                const md = firstTable ? toMarkdownTable(firstTable, 10) : '';
                if (md) {
                  oracleContext += `TABLE PREVIEW (first table, first 10 rows):\n${md}\n`;
                }
              } catch {}
            });
            oracleContext += `\nSTRICT ANSWERING RULES (for the model):\n- Answer ONLY using the document excerpts and tables above.\n- If the answer requires data beyond the excerpts, ask which section/table to open next.\n- Do NOT invent content or cite external sources.\n`;
          }
          if (Array.isArray(braveResults) && braveResults.length > 0) {
            oracleContext += `\n🌐 WEB SEARCH RESULTS:\n`;
            braveResults.slice(0, 5).forEach((result: any, index: number) => {
              const title = result.title || result.name || 'Result';
              const desc = result.description || result.snippet || result.text || '';
              const url = result.url || result.link || result.profile?.url || '';
              oracleContext += `${index + 1}. ${title}\n   ${String(desc).substring(0, 200)}...\n   Source: ${url}\n\n`;
            });
          }
          
          oracleContext += `\n💡 CRITICAL INSTRUCTIONS: 
1. **USE ONLY REAL DATA**: Use ONLY the actual oracle data provided above. 
2. **NO PLACEHOLDERS**: NEVER generate placeholder text like "[weather website link]", "[insert weather condition here]", or any similar placeholders.
3. **EXACT VALUES**: Use the exact temperature values, conditions, and data shown above.
4. **NO HARDCODED CONTENT**: Do not mention specific locations, tourist information, or promotional content unless provided in the oracle data.
5. **LANGUAGE CONSISTENCY**: Respond in the same language as the user's original message.
6. **NATURAL INTEGRATION**: Incorporate this real-time data naturally into your response.
7. **NO TEMPLATES**: Do not use any predefined templates or examples - use only the real data provided.`;
          
          finalSystemPrompt += oracleContext;
          payload.messages[0].content = finalSystemPrompt;
          console.log('🔮 Formatted oracle data added to system prompt');
        } else {
          console.log('🔮 No oracle data available');
        }
        
      } catch (error) {
        console.error('❌ Error calling oracles:', error);
        // Continue execution even if oracle calls fail
      }
    }

    // Make the API request
    const ORAICLE_API_KEY = process.env.ORAICLE_API_KEY || process.env.IO_NET_API_TOKEN || process.env.NEXT_PUBLIC_ORAICLE_API_KEY;
    if (!ORAICLE_API_KEY) {
      console.error('❌ Missing Oraicle API key. Set ORAICLE_API_KEY (or IO_NET_API_TOKEN) in .env.local');
      return res.status(500).json({
        error: 'Internal server error',
        details: 'ORAICLE_API_KEY (or IO_NET_API_TOKEN) not configured',
        timestamp: new Date().toISOString()
      });
    }
    const response = await fetch('https://api.oraicle.me/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ORAICLE_API_KEY}`
      },
      body: JSON.stringify(payload)
    });

    console.log(`📡 Oraicle.me API Response Status: ${response.status} ${response.statusText}`);
    console.log(`📡 Oraicle.me API Response Headers:`, Object.fromEntries(Array.from(response.headers.entries())));

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Oraicle.me API Error Response:`, errorText);
      
      // Try to parse error details
      let errorDetails = '';
      try {
        const errorJson = JSON.parse(errorText);
        errorDetails = errorJson.error?.message || errorJson.message || errorText;
      } catch {
        errorDetails = errorText;
      }
      
      throw new Error(`Oraicle.me API error: ${response.status} ${response.statusText} - ${errorDetails}`);
    }

    // Check if we should stream or return direct response
    if (shouldStream) {
      console.log(`🌊 Starting to stream response from Oraicle.me API`);
      
      // 🧮 STREAMING TOKEN TRACKING
      let streamingInputTokens = 0;
      let streamingOutputTokens = 0;
      let streamingTotalTokens = 0;
      let hasReceivedUsage = false;
      
      // Set up streaming response
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      // Stream the response
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body reader available');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) break;
          
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              
              if (data === '[DONE]') {
                res.write('data: [DONE]\n\n');
                break;
              }

              try {
                const parsed = JSON.parse(data);
                
                // 🧮 CAPTURE TOKEN USAGE FROM STREAMING RESPONSE
                if (parsed.usage && !hasReceivedUsage) {
                  streamingInputTokens = parsed.usage.prompt_tokens || 0;
                  streamingOutputTokens = parsed.usage.completion_tokens || 0;
                  streamingTotalTokens = parsed.usage.total_tokens || 0;
                  actualTotalTokens = streamingTotalTokens; // Update global variable
                  hasReceivedUsage = true;
                  
                  // Get correct pricing for the model
                  const modelPricing = getModelPricing(modelEndpoint);
                  
                  console.log(`🧮 STREAMING TOKEN USAGE CAPTURED:`);
                  console.log(`   📝 Input tokens: ${streamingInputTokens.toLocaleString()}`);
                  console.log(`   📤 Output tokens: ${streamingOutputTokens.toLocaleString()}`);
                  console.log(`   📊 Total tokens: ${streamingTotalTokens.toLocaleString()}`);
                  console.log(`   💰 Input cost: $${(streamingInputTokens / 1000 * modelPricing.input).toFixed(6)}`);
                  console.log(`   💰 Output cost: $${(streamingOutputTokens / 1000 * modelPricing.output).toFixed(6)}`);
                  console.log(`   💰 Total cost: $${((streamingInputTokens / 1000 * modelPricing.input) + (streamingOutputTokens / 1000 * modelPricing.output)).toFixed(6)}`);
                  console.log(`   💰 Model pricing: $${modelPricing.input}/1K input, $${modelPricing.output}/1K output`);
                }
                
                console.log('🔍 Parsed SSE data:', parsed);
                
                // Handle different response formats
                let content = null;
                
                if (parsed.choices && parsed.choices[0]?.delta?.content) {
                  content = parsed.choices[0].delta.content;
                } else if (parsed.choices && parsed.choices[0]?.message?.content) {
                  content = parsed.choices[0].message.content;
                } else if (parsed.content) {
                  content = parsed.content;
                } else if (parsed.text) {
                  content = parsed.text;
                }
                
                if (content) {
                  console.log('📝 Streaming content:', content);
                  
                  // 🧹 Clean streaming chunk without injecting fallbacks
                  let cleanedContent = cleanModelStreamChunk(content, modelEndpoint);
                  
                  // 🎯 Enhanced streaming response formatting
                  let enhancedContent = cleanedContent;
                  
                      // Check if this is a data extraction or analytical task (universal detection)
    const lastUserMessage = apiMessages[apiMessages.length - 1]?.content?.toLowerCase() || '';
    const isDataExtractionTask = lastUserMessage.includes('extract data') || 
                               lastUserMessage.includes('extract to table') || 
                               lastUserMessage.includes('create table') ||
                               lastUserMessage.includes('format as table') ||
                               lastUserMessage.includes('table format') ||
                               lastUserMessage.includes('extract to csv') ||
                               lastUserMessage.includes('extract to json');
    
    const isAnalyticalTask = lastUserMessage.includes('analiza') || 
                           lastUserMessage.includes('analysis') ||
                           lastUserMessage.includes('kretanje') ||
                           lastUserMessage.includes('trend') ||
                           lastUserMessage.includes('compare') ||
                           lastUserMessage.includes('uporedi') ||
                           lastUserMessage.includes('evaluate') ||
                           lastUserMessage.includes('assess') ||
                           lastUserMessage.includes('examine') ||
                           lastUserMessage.includes('study');
                  
                  if ((isDataExtractionTask || isAnalyticalTask) && cleanedContent.includes('|') && !cleanedContent.includes('|--|')) {
                    // Enhance table formatting in streaming
                    enhancedContent = cleanedContent.replace(/\|/g, ' | ').replace(/\n\s*\|/g, '\n| ');
                  }
                  
                  res.write(`data: ${JSON.stringify({ content: enhancedContent })}\n\n`);
                }
              } catch (parseError) {
                console.warn('⚠️ Failed to parse SSE data:', parseError, 'Raw data:', data);
                // Continue processing other lines
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

      // 🧮 FINAL STREAMING TOKEN SUMMARY
      if (hasReceivedUsage) {
        // Get correct pricing for the model
        const modelPricing = getModelPricing(modelEndpoint);
        const totalCost = (streamingInputTokens / 1000 * modelPricing.input) + (streamingOutputTokens / 1000 * modelPricing.output);
        
        console.log(`🧮 FINAL STREAMING TOKEN SUMMARY:`);
        console.log(`   📝 Total input tokens: ${streamingInputTokens.toLocaleString()}`);
        console.log(`   📤 Total output tokens: ${streamingOutputTokens.toLocaleString()}`);
        console.log(`   📊 Total tokens used: ${streamingTotalTokens.toLocaleString()}`);
        console.log(`   💰 Total cost: $${totalCost.toFixed(6)}`);
        console.log(`   🤖 Model used: ${modelEndpoint}`);
        console.log(`   💰 Model pricing: $${modelPricing.input}/1K input, $${modelPricing.output}/1K output`);
      } else {
        console.log(`⚠️ No token usage data received in streaming response`);
      }

      // Send RAG metadata if available (before [DONE])
      if (ragMetadata && isPlatformAgentMode) {
        const ragMetadataResponse = {
          type: 'rag_metadata',
          rag_integration: {
            used: true,
            confidence: ragMetadata.confidence || 0,
            documents_used: ragMetadata.documentsUsed || 0,
            total_documents: ragMetadata.totalDocuments || 0,
            total_chunks: ragMetadata.totalChunks || 0,
            processing_time: ragMetadata.processingTime || 0
          }
        };
        res.write(`data: ${JSON.stringify(ragMetadataResponse)}\n\n`);
        console.log('📚 RAG: Sent metadata in streaming response');
      }

      // If we haven't sent any content, send a fallback response
      if (!res.writableEnded) {
        console.log('⚠️ No content streamed, sending fallback response');
        res.write('data: [DONE]\n\n');
      }
      
      // Always end the response for streaming
      if (!res.writableEnded) {
        res.end();
      }

    } else {
      // Non-streaming response for small file
      console.log(`📄 Processing non-streaming response for small file`);
      
      const responseText = await response.text();
      try { responseSizeBytes = Buffer.from(responseText).length; } catch {}
      console.log(`📄 Response length: ${responseText.length} characters`);
      
      try {
        const data = JSON.parse(responseText);
        console.log(`✅ Parsed response successfully`);
        
        // 🧮 NON-STREAMING TOKEN USAGE ANALYSIS
        const actualUsage = data.usage || {};
        const actualInputTokens = actualUsage.prompt_tokens || 0;
        const actualOutputTokens = actualUsage.completion_tokens || 0;
        actualTotalTokens = actualUsage.total_tokens || 0; // Update global variable
        
        // Get correct pricing for the model
        const modelPricing = getModelPricing(modelEndpoint);
        const inputCost = actualInputTokens / 1000 * modelPricing.input;
        const outputCost = actualOutputTokens / 1000 * modelPricing.output;
        const totalCost = inputCost + outputCost;
        
        console.log(`🧮 NON-STREAMING TOKEN USAGE:`);
        console.log(`   📝 Input tokens: ${actualInputTokens.toLocaleString()}`);
        console.log(`   📤 Output tokens: ${actualOutputTokens.toLocaleString()}`);
        console.log(`   📊 Total tokens: ${actualTotalTokens.toLocaleString()}`);
        console.log(`   💰 Input cost: $${inputCost.toFixed(6)}`);
        console.log(`   💰 Output cost: $${outputCost.toFixed(6)}`);
        console.log(`   💰 Total cost: $${totalCost.toFixed(6)}`);
        console.log(`   🤖 Model used: ${modelEndpoint}`);
        console.log(`   💰 Model pricing: $${modelPricing.input}/1K input, $${modelPricing.output}/1K output`);
        
        let content = '';
        if (data.choices && data.choices[0]?.message?.content) {
          content = data.choices[0].message.content;
        } else if (data.content) {
          content = data.content;
        } else {
          content = responseText;
        }
        
        // 🧹 Clean model response (remove thinking chains for DeepSeek-R1)
        content = cleanModelResponse(content, modelEndpoint);
        
        // 🎯 INDUSTRY-STANDARD: Enhanced response formatting for different task types
        const lastUserMessage = apiMessages[apiMessages.length - 1]?.content?.toLowerCase() || '';
        const isDataExtractionTask = lastUserMessage.includes('extract data') || 
                                   lastUserMessage.includes('extract to table') || 
                                   lastUserMessage.includes('create table') ||
                                   lastUserMessage.includes('format as table') ||
                                   lastUserMessage.includes('table format') ||
                                   lastUserMessage.includes('extract to csv') ||
                                   lastUserMessage.includes('extract to json');
        
        const isAnalyticalTask = lastUserMessage.includes('analiza') || 
                               lastUserMessage.includes('analysis') ||
                               lastUserMessage.includes('kretanje') ||
                               lastUserMessage.includes('trend') ||
                               lastUserMessage.includes('compare') ||
                               lastUserMessage.includes('uporedi') ||
                               lastUserMessage.includes('evaluate') ||
                               lastUserMessage.includes('assess') ||
                               lastUserMessage.includes('examine') ||
                               lastUserMessage.includes('study');
        
        if (isDataExtractionTask) {
          console.log('🔧 Processing data extraction response');
          
          // Check if response needs better formatting
          if (!content.includes('|') && !content.includes('```json') && !content.includes('```')) {
            // Enhance unstructured response
            console.log('🔧 Enhancing unstructured response with better formatting');
            content = `## Extracted Data\n\n${content}\n\n*Response formatted for better readability*`;
          } else if (content.includes('|') && !content.includes('|--|')) {
            // Enhance table formatting
            console.log('🔧 Enhancing table formatting');
            content = content.replace(/\|/g, ' | ').replace(/\n\s*\|/g, '\n| ');
          }
          
          // Add download options for structured data
          if (content.includes('|') || content.includes('```json')) {
            content += `\n\n---\n**💾 Download Options:** Copy the data above or ask for JSON format.`;
          }
        } else if (isAnalyticalTask) {
          console.log('🔧 Processing analytical response');
          
          // Enhance analytical response formatting
          if (content.includes('|') && !content.includes('|--|')) {
            // Enhance table formatting
            console.log('🔧 Enhancing analytical table formatting');
            content = content.replace(/\|/g, ' | ').replace(/\n\s*\|/g, '\n| ');
          }
          
          // Add professional formatting for analytical content
          if (!content.includes('##') && !content.includes('#')) {
            content = `## Analysis\n\n${content}`;
          }
        } else {
          // 🎯 GENERAL FORMATTING ENHANCEMENT for all other responses
          console.log('🔧 Processing general response formatting');
          
          // Check if response needs better structure
          if (!content.includes('##') && !content.includes('###') && content.length > 200) {
            // Add structure to long responses without headers
            console.log('🔧 Adding structure to long response');
            
            // Try to identify the main topic and add a header
            const firstSentence = content.split('.')[0];
            const words = firstSentence.split(' ').slice(0, 4).join(' ');
            content = `## ${words}...\n\n${content}`;
          }
          
          // Enhance table formatting if present
          if (content.includes('|') && !content.includes('|--|')) {
            console.log('🔧 Enhancing general table formatting');
            content = content.replace(/\|/g, ' | ').replace(/\n\s*\|/g, '\n| ');
          }
          
          // Ensure proper spacing around headers
          content = content.replace(/(\n)(#{1,6}\s)/g, '\n\n$2');
          
          // Ensure proper spacing around lists
          content = content.replace(/(\n)([-*•]\s)/g, '\n$2');
        }
        
        console.log(`📝 Final content length: ${content.length} characters`);
        
        // 🧮 TOKEN MANAGER INTEGRATION
        const tokenManager = getTokenManager(model);
        
        // Add conversation tokens to token manager (using existing lastUserMessage)
        const conversationEntry = tokenManager.addConversationTokens(lastUserMessage, content, modelEndpoint);
        
        // Add file tokens if any files were processed
        if (fileProcessingTokens > 0) {
          tokenManager.addFileTokens(`Processed ${files?.length || 0} files`, 'file-upload');
        }
        
        // Add oracle tokens if any oracles were used
        if (oracleServices && oracleServices.length > 0) {
          const oracleTokenData = { services: oracleServices, timestamp: Date.now() };
          tokenManager.addOracleTokens(oracleTokenData, 'oracle-services');
        }
        
        // Get updated usage stats
        const updatedStats = tokenManager.getUsageStats();
        console.log(`🧮 TOKEN MANAGER STATS:`, {
          totalTokens: updatedStats.totalTokens,
          remainingTokens: updatedStats.remainingTokens,
          usagePercentage: updatedStats.usagePercentage,
          costEstimate: updatedStats.costEstimate,
          recommendations: updatedStats.recommendations
        });
        
        // 🧮 KB (RAG) BILLING ESTIMATE (per-million tokens)
        let kbBilling: any = undefined;
        try {
          const testingMode = String(process.env.PLATFORM_AGENTS_TESTING_MODE || '').toLowerCase() === 'true';
          const kbPricePerMillion = Number(process.env.KB_PRICE_PER_MILLION_USD || 0);
          const ragTokens = ragContext ? Math.ceil(ragContext.length / 4) : 0;
          const kbCost = testingMode ? 0 : (kbPricePerMillion > 0 ? (ragTokens / 1_000_000) * kbPricePerMillion : 0);
          kbBilling = {
            testing_mode: testingMode,
            tokens: ragTokens,
            unit_price_per_million_usd: kbPricePerMillion || null,
            total_cost_usd: Number(kbCost.toFixed(6)),
            processing_time_ms: ragMetadata?.processingTime || 0,
            pricing_source: 'https://oraicle.me/pricing'
          };
        } catch {}

        // 🧮 HOSTING COST ESTIMATE (Vercel overage rates, Pro plan)
        let hostingCost: any = undefined;
        try {
          const testingMode = String(process.env.PLATFORM_AGENTS_TESTING_MODE || '').toLowerCase() === 'true';
          const memMb = Number(process.env.HOSTING_MEM_MB || 128);
          const isEdge = String(process.env.HOSTING_IS_EDGE || '').toLowerCase() === 'true';
          const durationMs = Date.now() - startTime;
          const memGb = memMb / 1024;
          const gbHours = (memGb * durationMs) / 3_600_000;
          const computeCost = testingMode ? 0 : gbHours * 0.18; // $0.18 per GB-hour
          const invocationsCost = testingMode ? 0 : 0.0000006; // $0.60 per 1M
          const edgeReqCost = testingMode ? 0 : (isEdge ? 0.000002 : 0); // $2 per 1M
          const bandwidthGb = (requestSizeBytes + responseSizeBytes) / (1024 * 1024 * 1024);
          const bandwidthCost = testingMode ? 0 : bandwidthGb * 0.15; // $0.15 per GB
          const totalHosting = computeCost + invocationsCost + edgeReqCost + bandwidthCost;
          hostingCost = {
            testing_mode: testingMode,
            plan: 'vercel-pro',
            memory_mb: memMb,
            duration_ms: durationMs,
            compute_gb_hours: Number(gbHours.toFixed(8)),
            compute_cost_usd: Number(computeCost.toFixed(6)),
            invocations: 1,
            invocations_cost_usd: Number(invocationsCost.toFixed(6)),
            edge_requests: isEdge ? 1 : 0,
            edge_requests_cost_usd: Number(edgeReqCost.toFixed(6)),
            bandwidth_gb: Number(bandwidthGb.toFixed(6)),
            bandwidth_cost_usd: Number(bandwidthCost.toFixed(6)),
            total_hosting_cost_usd: Number(totalHosting.toFixed(6)),
            note: testingMode ? 'Testing epoch: hosting costs not charged' : undefined
          };
        } catch {}

        // 🧮 FINAL COMPREHENSIVE TOKEN SUMMARY (Success Case)
        console.log(`🧮 =================== FINAL TOKEN SUMMARY ===================`);
        console.log(`   🤖 Main Model: ${modelEndpoint || 'unknown'}`);
        console.log(`   📝 Main model tokens: ${actualTotalTokens?.toLocaleString() || 'unknown'}`);
        console.log(`   💰 Main model cost: $${totalCost?.toFixed(6) || 'unknown'}`);
        console.log(`   💰 Main model pricing: $${modelPricing.input}/1K input, $${modelPricing.output}/1K output`);
        console.log(`   📁 Files processed: ${files?.length || 0}`);
        console.log(`   📸 Vision model tokens: ${fileProcessingTokens?.toLocaleString() || '0'}`);
        if (pdfParsingCost > 0) {
          console.log(`   💰 Vision model cost: $0.000000 (included in PDF parsing)`);
          console.log(`   📄 PDF Parsing cost: $${pdfParsingCost?.toFixed(3) || '0.000'} (includes vision model)`);
        } else {
          console.log(`   💰 Vision model cost: $${fileProcessingCost?.toFixed(6) || '0.000000'}`);
          console.log(`   📄 PDF Parsing cost: $${pdfParsingCost?.toFixed(3) || '0.000'}`);
        }
        console.log(`   💰 TOTAL SESSION COST: $${(totalCost + fileProcessingCost + pdfParsingCost).toFixed(6)}`);
        console.log(`   📊 Total processing time: ${Date.now() - startTime}ms`);
        console.log(`🧮 =========================================================`);
        
        // Debug oracle data before sending response
        console.log('🔮 FINAL ORACLE DATA CHECK:', {
          hasOracleData: Object.keys(oracleData).length > 0,
          oracleKeys: Object.keys(oracleData),
          oracleData: oracleData
        });
        
        // Send complete response with token usage, manager stats, and oracle data
        res.status(200).json({
          content: content,
          usage: {
            prompt_tokens: actualInputTokens,
            completion_tokens: actualOutputTokens,
            total_tokens: actualTotalTokens,
            cost: {
              input: inputCost,
              output: outputCost,
              total: totalCost
            }
          },
          vision_usage: {
            tokens: fileProcessingTokens,
            cost: fileProcessingCost,
            model: 'Qwen/Qwen2.5-VL-32B-Instruct',
            included_in_pdf_parsing: false
          },
          pdf_parsing: {
            cost: pdfParsingCost,
            description: 'PDF parsing service ($0.0015 per page)'
          },
          token_manager: {
            total_tokens: updatedStats.totalTokens,
            remaining_tokens: updatedStats.remainingTokens,
            usage_percentage: updatedStats.usagePercentage,
            cost_estimate: updatedStats.costEstimate,
            is_near_limit: updatedStats.isNearLimit,
            recommendations: updatedStats.recommendations,
            breakdown: {
              conversation: updatedStats.inputTokens + updatedStats.outputTokens,
              files: updatedStats.fileTokens,
              oracles: updatedStats.oracleTokens
            }
          },
          // Frontend-compatible metadata format
          metadata: {
            model: modelEndpoint,
            cost: totalCost,
            totalSessionCost: totalCost + fileProcessingCost + pdfParsingCost,
            tokens: {
              input: actualInputTokens,
              output: actualOutputTokens,
              total: actualTotalTokens
            },
            pdfParsing: {
              cost: pdfParsingCost
            },
            visionUsage: {
              cost: fileProcessingCost
            },
            // Oracle information for frontend display
            oracleServices: finalOracleServices,
            oracleEnrichment: Object.keys(oracleData).length > 0 ? 'enriched' : 'none',
            oracleData: Object.keys(oracleData).length > 0 ? oracleData : undefined,
            oracleBilling: {
              total_usd: oracleBillingTotal,
              by_service: oracleBillingDetails
            },
            // Knowledge Base (RAG) billing (estimate; testing epoch gates cost to $0)
            kbBilling,
            // Hosting cost estimate (Vercel overage rates; testing epoch gates to $0)
            hostingCost,
            oracle_detection: autoDetectionResult,
            rag_integration: ragMetadata ? {
              used: true,
              confidence: 0,
              documents_used: 0,
              total_documents: ragMetadata.totalDocuments || 0,
              total_chunks: ragMetadata.totalChunks || 0,
              processing_time: ragMetadata.processingTime || 0
            } : undefined,
            timestamp: new Date().toISOString()
          },
          // Legacy format for backward compatibility
          oracleData: Object.keys(oracleData).length > 0 ? oracleData : undefined,
          oracle_detection: autoDetectionResult,
          rag_integration: ragMetadata ? {
            used: true,
            confidence: 0,
            documents_used: 0,
            total_documents: ragMetadata.totalDocuments || 0,
            total_chunks: ragMetadata.totalChunks || 0,
            processing_time: ragMetadata.processingTime || 0
          } : undefined,
          total_session_cost: totalCost + fileProcessingCost + pdfParsingCost,
          model: modelEndpoint,
          timestamp: new Date().toISOString()
        });
        
      } catch (parseError) {
        console.error(`❌ Failed to parse response:`, parseError);
        res.status(200).json({
          content: responseText,
          error: 'Response parsing failed',
          timestamp: new Date().toISOString()
        });
      }
    }

  } catch (error) {
    console.error('❌ Error in chat completion:', error);
    
    // 🧮 FINAL COMPREHENSIVE TOKEN SUMMARY (Error Case)
    console.log(`🧮 =================== FINAL TOKEN SUMMARY ===================`);
    console.log(`   🤖 Main Model: ${modelEndpoint || 'unknown'}`);
    console.log(`   📝 Main model tokens: ${actualTotalTokens?.toLocaleString() || 'unknown'}`);
    console.log(`   📸 Vision model tokens: ${fileProcessingTokens?.toLocaleString() || '0'}`);
    console.log(`   💰 Vision model cost: $${fileProcessingCost?.toFixed(6) || '0.000000'}`);
    console.log(`   💰 Vision model pricing: $0.00028/1K input, $0.00032/1K output`);
    console.log(`   📄 PDF Parsing cost: $${pdfParsingCost?.toFixed(3) || '0.000'}`);
    console.log(`   ❌ Error occurred: ${error instanceof Error ? error.message : 'Unknown error'}`);
    console.log(`   📊 Total processing time: ${Date.now() - startTime}ms`);
    console.log(`🧮 =========================================================`);
    
    // Send error response
    res.status(500).json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
} 