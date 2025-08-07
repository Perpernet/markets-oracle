import { ProcessedDocument, DocumentMetadata } from './LlamaIndexManager';

export interface ProcessingOptions {
  chunkSize?: number;
  overlap?: number;
  preserveFormatting?: boolean;
  extractMetadata?: boolean;
  generateSummary?: boolean;
  language?: string;
}

export interface ProcessingResult {
  success: boolean;
  document?: ProcessedDocument;
  error?: string;
  processingTime: number;
  metadata?: {
    wordCount: number;
    paragraphCount: number;
    language?: string;
    summary?: string;
    extractedMetadata?: Record<string, any>;
  };
}

/**
 * Advanced Document Processor
 * 
 * Features:
 * - Multi-format support (PDF, TXT, DOCX, etc.)
 * - Intelligent content extraction
 * - Metadata extraction
 * - Language detection
 * - Content summarization
 * - Format preservation
 */
export class DocumentProcessor {
  private static instance: DocumentProcessor;

  private constructor() {}

  public static getInstance(): DocumentProcessor {
    if (!DocumentProcessor.instance) {
      DocumentProcessor.instance = new DocumentProcessor();
    }
    return DocumentProcessor.instance;
  }

  /**
   * Process a document with advanced features
   */
  public async processDocument(
    file: File | { name: string; content: string; type?: string; size?: number },
    userId: string,
    options: ProcessingOptions = {}
  ): Promise<ProcessingResult> {
    const startTime = Date.now();

    try {
      console.log(`📄 Processing document: ${file.name}`);

      // Extract content based on file type
      const content = await this.extractContent(file);

      // Detect language if not specified
      const language = options.language || await this.detectLanguage(content);

      // Extract metadata
      const extractedMetadata = options.extractMetadata 
        ? await this.extractMetadata(content, file)
        : {};

      // Generate summary if requested
      const summary = options.generateSummary 
        ? await this.generateSummary(content, language)
        : undefined;

      // Calculate document statistics
      const stats = this.calculateDocumentStats(content);

      // Create document metadata
      const metadata: DocumentMetadata = {
        filename: file.name,
        fileType: file.type || this.getFileTypeFromName(file.name),
        fileSize: file.size,
        userId,
        tags: this.generateTags(content, file.name),
        category: this.categorizeDocument(content, file.name),
        version: 1,
        processingStatus: 'completed',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Process with LlamaIndex manager
      const { llamaindexManager } = await import('./LlamaIndexManager');
      const processedDocument = await llamaindexManager.processDocument(content, metadata);

      const processingTime = Date.now() - startTime;

      console.log(`✅ Document processed successfully: ${file.name} (${processingTime}ms)`);

      return {
        success: true,
        document: processedDocument,
        processingTime,
        metadata: {
          wordCount: stats.wordCount,
          paragraphCount: stats.paragraphCount,
          language,
          summary,
          extractedMetadata,
        },
      };
    } catch (error) {
      const processingTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      console.error(`❌ Failed to process document ${file.name}:`, error);

      return {
        success: false,
        error: errorMessage,
        processingTime,
      };
    }
  }

  /**
   * Extract content from different file types
   */
  private async extractContent(file: File | { name: string; content: string; type?: string; size?: number }): Promise<string> {
    // If it's already a content object, return the content directly
    if ('content' in file && typeof file.content === 'string') {
      return file.content;
    }

    // Otherwise, treat it as a File object
    const fileType = file.type || this.getFileTypeFromName(file.name);

    switch (fileType.toLowerCase()) {
      case 'text/plain':
      case 'txt':
        return await this.extractTextContent(file as File);

      case 'application/pdf':
      case 'pdf':
        return await this.extractPdfContent(file as File);

      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      case 'docx':
        return await this.extractDocxContent(file as File);

      case 'application/json':
      case 'json':
        return await this.extractJsonContent(file as File);

      case 'text/csv':
      case 'csv':
        return await this.extractCsvContent(file as File);

      default:
        // Try to extract as text
        return await this.extractTextContent(file as File);
    }
  }

  /**
   * Extract text content from file
   */
  private async extractTextContent(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        resolve(this.cleanTextContent(content));
      };
      reader.onerror = () => reject(new Error('Failed to read text file'));
      reader.readAsText(file);
    });
  }

  /**
   * Extract PDF content
   */
  private async extractPdfContent(file: File): Promise<string> {
    try {
      // For now, we'll use a simple approach
      // In the future, this will use a proper PDF parser
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      
      // Simple text extraction (basic implementation)
      let text = '';
      for (let i = 0; i < uint8Array.length; i++) {
        if (uint8Array[i] >= 32 && uint8Array[i] <= 126) {
          text += String.fromCharCode(uint8Array[i]);
        }
      }
      
      return this.cleanTextContent(text);
    } catch (error) {
      throw new Error(`Failed to extract PDF content: ${error}`);
    }
  }

  /**
   * Extract DOCX content
   */
  private async extractDocxContent(file: File): Promise<string> {
    try {
      // For now, we'll use a simple approach
      // In the future, this will use a proper DOCX parser
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      
      // Simple text extraction (basic implementation)
      let text = '';
      for (let i = 0; i < uint8Array.length; i++) {
        if (uint8Array[i] >= 32 && uint8Array[i] <= 126) {
          text += String.fromCharCode(uint8Array[i]);
        }
      }
      
      return this.cleanTextContent(text);
    } catch (error) {
      throw new Error(`Failed to extract DOCX content: ${error}`);
    }
  }

  /**
   * Extract JSON content
   */
  private async extractJsonContent(file: File): Promise<string> {
    try {
      const text = await this.extractTextContent(file);
      const json = JSON.parse(text);
      
      // Convert JSON to readable text
      return this.jsonToText(json);
    } catch (error) {
      throw new Error(`Failed to extract JSON content: ${error}`);
    }
  }

  /**
   * Extract CSV content
   */
  private async extractCsvContent(file: File): Promise<string> {
    try {
      const text = await this.extractTextContent(file);
      const lines = text.split('\n');
      
      // Convert CSV to readable text
      return this.csvToText(lines);
    } catch (error) {
      throw new Error(`Failed to extract CSV content: ${error}`);
    }
  }

  /**
   * Clean and normalize text content
   */
  private cleanTextContent(content: string): string {
    return content
      .replace(/\r\n/g, '\n') // Normalize line endings
      .replace(/\r/g, '\n') // Handle old Mac line endings
      .replace(/\t/g, ' ') // Replace tabs with spaces
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  }

  /**
   * Convert JSON to readable text
   */
  private jsonToText(json: any, indent: number = 0): string {
    const spaces = ' '.repeat(indent * 2);
    
    if (typeof json === 'string') {
      return json;
    } else if (typeof json === 'number' || typeof json === 'boolean') {
      return json.toString();
    } else if (Array.isArray(json)) {
      return json.map(item => this.jsonToText(item, indent + 1)).join('\n');
    } else if (typeof json === 'object' && json !== null) {
      const lines: string[] = [];
      for (const [key, value] of Object.entries(json)) {
        const formattedValue = this.jsonToText(value, indent + 1);
        lines.push(`${spaces}${key}: ${formattedValue}`);
      }
      return lines.join('\n');
    }
    
    return '';
  }

  /**
   * Convert CSV to readable text
   */
  private csvToText(lines: string[]): string {
    if (lines.length === 0) return '';
    
    const headers = lines[0].split(',').map(h => h.trim());
    const rows = lines.slice(1).filter(line => line.trim().length > 0);
    
    const textLines: string[] = [];
    
    for (const row of rows) {
      const values = row.split(',').map(v => v.trim());
      const rowText = headers.map((header, index) => 
        `${header}: ${values[index] || ''}`
      ).join(', ');
      textLines.push(rowText);
    }
    
    return textLines.join('\n');
  }

  /**
   * Detect language of content
   */
  private async detectLanguage(content: string): Promise<string> {
    // Simple language detection based on common words
    const text = content.toLowerCase();
    
    // Common words in different languages
    const languagePatterns = {
      'en': ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'],
      'es': ['el', 'la', 'de', 'que', 'y', 'a', 'en', 'un', 'es', 'se', 'no', 'te', 'lo'],
      'fr': ['le', 'la', 'de', 'et', 'un', 'une', 'est', 'pour', 'dans', 'sur', 'avec'],
      'de': ['der', 'die', 'das', 'und', 'in', 'den', 'von', 'zu', 'mit', 'sich'],
      'it': ['il', 'la', 'di', 'e', 'un', 'una', 'è', 'per', 'in', 'con', 'su'],
      'pt': ['o', 'a', 'de', 'e', 'um', 'uma', 'é', 'para', 'em', 'com', 'por'],
      'ru': ['и', 'в', 'не', 'на', 'я', 'быть', 'тот', 'он', 'оно', 'она'],
      'zh': ['的', '是', '在', '有', '和', '了', '不', '人', '我', '他', '她'],
      'ja': ['の', 'は', 'に', 'を', 'が', 'で', 'と', 'も', 'から', 'まで'],
      'ko': ['의', '이', '가', '을', '를', '에', '에서', '로', '으로', '와', '과'],
    };

    let maxScore = 0;
    let detectedLanguage = 'en'; // Default to English

    for (const [lang, words] of Object.entries(languagePatterns)) {
      let score = 0;
      for (const word of words) {
        if (text.includes(word)) {
          score++;
        }
      }
      
      if (score > maxScore) {
        maxScore = score;
        detectedLanguage = lang;
      }
    }

    return detectedLanguage;
  }

  /**
   * Extract metadata from content
   */
  private async extractMetadata(content: string, file: File | { name: string; content: string; type?: string; size?: number }): Promise<Record<string, any>> {
    const metadata: Record<string, any> = {};

    // Extract title (first line or first heading)
    const lines = content.split('\n').filter(line => line.trim().length > 0);
    if (lines.length > 0) {
      const firstLine = lines[0].trim();
      if (firstLine.length < 100) { // Likely a title
        metadata.title = firstLine;
      }
    }

    // Extract author (look for common patterns)
    const authorPatterns = [
      /author[:\s]+([^\n]+)/i,
      /by[:\s]+([^\n]+)/i,
      /written by[:\s]+([^\n]+)/i,
    ];

    for (const pattern of authorPatterns) {
      const match = content.match(pattern);
      if (match) {
        metadata.author = match[1].trim();
        break;
      }
    }

    // Extract date
    const datePatterns = [
      /(\d{1,2}\/\d{1,2}\/\d{4})/,
      /(\d{4}-\d{1,2}-\d{1,2})/,
      /(\d{1,2}\.\d{1,2}\.\d{4})/,
    ];

    for (const pattern of datePatterns) {
      const match = content.match(pattern);
      if (match) {
        metadata.date = match[1];
        break;
      }
    }

    // Extract keywords (common words that appear frequently)
    const words = content.toLowerCase().match(/\b\w+\b/g) || [];
    const wordCount: Record<string, number> = {};
    
    for (const word of words) {
      if (word.length > 3) { // Skip short words
        wordCount[word] = (wordCount[word] || 0) + 1;
      }
    }

    // Get top keywords
    const keywords = Object.entries(wordCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([word]) => word);

    metadata.keywords = keywords;

    return metadata;
  }

  /**
   * Generate summary of content
   */
  private async generateSummary(content: string, language: string): Promise<string> {
    // Simple summary generation (first few sentences)
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    if (sentences.length <= 3) {
      return content;
    }

    // Take first 3 sentences as summary
    const summary = sentences.slice(0, 3).join('. ') + '.';
    
    // Truncate if too long
    return summary.length > 500 ? summary.substring(0, 500) + '...' : summary;
  }

  /**
   * Calculate document statistics
   */
  private calculateDocumentStats(content: string): { wordCount: number; paragraphCount: number } {
    const words = content.match(/\b\w+\b/g) || [];
    const paragraphs = content.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    
    return {
      wordCount: words.length,
      paragraphCount: paragraphs.length,
    };
  }

  /**
   * Generate tags based on content and filename
   */
  private generateTags(content: string, filename: string): string[] {
    const tags: string[] = [];
    
    // Add file type tag
    const fileType = this.getFileTypeFromName(filename);
    tags.push(fileType);
    
    // Add content-based tags
    const text = content.toLowerCase();
    
    if (text.includes('api') || text.includes('endpoint')) tags.push('api');
    if (text.includes('database') || text.includes('sql')) tags.push('database');
    if (text.includes('frontend') || text.includes('react')) tags.push('frontend');
    if (text.includes('backend') || text.includes('server')) tags.push('backend');
    if (text.includes('ai') || text.includes('machine learning')) tags.push('ai');
    if (text.includes('documentation') || text.includes('guide')) tags.push('documentation');
    if (text.includes('code') || text.includes('function')) tags.push('code');
    
    return [...new Set(tags)]; // Remove duplicates
  }

  /**
   * Categorize document based on content
   */
  private categorizeDocument(content: string, filename: string): string {
    const text = content.toLowerCase();
    
    if (text.includes('api') || text.includes('endpoint')) return 'api';
    if (text.includes('database') || text.includes('sql')) return 'database';
    if (text.includes('frontend') || text.includes('react')) return 'frontend';
    if (text.includes('backend') || text.includes('server')) return 'backend';
    if (text.includes('ai') || text.includes('machine learning')) return 'ai';
    if (text.includes('documentation') || text.includes('guide')) return 'documentation';
    if (text.includes('code') || text.includes('function')) return 'code';
    
    return 'general';
  }

  /**
   * Get file type from filename
   */
  private getFileTypeFromName(filename: string): string {
    const extension = filename.split('.').pop()?.toLowerCase();
    
    switch (extension) {
      case 'txt': return 'text';
      case 'pdf': return 'pdf';
      case 'docx': return 'document';
      case 'json': return 'json';
      case 'csv': return 'csv';
      case 'md': return 'markdown';
      case 'html': return 'html';
      case 'xml': return 'xml';
      default: return 'unknown';
    }
  }
}

// Export singleton instance
export const documentProcessor = DocumentProcessor.getInstance(); 