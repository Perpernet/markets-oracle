import { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import { getTokenLimitsForModel } from '../../../utils/modelTokenLimits';
import { universalFileProcessor } from '../../../utils/universalFileProcessor';
import { adaptiveOutputFormatter } from '../../../utils/adaptiveOutputFormatter';
import { documentProcessor } from '../../../utils/documentProcessor';
import { pdfPageSplitter } from '../../../utils/pdfPageSplitter';
import { semanticJSONConverter } from '../../../utils/semanticJSONConverter';
import { vectorDatabase } from '../../../utils/vectorDatabase';
import { getTokenManager } from '../../../utils/tokenManager';
import { detectAndSelectOracles } from '../../../utils/oracles';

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
  'meta-llama/Llama-3.2-90B-Vision-Instruct': { input: 0.00028, output: 0.00032 },
  
  // Llama Models
  'meta-llama/Llama-3.3-70B-Instruct': { input: 0.00088, output: 0.00088 },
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

// Helper functions
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 3.5);
}

function formatCost(cost: number): string {
  if (cost < 0.000001) return '<$0.000001';
  if (cost < 0.01) return `$${cost.toFixed(4)}`;
  if (cost < 0.01) return `$${cost.toFixed(4)}`;
  return `$${cost.toFixed(3)}`;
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
  
  // Extract location-specific keywords
  const locationKeywords = ['bar', 'montenegro', 'dobra voda', 'budva', 'kotor', 'podgorica'];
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
  // ✅ CORRECT: Use actual Oraicle API models from https://api.oraicle.me/v1/models
  const modelMappings: {[key: string]: string} = {
    // Meta Llama Models (CORRECTED - using actual available models)
    'llama-4-maverick': 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
    'llama-3-70b': 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8', // Fallback to available model
    'llama-3.3': 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8', // Fallback to available model
    'llama': 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8', // Fallback to available model
    'llama-vision': 'meta-llama/Llama-3.2-90B-Vision-Instruct',
    
    // DeepSeek Models (CORRECTED)
    'deepseek-r1': 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8', // Fallback to available model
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
    return model;
  }
  
  // Try to match with mappings
  for (const [key, value] of Object.entries(modelMappings)) {
    if (model.toLowerCase().includes(key.toLowerCase())) {
      return value;
    }
  }
  
  // Default to a reliable available model (CORRECTED)
  return 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8';
}

// 💰 USER BALANCE MANAGEMENT
async function getUserBalance(userId: string = 'default'): Promise<number> {
  // For now, return a default balance - you can integrate with your user system
  // In production, this would query your database
  return 48.51; // Current balance from UI
}

async function deductBalance(userId: string = 'default', amount: number): Promise<{ success: boolean, newBalance: number }> {
  try {
    const currentBalance = await getUserBalance(userId);
    
    if (currentBalance < amount) {
      return { success: false, newBalance: currentBalance };
    }
    
    const newBalance = currentBalance - amount;
    
    // In production, save to database:
    // await updateUserBalance(userId, newBalance);
    
    console.log(`💰 Balance deducted: $${amount.toFixed(6)} | New balance: $${newBalance.toFixed(6)}`);
    
    return { success: true, newBalance };
  } catch (error) {
    console.error('❌ Balance deduction failed:', error);
    return { success: false, newBalance: 0 };
  }
}

