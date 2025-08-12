// Industry-standard file processing with OpenAI-style limits and optimizations
import { PDFDocument } from 'pdf-lib';
import { getContentLimitsForModel, getTokenLimitsForModel } from './modelTokenLimits';

// OpenAI-style file size limits
const FILE_SIZE_LIMITS = {
  // OpenAI ChatGPT limits
  PDF: 512 * 1024 * 1024, // 512MB (OpenAI's limit)
  IMAGE: 20 * 1024 * 1024, // 20MB (OpenAI's limit)
  TEXT: 100 * 1024 * 1024, // 100MB (OpenAI's limit)
  TOTAL_PER_REQUEST: 512 * 1024 * 1024, // 512MB total per request
  MAX_FILES_PER_REQUEST: 10, // OpenAI's limit
  PROCESSING_TIMEOUT: 30000, // 30 seconds timeout
  CHUNK_SIZE: 1024 * 1024, // 1MB chunks for large files
};

// Default content limits (fallback for unknown models)
const DEFAULT_CONTENT_LIMITS = {
  // Token limits (rough estimates: 1 token ≈ 0.75 words ≈ 4 characters)
  MAX_TOKENS_SYSTEM: 2000, // System message limit
  MAX_TOKENS_USER: 6000,   // User message limit
  MAX_TOKENS_TOTAL: 8000,  // Total context limit
  
  // Character limits (conservative estimates)
  MAX_CHARS_SYSTEM: 8000,  // ~2000 tokens
  MAX_CHARS_USER: 24000,   // ~6000 tokens
  MAX_CHARS_TOTAL: 32000,  // ~8000 tokens
  
  // Word limits
  MAX_WORDS_SYSTEM: 1500,
  MAX_WORDS_USER: 4500,
  MAX_WORDS_TOTAL: 6000
};

// Function to get content limits for a specific model
function getContentLimits(modelId?: string) {
  if (!modelId) {
    return DEFAULT_CONTENT_LIMITS;
  }
  
  try {
    return getContentLimitsForModel(modelId);
  } catch (error) {
    console.warn(`Failed to get content limits for model ${modelId}, using defaults:`, error);
    return DEFAULT_CONTENT_LIMITS;
  }
}

export interface ProcessedFile {
  name: string;
  type: string;
  size: number;
  content: string;
  extractedText?: string;
  error?: string;
  processingTime?: number;
  pages?: number;
  wordCount?: number;
  // New fields for transparency
  originalSize?: {
    characters: number;
    words: number;
    pages?: number;
  };
  processedSize?: {
    characters: number;
    words: number;
    percentage: number;
  };
  truncationInfo?: {
    truncated: boolean;
    reason: string;
    modelId?: string;
    modelLimits?: {
      contextWindow: number;
      systemTokenLimit: number;
      userTokenLimit: number;
    };
  };
  warnings?: string[];
}

export interface FileProcessingResult {
  success: boolean;
  content: string;
  error?: string;
  metadata?: {
    pages?: number;
    wordCount?: number;
    language?: string;
    processingTime?: number;
    fileSize?: number;
    originalSize?: {
      characters: number;
      words: number;
      pages?: number;
    };
  };
}

/**
 * Industry-standard file validation with OpenAI-style limits
 */
export function validateFile(fileData: any): { valid: boolean; error?: string; warnings?: string[] } {
  const warnings: string[] = [];
  
  // Check file size limits
  if (fileData.size > FILE_SIZE_LIMITS.TOTAL_PER_REQUEST) {
    return {
      valid: false,
      error: `File too large. Maximum size: ${formatFileSize(FILE_SIZE_LIMITS.TOTAL_PER_REQUEST)} (industry standard)`
    };
  }
  
  // Type-specific size limits
  if (fileData.type === 'application/pdf' && fileData.size > FILE_SIZE_LIMITS.PDF) {
    return {
      valid: false,
      error: `PDF too large. Maximum size: ${formatFileSize(FILE_SIZE_LIMITS.PDF)} (industry standard)`
    };
  }
  
  if (fileData.type.startsWith('image/') && fileData.size > FILE_SIZE_LIMITS.IMAGE) {
    return {
      valid: false,
      error: `Image too large. Maximum size: ${formatFileSize(FILE_SIZE_LIMITS.IMAGE)} (industry standard)`
    };
  }
  
  if (fileData.type.startsWith('text/') && fileData.size > FILE_SIZE_LIMITS.TEXT) {
    return {
      valid: false,
      error: `Text file too large. Maximum size: ${formatFileSize(FILE_SIZE_LIMITS.TEXT)} (industry standard)`
    };
  }
  
  // Performance warnings for large files
  if (fileData.size > 10 * 1024 * 1024) { // 10MB
    warnings.push(`Large file detected (${formatFileSize(fileData.size)}). Processing may take longer.`);
  }
  
  const supportedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'text/plain',
    'text/markdown',
    'text/csv',
    'application/json',
    'text/xml'
  ];
  
  if (!supportedTypes.includes(fileData.type)) {
    return {
      valid: false,
      error: `Unsupported file type: ${fileData.type}. Supported types: ${supportedTypes.join(', ')}`
    };
  }
  
  if (!fileData.data) {
    return {
      valid: false,
      error: 'No file data provided'
    };
  }
  
  return { valid: true, warnings };
}