// 🚀 ENHANCED MODEL CALLING with Accurate Token Counting
async function callModel(modelId: string, prompt: string, conversationHistory: any[], options: any = {}): Promise<any> {
  try {
    console.log(`🤖 Calling model: ${modelId}`);
    console.log(`🔑 API Key status: ${process.env.IO_NET_API_TOKEN ? 'Present' : 'Missing'}`);
    
    // Build conversation context
    const messages = [
      { 
        role: 'system', 
        content: `You are an expert AI assistant specializing in data extraction, analysis, and structured output. 

CRITICAL INSTRUCTIONS:
1. **Data Extraction Tasks**: When asked to extract data from documents, ALWAYS provide structured output (tables, JSON, or formatted lists)
2. **No Explanations**: Don't explain HOW to do something - DO IT directly
3. **Structured Output**: For data extraction, use markdown tables, JSON, or clear formatted lists
4. **Be Direct**: Answer the question directly without unnecessary explanations
5. **Industry Standard**: Provide professional, clean, actionable results
6. **NO THINKING CHAINS**: Never use <think> tags or thinking indicators. Provide direct, clean responses.

EXAMPLES:
- "Extract items and prices" → Return a table with columns: Item, Price, Quantity, Total
- "Summarize this document" → Provide a concise summary with key points
- "Analyze this data" → Provide structured analysis with clear insights

Always prioritize structured, actionable output over explanations. Never use thinking chains or <think> tags.`
      },
      ...conversationHistory.slice(-10).map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      { role: 'user', content: prompt }
    ];

    // Calculate input tokens (rough estimate for pre-call)
    const estimatedInputTokens = JSON.stringify(messages).length / 4;
    console.log(`📊 Estimated input tokens: ${Math.round(estimatedInputTokens)}`);

    // Call the Oraicle.me API directly with ANY model
    const response = await fetch('https://api.oraicle.me/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer oai-live-764856fe74a2f7d27500886e37d59c5dfe173afc1621ff8df605404a80b5935c3bbc5e1a8a1728af3b0e6bea2297b3319cb2df6bd838f16c37792c0714e423ef'
      },
      body: JSON.stringify({
        model: modelId,
        messages: messages,
        max_tokens: options.maxTokens || 4000,
        temperature: options.temperature || 0.7,
        reasoning_content: true
      }),
      signal: options.signal
    });

    console.log(`📡 API Response status: ${response.status}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ API Error Details:`, errorText);
      throw new Error(`Model API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error('Invalid response from model API');
    }

    // Extract actual token usage from API response
    const actualUsage = data.usage || {};
    const inputTokens = actualUsage.prompt_tokens || estimatedInputTokens;
    const outputTokens = actualUsage.completion_tokens || (data.choices[0].message.content.length / 4);
    const totalTokens = actualUsage.total_tokens || (inputTokens + outputTokens);

    console.log(`📊 Actual token usage:`, {
      input: Math.round(inputTokens),
      output: Math.round(outputTokens),
      total: Math.round(totalTokens)
    });

    // 🧹 Clean model response (remove thinking chains for DeepSeek-R1)
    const cleanedContent = cleanModelResponse(data.choices[0].message.content, modelId);
    
    return {
      content: cleanedContent,
      usage: {
        prompt_tokens: Math.round(inputTokens),
        completion_tokens: Math.round(outputTokens),
        total_tokens: Math.round(totalTokens)
      },
      actualUsage: actualUsage // Include raw API usage data
    };

  } catch (error) {
    console.error(`❌ Model ${modelId} failed:`, error);
    throw error;
  }
}

// 🌐 WEB ORACLE INTEGRATION (Works with ANY model)
async function performWebSearch(query: string): Promise<any[]> {
  const searchStartTime = Date.now();
  
  try {
    console.log('🔍 =================== WEB ORACLE ACTIVATED ===================');
    console.log('🔍 Web Oracle: Starting search for:', query);
    console.log('🔑 Brave API Key status:', process.env.BRAVE_SEARCH_API_KEY ? 'Present' : 'Missing');
    
    // Extract search terms from query
    const searchTerms = query.toLowerCase().includes('search') 
      ? query.replace(/.*search\s+(?:for\s+)?/i, '').trim()
      : query.trim();
    
    console.log('🔍 Processed search terms:', searchTerms);
    
    const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(searchTerms)}`;
    console.log('🔍 Brave API URL:', url);

    // 🔍 CLEAR API CALL TRACKING
    console.log('🔍 🔍 MAKING BRAVE API CALL (1/1)');
    console.log('🔍 Request headers:', {
      'X-Subscription-Token': process.env.BRAVE_SEARCH_API_KEY ? '[PRESENT]' : '[MISSING]'
    });
    
    const response = await fetch(url, {
      headers: {
        'X-Subscription-Token': process.env.BRAVE_SEARCH_API_KEY || ''
      }
    });

    console.log('🔍 ============ BRAVE API RESPONSE ============');
    console.log('🔍 Status:', response.status);
    console.log('🔍 Status Text:', response.statusText);
    console.log('🔍 Headers:', Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      const errorText = await response.text();
      console.log('❌ Brave API Error Body:', errorText);
      throw new Error(`Brave API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    
    console.log('🔍 Brave API Success Response:', {
      resultsCount: data.web?.results?.length || 0,
      hasResults: !!(data.web?.results?.length),
      searchTime: Date.now() - searchStartTime + 'ms',
      query: data.query || 'N/A'
    });

    if (data.web?.results?.length > 0) {
      console.log('🔍 First 3 search results:');
      data.web.results.slice(0, 3).forEach((result: any, index: number) => {
        console.log(`🔍 ${index + 1}. ${result.title}`);
        console.log(`🔍    URL: ${result.url}`);
        console.log(`🔍    Desc: ${result.description?.substring(0, 100)}...`);
      });
    }

    console.log('🔍 =====================================================');
    return data.web?.results?.slice(0, 5) || [];

  } catch (error) {
    console.error('❌ ============ WEB ORACLE FAILED ============');
    console.error('❌ Error:', error instanceof Error ? error.message : String(error));
    console.error('❌ Stack:', error instanceof Error ? error.stack : 'No stack trace');
    console.error('❌ ==========================================');
    return [];
  }
}

// Convert messages to OpenAI format with full conversation history
function formatMessagesForAPI(messages: any[]): any[] {
  return messages.map(msg => ({
    role: msg.role === 'user' ? 'user' : 'assistant',
    content: msg.content
  }));
}

// 🎯 Intelligent domain detection for universal applicability


function detectDomainContext(message: string): string {
  const lowerMessage = message.toLowerCase();
  
  // Financial domain
  if (lowerMessage.includes('stock') || lowerMessage.includes('akcija') || 
      lowerMessage.includes('indeks') || lowerMessage.includes('market') ||
      lowerMessage.includes('price') || lowerMessage.includes('cijena') ||
      lowerMessage.includes('investment') || lowerMessage.includes('investicija') ||
      lowerMessage.includes('portfolio') || lowerMessage.includes('trading')) {
    return 'financial';
  }
  
  // Healthcare domain
  if (lowerMessage.includes('patient') || lowerMessage.includes('pacijent') ||
      lowerMessage.includes('medical') || lowerMessage.includes('medicinski') ||
      lowerMessage.includes('health') || lowerMessage.includes('zdravlje') ||
      lowerMessage.includes('treatment') || lowerMessage.includes('tretman') ||
      lowerMessage.includes('diagnosis') || lowerMessage.includes('dijagnoza')) {
    return 'healthcare';
  }
  
  // Technology domain
  if (lowerMessage.includes('software') || lowerMessage.includes('program') ||
      lowerMessage.includes('code') || lowerMessage.includes('kod') ||
      lowerMessage.includes('technology') || lowerMessage.includes('tehnologija') ||
      lowerMessage.includes('digital') || lowerMessage.includes('digitalni') ||
      lowerMessage.includes('system') || lowerMessage.includes('sistem')) {
    return 'technology';
  }
  
  // Retail/E-commerce domain
  if (lowerMessage.includes('product') || lowerMessage.includes('proizvod') ||
      lowerMessage.includes('customer') || lowerMessage.includes('kupac') ||
      lowerMessage.includes('sales') || lowerMessage.includes('prodaja') ||
      lowerMessage.includes('inventory') || lowerMessage.includes('inventar') ||
      lowerMessage.includes('store') || lowerMessage.includes('trgovina')) {
    return 'retail';
  }
  
  // Manufacturing domain
  if (lowerMessage.includes('production') || lowerMessage.includes('proizvodnja') ||
      lowerMessage.includes('manufacturing') || lowerMessage.includes('manufaktura') ||
      lowerMessage.includes('quality') || lowerMessage.includes('kvalitet') ||
      lowerMessage.includes('process') || lowerMessage.includes('proces') ||
      lowerMessage.includes('efficiency') || lowerMessage.includes('efikasnost')) {
    return 'manufacturing';
  }
  
  // Default to general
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

// Helper methods for advanced processing
async function processPDFWithAdvancedArchitecture(
  processedFile: any
): Promise<{ content: string; size: number }> {
  try {
    console.log(`🏗️ AI Architect PDF Processing: ${processedFile.name}`);
    
    // Step 1: Page-based splitting with semantic metadata
    const semanticDocument = await pdfPageSplitter.splitPDFIntoPages(
      processedFile.name,
      processedFile.content,
      1 // Assume single page for now
    );
    
    console.log(`📄 Page splitting complete: ${semanticDocument.pages.length} pages`);
    
    // Step 2: Convert to JSON with semantic metadata
    const semanticJSON = await semanticJSONConverter.convertToSemanticJSON(semanticDocument);
    
    console.log(`🔄 JSON conversion complete with ${semanticJSON.searchIndex.entities.length} entities`);
    
    // Step 3: Store in vector database for semantic search
    await vectorDatabase.storeDocument(semanticJSON);
    
    console.log(`🗄️ Vector database storage complete`);
    
    // Step 4: Generate content based on document size
    const totalTokens = semanticDocument.documentMetadata.totalTokens;
    let content = '';
    
    if (totalTokens < 6000) {
      // Small document: Full content
      console.log(`📄 SMALL PDF: Full content (${totalTokens} tokens)`);
      
      content = `\n[${processedFile.name.toUpperCase()}]\n`;
      content += `📄 Full Document Content:\n\n`;
      content += processedFile.content;
      
    } else if (totalTokens < 12000) {
      // Medium document: Summary + semantic search capability
      console.log(`📄 MEDIUM PDF: Summary + semantic search (${totalTokens} tokens)`);
      
      content = `\n[${processedFile.name.toUpperCase()}]\n`;
      content += `📄 Document Summary:\n\n`;
      
      if (semanticJSON.metadata.keywords.length > 0) {
        content += `Keywords: ${semanticJSON.metadata.keywords.join(', ')}\n\n`;
      }
      
      const preview = processedFile.content.substring(0, 1000);
      content += preview + '\n\n[Document processed with semantic search - ask specific questions for detailed retrieval]';
      
    } else {
      // Large document: Semantic search only
      console.log(`📄 LARGE PDF: Semantic search only (${totalTokens} tokens)`);
      
      content = `\n[${processedFile.name.toUpperCase()}]\n`;
      content += `📄 Large Document Processed:\n\n`;
      content += `Document type: ${semanticJSON.documentType}\n`;
      content += `Pages: ${semanticJSON.metadata.totalPages}\n`;
      content += `Entities found: ${semanticJSON.searchIndex.entities.length}\n`;
      content += `Semantic tags: ${semanticJSON.searchIndex.semanticTags.slice(0, 5).join(', ')}\n\n`;
      content += `[Document stored in vector database - use semantic search for specific content retrieval]`;
    }
    
    return { content, size: processedFile.size };
    
  } catch (error) {
    console.error(`❌ Error in advanced PDF processing:`, error);
    
    // Fallback to standard processing
    console.log(`🔄 Falling back to standard processing`);
    return await processStandardFile(processedFile);
  }
}

async function processStandardFile(
  processedFile: any
): Promise<{ content: string; size: number }> {
  console.log(`📄 Standard file processing: ${processedFile.name}`);
  
  // Use standard document processor
  const document = await documentProcessor.processDocument(
    processedFile.name,
    processedFile.size,
    processedFile.content,
    processedFile.structuredData
  );
  
  let content = '';
  
  // Add content based on processing strategy
  if (document.processingStrategy === 'full') {
    content = `\n[${document.filename.toUpperCase()}]\n`;
    content += `📄 Full Document Content:\n\n`;
    content += document.extractedText;
  } else {
    content = `\n[${document.filename.toUpperCase()}]\n`;
    content += `📄 Document Summary:\n\n`;
    
    if (document.structuredData.summary) {
      content += document.structuredData.summary + '\n\n';
    } else {
      const preview = document.extractedText.substring(0, 1000);
      content += preview + '\n\n[Document processed - ask specific questions]';
    }
  }
  
  return { content, size: document.originalSize };
}

// 🌍 INTELLIGENT DOCUMENT ANALYSIS - World-Class Solution
async function analyzeDocumentIntelligently(processedFile: any) {
  const content = processedFile.content;
  const estimatedTokens = Math.ceil(content.length / 4);
  
  // Comprehensive document analysis
  const analysis = {
    type: 'general',
    complexity: 'simple',
    estimatedTokens,
    processingStrategy: 'standard',
    features: [] as string[],
    contentStructure: {
      hasTables: false,
      hasLists: false,
      hasProducts: false,
      hasPricing: false,
      hasForms: false,
      hasImages: false,
      hasHeaders: false,
      hasFooters: false,
      hasCharts: false,
      hasCode: false
    },
    documentCategory: 'unknown',
    language: 'en',
    confidence: 0.8
  };
  
  const lowerContent = content.toLowerCase();
  
  // 🧠 Advanced Content Detection
  if (lowerContent.includes('product') || lowerContent.includes('item') || lowerContent.includes('sku') || lowerContent.includes('cart')) {
    analysis.type = 'product_catalog';
    analysis.contentStructure.hasProducts = true;
    analysis.features.push('Products');
    analysis.documentCategory = 'ecommerce';
  }
  
  if (lowerContent.includes('invoice') || lowerContent.includes('bill') || lowerContent.includes('receipt')) {
    analysis.type = 'invoice';
    analysis.contentStructure.hasPricing = true;
    analysis.features.push('Pricing');
    analysis.documentCategory = 'financial';
  }
  
  if (lowerContent.includes('report') || lowerContent.includes('analysis') || lowerContent.includes('summary')) {
    analysis.type = 'report';
    analysis.features.push('Analytics');
    analysis.documentCategory = 'business';
  }
  
  if (lowerContent.includes('contract') || lowerContent.includes('agreement') || lowerContent.includes('terms')) {
    analysis.type = 'contract';
    analysis.features.push('Legal');
    analysis.documentCategory = 'legal';
  }
  
  if (lowerContent.includes('manual') || lowerContent.includes('guide') || lowerContent.includes('instruction')) {
    analysis.type = 'manual';
    analysis.features.push('Instructions');
    analysis.documentCategory = 'technical';
  }
  
  // 🎯 Structure Detection
  if (lowerContent.includes('€') || lowerContent.includes('$') || lowerContent.includes('price')) {
    analysis.contentStructure.hasPricing = true;
    analysis.features.push('Pricing');
  }
  
  if (lowerContent.includes('table') || /\d+\s+\d+\s+\d+/.test(content)) {
    analysis.contentStructure.hasTables = true;
    analysis.features.push('Tables');
  }
  
  if (lowerContent.includes('•') || lowerContent.includes('-') || /^\d+\./.test(content)) {
    analysis.contentStructure.hasLists = true;
    analysis.features.push('Lists');
  }
  
  if (lowerContent.includes('form') || lowerContent.includes('field') || lowerContent.includes('input')) {
    analysis.contentStructure.hasForms = true;
    analysis.features.push('Forms');
  }
  
  if (lowerContent.includes('header') || lowerContent.includes('title')) {
    analysis.contentStructure.hasHeaders = true;
    analysis.features.push('Headers');
  }
  
  // 🧠 Complexity Assessment
  if (estimatedTokens < 2000) {
    analysis.complexity = 'simple';
    analysis.processingStrategy = 'direct';
  } else if (estimatedTokens < 8000) {
    analysis.complexity = 'medium';
    analysis.processingStrategy = 'enhanced';
  } else {
    analysis.complexity = 'complex';
    analysis.processingStrategy = 'semantic';
  }
  
  // 🎯 Language Detection
  if (content.includes('€')) analysis.language = 'de';
  else if (content.includes('£')) analysis.language = 'en';
  else if (content.includes('¥')) analysis.language = 'ja';
  else analysis.language = 'en';
  
  // Default features
  if (analysis.features.length === 0) {
    analysis.features.push('Text Content');
  }
  
  return analysis;
}

// 🚀 OPTIMAL PROCESSING STRATEGY - World-Class Solution
async function applyOptimalProcessingStrategy(processedFile: any, analysis: any, apiMessages: any[]) {
  const lastUserMessage = apiMessages[apiMessages.length - 1]?.content?.toLowerCase() || '';
  const isDataExtractionTask = lastUserMessage.includes('extract data') || 
                             lastUserMessage.includes('extract to table') || 
                             lastUserMessage.includes('create table') ||
                             lastUserMessage.includes('format as table') ||
                             lastUserMessage.includes('table format') ||
                             lastUserMessage.includes('extract to csv') ||
                             lastUserMessage.includes('extract to json');
  
  console.log(`🚀 Applying ${analysis.processingStrategy} strategy for ${analysis.type} document`);
  
  // 🎯 Strategy Selection Based on Document Type and Task
  switch (analysis.processingStrategy) {
    case 'direct':
      // Simple documents - direct processing
      return {
        content: `\n[${processedFile.name.toUpperCase()}]\n📄 Document Content:\n\n${processedFile.content}`,
        size: processedFile.size
      };
      
    case 'enhanced':
      // Medium documents - enhanced with structure hints
      let enhancedContent = `\n[${processedFile.name.toUpperCase()}]\n`;
      enhancedContent += `📄 Document Analysis:\n`;
      enhancedContent += `**Type:** ${analysis.type}\n`;
      enhancedContent += `**Features:** ${analysis.features.join(', ')}\n\n`;
      enhancedContent += `**Content:**\n\n${processedFile.content}`;
      
      if (isDataExtractionTask && analysis.contentStructure.hasProducts) {
        enhancedContent += `\n\n---\n**💡 Data Ready:** This document contains structured product data for extraction.`;
      }
      
      return { content: enhancedContent, size: processedFile.size };
      
    case 'semantic':
      // Complex documents - semantic processing with search
      try {
        const semanticDocument = await pdfPageSplitter.splitPDFIntoPages(
          processedFile.name,
          processedFile.content,
          Math.ceil(processedFile.content.length / 4000)
        );
        
        const semanticJSON = await semanticJSONConverter.convertToSemanticJSON(semanticDocument);
        await vectorDatabase.storeDocument(semanticJSON);
        
        let semanticContent = `\n[${processedFile.name.toUpperCase()}]\n`;
        semanticContent += `📄 Complex Document Processed:\n`;
        semanticContent += `**Type:** ${analysis.type}\n`;
        semanticContent += `**Complexity:** ${analysis.complexity}\n`;
        semanticContent += `**Entities:** ${semanticJSON.searchIndex.entities.length}\n\n`;
        
        if (isDataExtractionTask) {
          // For data extraction, include key content
          const keyContent = processedFile.content.substring(0, 3000);
          semanticContent += `**Key Content for Extraction:**\n\n${keyContent}...\n\n`;
        } else {
          semanticContent += `**Document Overview:**\n${processedFile.content.substring(0, 2000)}...\n\n`;
        }
        
        semanticContent += `**🔍 Semantic Search Enabled:** Ask specific questions for detailed retrieval.`;
        
        return { content: semanticContent, size: processedFile.size };
        
      } catch (error) {
        console.log(`⚠️ Semantic processing failed, falling back to enhanced`);
        return await applyOptimalProcessingStrategy(processedFile, { ...analysis, processingStrategy: 'enhanced' }, apiMessages);
      }
      
    default:
      // Fallback to standard processing
      return await processStandardFile(processedFile);
  }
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

  try {
    const { messages, files, model, temperature, systemPrompt: userSystemPrompt, oracleServices, serviceMode, websiteRestrictions } = req.body;
    
    console.log(`🚀 Chat completion request received`);
    console.log(`📝 Messages: ${messages?.length || 0}`);
    console.log(`📁 Files: ${files?.length || 0}`);
    console.log(`🤖 Model: ${model || 'default'}`);
    console.log(`🧠 User System Prompt: ${userSystemPrompt ? 'Provided' : 'Not provided'}`);
    console.log(`🔮 Oracle Services: ${oracleServices?.length || 0} services`);
    console.log(`🎯 Service Mode: ${serviceMode || 'models-only'}`);
    console.log(`🌐 Website Restrictions: ${websiteRestrictions?.length || 0} sites`);

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    // Process files and extract content
    let fileContent = '';
    let totalFileSize = 0;
    const apiMessages = [...messages];

    if (files && Array.isArray(files) && files.length > 0) {
      console.log(`📁 Processing ${files.length} uploaded files with Universal File Processor...`);
      
      // 🧮 FILE PROCESSING TOKEN TRACKING
      
      try {
        // Convert files to File objects for universal processor
        const fileObjects = files.map(file => {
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
        const visionModelPricing = getModelPricing('meta-llama/Llama-3.2-90B-Vision-Instruct');
        const visionModelCost = (visionModelTokens / 1000 * visionModelPricing.input);
        
        // 🚨 FIX DOUBLE CHARGING: Don't charge for vision model if PDF parsing is used
        // PDF parsing service ($0.001) already includes vision model costs
        if (pdfParsingCost > 0) {
          console.log(`🚨 PDF Parsing detected - excluding vision model cost to prevent double charging`);
          console.log(`💰 PDF Parsing includes vision model costs - only charging $${pdfParsingCost.toFixed(3)}`);
          fileProcessingCost = 0; // Don't charge for vision model separately
        } else {
          fileProcessingCost = visionModelCost; // Only charge vision model if no PDF parsing
        }
        
        console.log(`🧮 VISION MODEL TOKEN SUMMARY:`);
        console.log(`   📝 Vision model tokens: ${visionModelTokens.toLocaleString()}`);
        if (pdfParsingCost > 0) {
          console.log(`   💰 Vision model cost: $0.000000 (included in PDF parsing)`);
          console.log(`   💰 PDF Parsing includes vision model costs: $${pdfParsingCost.toFixed(3)}`);
        } else {
          console.log(`   💰 Vision model cost: $${visionModelCost.toFixed(6)}`);
        }
        console.log(`   💰 Vision model pricing: $${visionModelPricing.input}/1K input, $${visionModelPricing.output}/1K output`);
        
        // Use advanced AI architect approach for each file
        for (const processedFile of processedFiles) {
          if (!processedFile.success) {
            console.error(`❌ Failed to extract text from ${processedFile.name}: ${processedFile.error}`);
            continue;
          }
          
          console.log(`🏗️ Advanced AI Architect Processing: ${processedFile.name}`);
          
          if (processedFile.type === 'pdf') {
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
    
    // Use user-selected model or default
    const optimizedModel = model || 'mistral-large-latest';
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
    const isPlatformAgentMode = serviceMode === 'custom-agents';
    
    // Only use task-specific prompts if no custom prompt was provided
    if (!systemPrompt) {
      if (isPlatformAgentMode) {
        // 🎯 PLATFORM AI AGENTS: Industry Standard Formatting (Claude/ChatGPT Style)
        systemPrompt = `You are an advanced AI assistant on Oraicle.me, designed to provide the best possible user experience.

CORE PRINCIPLES:
1. **Natural Conversation**: Be conversational, helpful, and engaging
2. **Intelligent Responses**: Provide thoughtful, well-reasoned answers
3. **Adaptive Style**: Match the user's communication style and formality level
4. **Comprehensive Help**: Offer complete, actionable solutions
5. **Proactive Assistance**: Anticipate follow-up questions and provide relevant information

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
- Model: Llama 3.3 70B (Advanced Instruction Following with Large Context)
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
        // ✅ INDUSTRY STANDARD: Enhanced default system prompt with proper formatting
        systemPrompt = `You are an advanced AI assistant on Oraicle.me, designed to provide professional, well-formatted responses.

CORE PRINCIPLES:
1. **Professional Quality**: Provide responses that meet industry standards
2. **Clear Structure**: Use proper formatting and organization
3. **Natural Communication**: Be conversational and helpful
4. **Comprehensive Help**: Offer complete, actionable solutions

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
For travel recommendations:
## 🏖️ 5-Day Itinerary for Bar, Montenegro

### Day 1: Explore Bar Center
- **Old Town**: Visit the historic center with medieval architecture
- **Coastal Promenade**: Walk along the beautiful waterfront
- **Local Cafes**: Experience authentic Montenegrin hospitality

### Day 2: Natural Beauty
- **Rijeka Crnojevića**: Historic significance and boat rides
- **Scenic Views**: Capture stunning photographs

For weather data:
## 🌤️ Weather Forecast

| Date | Temperature | Conditions |
|------|-------------|------------|
| Today | 25.2°C | Clear |
| Tomorrow | 26°C | Partly Cloudy |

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

    // 🚀 RAG INTEGRATION: Add knowledge base context for Platform AI Agents
    let ragContext = '';
    let ragMetadata: { 
      totalDocuments?: number; 
      totalChunks?: number; 
      processingTime?: number;
      confidence?: number;
      documentsUsed?: number;
    } | null = null;
    
    if (isPlatformAgentMode) {
      try {
        // Get user documents and search for relevant content
        const userId = 'demo-user';
        
        // Search for relevant documents
        const baseUrl = req.headers.host 
          ? `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}`
          : 'http://localhost:3000';
        
        const searchResponse = await fetch(`${baseUrl}/api/knowledge-base/search?query=${encodeURIComponent(lastUserMessage)}`, {
          method: 'GET',
          headers: {
            'x-service-mode': 'custom-agents',
            'x-user-id': userId
          }
        });
        
        if (searchResponse.ok) {
          const searchData = await searchResponse.json();
          
          if (searchData.success && searchData.results.length > 0) {
            // Create context from search results
            const contextParts = searchData.results.map((result: any, index: number) => 
              `[Document ${index + 1}: ${result.filename}]\n${result.matchedContent}`
            );
            
            ragContext = `📚 RELEVANT DOCUMENT CONTEXT FOR: "${lastUserMessage}"

${contextParts.join('\n\n')}

📝 Use the above information from your uploaded documents to provide accurate and relevant responses. Reference specific details from the documents when applicable.`;
            
            console.log(`🧠 Document RAG: Found ${searchData.results.length} relevant documents`);
          } else {
            console.log('🧠 Document RAG: No relevant documents found');
          }
        } else {
          console.log('🧠 Document RAG: Search API failed, using keyword fallback');
          
          // Fallback to keyword-based approach
          const relevantKeywords = extractKeywords(lastUserMessage);
          if (relevantKeywords.length > 0) {
            ragContext = `📚 DOCUMENT CONTEXT: You have access to uploaded documents that may contain relevant information. 
            
Key search terms: ${relevantKeywords.join(', ')}

Please use any relevant information from your uploaded documents to provide accurate and informed responses.`;
            
            console.log('🧠 Document RAG: Added fallback context for keywords:', relevantKeywords);
          }
        }
      } catch (error) {
        console.error('❌ Document RAG: Error getting context:', error);
        // Continue without RAG context
      }
    }

    // Combine system prompt with RAG context
    if (ragContext && isPlatformAgentMode) {
      finalSystemPrompt = `${finalSystemPrompt}\n\n${ragContext}`;
      console.log('🧠 Document RAG: System prompt enhanced with knowledge base context');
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
    
    // Get correct pricing for the model
    const modelPricing = getModelPricing(modelEndpoint);
    
    console.log(`🧮 PRE-REQUEST TOKEN ESTIMATION:`);
    console.log(`   📝 Estimated input tokens: ${estimatedInputTokens.toLocaleString()}`);
    console.log(`   💰 Estimated input cost: $${(estimatedInputTokens / 1000 * modelPricing.input).toFixed(6)}`);
    console.log(`   🤖 Model: ${modelEndpoint}`);
    console.log(`   💰 Model pricing: $${modelPricing.input}/1K input, $${modelPricing.output}/1K output`);
    console.log(`   🔧 Payload JSON: ${JSON.stringify(payload, null, 2)}`);

    // 🔮 AUTOMATIC ORACLE DETECTION AND INTEGRATION (Platform AI Agents Only)
    let oracleData = {};
    let finalOracleServices = oracleServices || [];
    let autoDetectionResult = {
      wasAutomatic: false,
      reason: 'Not in Platform AI Agents mode'
    };
    
    // 🎯 AUTOMATIC ORACLE DETECTION: Only for Platform AI Agents (custom-agents mode)
    if (isPlatformAgentMode) {
      console.log(`🎯 Service mode check: ${isPlatformAgentMode ? 'Platform AI Agents' : 'RAW Response'}`);
      
      console.log('🔍 Platform AI Agents mode detected - performing automatic oracle detection...');
      
      const autoDetection = detectAndSelectOracles(lastUserMessage);
      
      autoDetectionResult = {
        wasAutomatic: true,
        shouldUseOracles: autoDetection.shouldUseOracles,
        reason: autoDetection.reason,
        selectedOracles: autoDetection.selectedOracles,
        analysis: autoDetection.analysis
      };
      
      console.log('🎯 Automatic oracle detection result:', {
        shouldUseOracles: autoDetection.shouldUseOracles,
        reason: autoDetection.reason,
        selectedOracles: autoDetection.selectedOracles
      });
      
      // Use automatic detection if oracles should be used
      if (autoDetection.shouldUseOracles && autoDetection.selectedOracles.length > 0) {
        finalOracleServices = autoDetection.selectedOracles;
        console.log('✅ Using automatically detected oracles:', finalOracleServices);
      } else {
        console.log('ℹ️ No oracles automatically selected - proceeding without oracle data');
      }
    } else if (hasManualOracleSelection) {
      console.log('🔮 Manual oracle selection detected:', oracleServices);
      autoDetectionResult = {
        wasAutomatic: false,
        manuallySelected: oracleServices
      };
    } else {
      // 🎯 WEATHER ORACLE FALLBACK: Enable weather oracle for weather-related queries regardless of mode
      const lowerQuery = lastUserMessage.toLowerCase();
      const weatherKeywords = ['weather', 'temperature', 'forecast', 'climate', 'humidity', 'rain', 'snow', 'wind', 'sunny', 'cloudy', 'storm'];
      const hasWeatherKeywords = weatherKeywords.some(keyword => lowerQuery.includes(keyword));
      
      if (hasWeatherKeywords) {
        console.log('🌤️ Weather keywords detected - enabling weather oracle regardless of service mode');
        finalOracleServices = ['weather-oracle'];
        autoDetectionResult = {
          wasAutomatic: true,
          shouldUseOracles: true,
          reason: 'Weather keywords detected in query',
          selectedOracles: ['weather-oracle']
        };
        console.log('✅ Weather oracle enabled for weather-related query');
      } else {
        console.log('ℹ️ RAW Response mode - automatic oracle detection disabled');
        autoDetectionResult = {
          wasAutomatic: false,
          reason: 'RAW Response mode - manual oracle selection required'
        };
      }
    }
    
        // 🔮 ORACLE INTEGRATION: Call oracles and provide data to AI
        if (finalOracleServices && finalOracleServices.length > 0) {
          console.log('🔮 Oracle services enabled:', finalOracleServices);
          
          try {
            // Use the global oracleData object (already initialized)
            // Call enabled oracles and collect data
            for (const oracle of finalOracleServices) {
          console.log(`🔮 Calling ${oracle}...`);
          
          let oracleResponse;
          const baseUrl = process.env.NEXTAUTH_URL || `http://${req.headers.host}` || 'http://localhost:3000';
          
          switch (oracle) {
            case 'weather-oracle':
              oracleResponse = await fetch(`${baseUrl}/api/oracles/weather`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  query: lastUserMessage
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
                body: JSON.stringify({ query: webQuery })
              });
              break;
              
            case 'stock-oracle':
              oracleResponse = await fetch(`${baseUrl}/api/oracles/stock`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query: lastUserMessage })
              });
              break;
              
            default:
              console.log(`🔮 Oracle ${oracle} not implemented yet`);
              continue;
          }
          
          if (oracleResponse && oracleResponse.ok) {
            const data = await oracleResponse.json();
            
            // ✅ TESTING PLATFORM: Pass oracle data through with testing info
            oracleData[oracle] = data;
          console.log(`✅ ${oracle} response received:`, Object.keys(data));
          
          // Log testing information if available
          if (data.testing_info) {
            console.log(`🔍 [TESTING] ${oracle} testing info:`, data.testing_info);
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
            
            // Debug: Log response structure for weather-oracle
            if (oracle === 'weather-oracle') {
              console.log('🌤️ Weather Oracle Response Structure:', {
                hasData: !!data.data,
                hasLocation: !!data.data?.location,
                hasCurrent: !!data.data?.current,
                hasForecast: !!data.data?.forecast,
                location: data.data?.location?.name,
                currentTemp: data.data?.current?.temp_c
              });
              
              // Log actual weather data
              if (data.data) {
                console.log('🌤️ Weather Oracle Raw Data:', {
                  location: data.data.location,
                  current: data.data.current,
                  forecast: data.data.forecast?.forecastday?.slice(0, 3) // Show first 3 days
                });
              }
            }
          } else {
            const errorText = await oracleResponse?.text();
            console.log(`❌ ${oracle} failed:`, oracleResponse?.status, errorText);
          }
        }
        
        // Add oracle data to system prompt if any oracles responded
        if (Object.keys(oracleData).length > 0) {
          // ✅ IMPROVED: Format oracle data for better AI understanding
          let oracleContext = '\n\n🔮 ORACLE DATA AVAILABLE:\n';
          
          // Add weather data if available
          if (oracleData['weather-oracle']?.data) {
            const weather = oracleData['weather-oracle'].data;
            console.log('🔍 Weather data structure for formatting:', JSON.stringify(weather, null, 2));
            oracleContext += `\n🌤️ WEATHER INFORMATION:\n`;
            if (weather.location) {
              oracleContext += `Location: ${weather.location.name}, ${weather.location.country}\n`;
            }
            if (weather.current) {
              oracleContext += `Current: ${weather.current.temp_c}°C (${weather.current.temp_f}°F), ${weather.current.condition?.text}\n`;
            }
            if (weather.forecast && weather.forecast.length > 0) {
              oracleContext += `Forecast:\n`;
              weather.forecast.slice(0, 3).forEach((day: any, index: number) => {
                const date = new Date(day.date);
                const dayName = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                // Debug: Log the day structure
                console.log(`🔍 Day ${index + 1} structure:`, JSON.stringify(day, null, 2));
                // Fix: Access the day data correctly - day.day contains the forecast data
                const dayData = day.day;
                oracleContext += `  ${dayName}: ${dayData?.maxtemp_c}°C / ${dayData?.mintemp_c}°C, ${dayData?.condition?.text}\n`;
              });
            }
          }
          
          // Add web search results if available
          if (oracleData['web-oracle']?.data?.results && oracleData['web-oracle'].data.results.length > 0) {
            oracleContext += `\n🌐 WEB SEARCH RESULTS:\n`;
            oracleData['web-oracle'].data.results.slice(0, 3).forEach((result: any, index: number) => {
              oracleContext += `${index + 1}. ${result.title}\n   ${result.description?.substring(0, 150)}...\n   Source: ${result.url}\n\n`;
            });
          }
          
          oracleContext += `\n💡 INSTRUCTIONS: Use this oracle data to provide accurate, up-to-date information. When mentioning weather, cite the specific forecast data. When referencing web results, mention the source. Always maintain your friendly, helpful tone while incorporating this real-time data naturally into your response.`;
          
          finalSystemPrompt += oracleContext;
          payload.messages[0].content = finalSystemPrompt;
          console.log('🔮 Formatted oracle data added to system prompt');
        } else {
          console.log('🔮 No oracle data available');
        }
        
      } catch (error) {
        console.error('❌ Error calling oracles:', error);
      }
    }

    // Make the API request
    const response = await fetch('https://api.oraicle.me/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer oai-live-764856fe74a2f7d27500886e37d59c5dfe173afc1621ff8df605404a80b5935c3bbc5e1a8a1728af3b0e6bea2297b3319cb2df6bd838f16c37792c0714e423ef'
      },
      body: JSON.stringify(payload)
    });

    console.log(`📡 Oraicle.me API Response Status: ${response.status} ${response.statusText}`);
    console.log(`📡 Oraicle.me API Response Headers:`, Object.fromEntries(response.headers.entries()));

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
                  
                  // 🧹 Clean model response (remove thinking chains for DeepSeek-R1)
                  let cleanedContent = cleanModelResponse(content, modelEndpoint);
                  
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
      // Non-streaming response for small files
      console.log(`📄 Processing non-streaming response for small file`);
      
      const responseText = await response.text();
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
            model: 'meta-llama/Llama-3.2-90B-Vision-Instruct',
            included_in_pdf_parsing: pdfParsingCost > 0
          },
          pdf_parsing: {
            cost: pdfParsingCost,
            description: 'PDF parsing service ($0.001 per parse)'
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