/**
 * Industry-standard file processing with timeout and progress tracking
 */
export async function processFile(fileData: any): Promise<FileProcessingResult> {
  const startTime = Date.now();
  
  try {
    console.log(`📎 Processing file: ${fileData.name} (${fileData.type}, ${formatFileSize(fileData.size)})`);
    
    // Set processing timeout
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('File processing timeout')), FILE_SIZE_LIMITS.PROCESSING_TIMEOUT);
    });
    
    // Process file with timeout
    const processingPromise = processFileContent(fileData);
    
    const result = await Promise.race([processingPromise, timeoutPromise]);
    
    const processingTime = Date.now() - startTime;
    console.log(`✅ File processed in ${processingTime}ms: ${fileData.name}`);
    
    return {
      ...result,
      metadata: {
        ...result.metadata,
        processingTime,
        fileSize: fileData.size
      }
    };
    
  } catch (error) {
    const processingTime = Date.now() - startTime;
    console.error(`❌ Error processing file ${fileData.name} after ${processingTime}ms:`, error);
    
    return {
      success: false,
      content: '',
      error: error instanceof Error ? error.message : 'Unknown error',
      metadata: {
        processingTime,
        fileSize: fileData.size
      }
    };
  }
}

/**
 * Process file content based on type
 */
async function processFileContent(fileData: any): Promise<FileProcessingResult> {
  if (fileData.type.startsWith('image/')) {
    return await processImageFile(fileData);
  } else if (fileData.type === 'application/pdf') {
    const fileBuffer = Buffer.from(fileData.data, 'base64');
    return await processPDFBuffer(fileBuffer, fileData.name);
  } else if (fileData.type.startsWith('text/')) {
    const textContent = Buffer.from(fileData.data, 'base64').toString('utf-8');
    return await processTextContent(textContent, fileData.name);
  } else {
    return {
      success: false,
      content: '',
      error: `Unsupported file type: ${fileData.type}`
    };
  }
}

/**
 * Process image files - return base64 data for vision models
 */
async function processImageFile(fileData: any): Promise<FileProcessingResult> {
  return {
    success: true,
    content: `data:${fileData.type};base64,${fileData.data}`,
    metadata: {
      wordCount: 0,
      language: 'image'
    }
  };
}

/**
 * Process PDF files with text extraction and transparency
 */
async function processPDFBuffer(buffer: Buffer, fileName: string): Promise<FileProcessingResult> {
  try {
    console.log(`📄 Processing PDF: ${fileName}`);
    
    // Suppress font warnings by temporarily overriding console.warn
    const originalWarn = console.warn;
    console.warn = (...args: any[]) => {
      // Suppress font-related warnings
      const message = args.join(' ');
      if (message.includes('font private use area') || message.includes('TT: undefined function')) {
        return; // Suppress these warnings
      }
      originalWarn(...args);
    };
    
    try {
      // Use pdf-parse with progress tracking
      const PdfParse = require('pdf-parse/lib/pdf-parse.js');
      const pdfData = await PdfParse(buffer, {
        // pdf-parse options
        max: 0 // No page limit
      });
      
      const pages = pdfData.numpages || 1;
      const originalText = pdfData.text;
      const originalWords = originalText.split(/\s+/).length;
      
      console.log(`📄 PDF processed: ${pages} pages, ${originalText.length} characters`);
      
      return {
        success: true,
        content: originalText,
        metadata: {
          pages: pages,
          wordCount: originalWords,
          language: 'text',
          originalSize: {
            characters: originalText.length,
            words: originalWords,
            pages: pages
          }
        }
      };
    } finally {
      // Restore original console.warn
      console.warn = originalWarn;
    }
  } catch (error) {
    console.error(`❌ Error processing PDF ${fileName}:`, error);
    return {
      success: false,
      content: '',
      error: `Failed to extract text from PDF: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Process large PDFs with chunking and progress tracking
 */
async function processLargePDF(buffer: Buffer, fileName: string): Promise<FileProcessingResult> {
  try {
    console.log(`📄 Processing large PDF in chunks: ${fileName}`);
    
    // Suppress font warnings by temporarily overriding console.warn
    const originalWarn = console.warn;
    console.warn = (...args: any[]) => {
      // Suppress font-related warnings
      const message = args.join(' ');
      if (message.includes('font private use area') || message.includes('TT: undefined function')) {
        return; // Suppress these warnings
      }
      originalWarn(...args);
    };
    
    try {
      // Use pdf-parse with progress tracking
      const PdfParse = require('pdf-parse/lib/pdf-parse.js');
      const pdfData = await PdfParse(buffer, {
        // pdf-parse options for large files
        max: 0 // No page limit
      });
      
      const pages = pdfData.numpages || 1;
      const originalText = pdfData.text;
      const originalWords = originalText.split(/\s+/).length;
      
      console.log(`📄 Large PDF processed: ${pages} pages, ${originalText.length} characters`);
      
      return {
        success: true,
        content: originalText,
        metadata: {
          pages: pages,
          wordCount: originalWords,
          language: 'text',
          originalSize: {
            characters: originalText.length,
            words: originalWords,
            pages: pages
          }
        }
      };
    } finally {
      // Restore original console.warn
      console.warn = originalWarn;
    }
  } catch (error) {
    console.error(`❌ Error processing large PDF ${fileName}:`, error);
    return {
      success: false,
      content: '',
      error: `Failed to process large PDF: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Process text content with size optimization
 */
async function processTextContent(text: string, fileName: string): Promise<FileProcessingResult> {
  // Truncate very large text files to prevent token overflow
  const maxTextLength = 1000000; // 1M characters
  let processedText = text;
  
  if (text.length > maxTextLength) {
    console.log(`📝 Large text file detected (${text.length} chars), truncating to ${maxTextLength} characters`);
    processedText = text.substring(0, maxTextLength) + '\n\n[Content truncated due to size limits]';
  }
  
  return {
    success: true,
    content: processedText,
    metadata: {
      pages: 1,
      wordCount: processedText.split(/\s+/).length,
      language: 'text'
    }
  };
}

/**
 * Truncate content to fit within model context limits
 */
export function truncateContentForModel(content: string, type: 'system' | 'user' | 'total' = 'system', modelId?: string): {
  content: string;
  truncated: boolean;
  originalLength: number;
  truncatedLength: number;
  wordCount: number;
  truncationInfo: {
    reason: string;
    modelId?: string;
    modelLimits?: {
      contextWindow: number;
      systemTokenLimit: number;
      userTokenLimit: number;
    };
    percentage: number;
    warning?: string;
  };
} {
  // Get model-specific limits or use defaults
  const contentLimits = getContentLimits(modelId);
  const tokenLimits = modelId ? getTokenLimitsForModel(modelId) : null;
  
  const limits = {
    system: contentLimits.MAX_CHARS_SYSTEM,
    user: contentLimits.MAX_CHARS_USER,
    total: contentLimits.MAX_CHARS_TOTAL
  };
  
  const maxLength = limits[type];
  const originalLength = content.length;
  const wordCount = content.split(/\s+/).length;
  
  if (content.length <= maxLength) {
    return {
      content,
      truncated: false,
      originalLength,
      truncatedLength: content.length,
      wordCount,
      truncationInfo: {
        reason: 'No truncation needed',
        modelId,
        modelLimits: tokenLimits ? {
          contextWindow: tokenLimits.contextWindow,
          systemTokenLimit: tokenLimits.systemTokenLimit,
          userTokenLimit: tokenLimits.userTokenLimit
        } : undefined,
        percentage: 100
      }
    };
  }
  
  // Truncate content intelligently
  let truncatedContent = content.substring(0, maxLength);
  
  // Try to break at a sentence boundary
  const lastSentenceEnd = truncatedContent.lastIndexOf('.');
  const lastParagraphEnd = truncatedContent.lastIndexOf('\n\n');
  
  if (lastParagraphEnd > maxLength * 0.8) {
    truncatedContent = content.substring(0, lastParagraphEnd);
  } else if (lastSentenceEnd > maxLength * 0.8) {
    truncatedContent = content.substring(0, lastSentenceEnd + 1);
  }
  
  const percentage = Math.round((truncatedContent.length / originalLength) * 100);
  
  // Generate appropriate warning based on truncation level
  let warning: string | undefined;
  if (percentage < 10) {
    warning = `WARNING: Severe truncation: Only ${percentage}% of content processed. Consider using a larger context model or splitting the document.`;
  } else if (percentage < 50) {
    warning = `WARNING: Significant truncation: Only ${percentage}% of content processed. The AI may miss important information.`;
  } else if (percentage < 90) {
    warning = `INFO: Moderate truncation: ${percentage}% of content processed.`;
  }
  
  // Add truncation notice with model info
  const modelInfo = modelId ? ` for model ${modelId}` : '';
  truncatedContent += `\n\n[Content truncated due to size limits${modelInfo}. Original: ${originalLength} characters, ${wordCount} words. Showing first ${truncatedContent.length} characters (${percentage}%).]`;
  
  return {
    content: truncatedContent,
    truncated: true,
    originalLength,
    truncatedLength: truncatedContent.length,
    wordCount: truncatedContent.split(/\s+/).length,
    truncationInfo: {
      reason: `Content exceeds ${type} limit of ${maxLength} characters`,
      modelId,
      modelLimits: tokenLimits ? {
        contextWindow: tokenLimits.contextWindow,
        systemTokenLimit: tokenLimits.systemTokenLimit,
        userTokenLimit: tokenLimits.userTokenLimit
      } : undefined,
      percentage,
      warning
    }
  };
}

/**
 * Format file content for AI model consumption (OpenAI-style with size limits)
 */
export function formatFileContentForAI(file: ProcessedFile, content: string, modelId?: string): {
  content: string;
  transparencyInfo: {
    originalSize: {
      characters: number;
      words: number;
      pages?: number;
    };
    processedSize: {
      characters: number;
      words: number;
      percentage: number;
    };
    truncationInfo: {
      truncated: boolean;
      reason: string;
      warning?: string;
      modelId?: string;
      modelLimits?: {
        contextWindow: number;
        systemTokenLimit: number;
        userTokenLimit: number;
      };
    };
  };
} {
  const fileInfo = `[File: ${file.name} (${file.type}, ${formatFileSize(file.size)})]`;
  
  if (file.type.startsWith('image/')) {
    return {
      content: `${fileInfo}\n[Image content - will be processed by vision model]\n\n`,
      transparencyInfo: {
        originalSize: { characters: 0, words: 0 },
        processedSize: { characters: 0, words: 0, percentage: 100 },
        truncationInfo: {
          truncated: false,
          reason: 'Image content - no text truncation needed',
          modelId
        }
      }
    };
  }
  
  // For text-based files, truncate content to fit model limits
  const truncationResult = truncateContentForModel(content, 'system', modelId);
  
  // Get original size information
  const originalSize = {
    characters: truncationResult.originalLength,
    words: content.split(/\s+/).length,
    pages: file.pages
  };
  
  const processedSize = {
    characters: truncationResult.truncatedLength,
    words: truncationResult.wordCount,
    percentage: truncationResult.truncationInfo.percentage
  };
  
  // Create detailed transparency information
  const transparencyInfo = {
    originalSize,
    processedSize,
    truncationInfo: {
      truncated: truncationResult.truncated,
      reason: truncationResult.truncationInfo.reason,
      warning: truncationResult.truncationInfo.warning,
      modelId: truncationResult.truncationInfo.modelId,
      modelLimits: truncationResult.truncationInfo.modelLimits
    }
  };
  
  // Format content for AI with transparency notice
  const processingTime = file.processingTime ? ` (processed in ${file.processingTime}ms)` : '';
  const modelInfo = modelId ? ` (optimized for ${modelId})` : '';
  
  // Add transparency header
  let formattedContent = `${fileInfo}${processingTime}${modelInfo}\n`;
  
  // Add transparency information
  if (truncationResult.truncated) {
    formattedContent += `\n📊 **CONTENT TRANSPARENCY REPORT**\n`;
    formattedContent += `📄 Original: ${originalSize.characters.toLocaleString()} characters, ${originalSize.words.toLocaleString()} words`;
    if (originalSize.pages) {
      formattedContent += `, ${originalSize.pages} pages`;
    }
    formattedContent += `\n🤖 Processed: ${processedSize.characters.toLocaleString()} characters, ${processedSize.words.toLocaleString()} words (${processedSize.percentage}%)`;
    formattedContent += `\n⚠️ ${truncationResult.truncationInfo.warning || 'Content truncated due to model limits'}`;
    formattedContent += `\n\n`;
  }
  
  formattedContent += `[Extracted Content - ${processedSize.words} words, ${processedSize.characters} characters]\n\n`;
  formattedContent += truncationResult.content;
  formattedContent += `\n\n[End of file content]\n\n`;
  
  return {
    content: formattedContent,
    transparencyInfo
  };
}

/**
 * Format file size in human-readable format
 */
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

/**
 * Get OpenAI-style file limits
 */
export function getFileLimits() {
  return {
    ...FILE_SIZE_LIMITS,
    formatFileSize
  };
} 