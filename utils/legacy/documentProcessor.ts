// Industry-Standard Document Processor (OpenAI/Claude Style)
import { v4 as uuidv4 } from 'uuid';

export interface DocumentChunk {
  id: string;
  content: string;
  tokens: number;
  startIndex: number;
  endIndex: number;
  metadata: {
    pageNumber?: number;
    sectionType: 'header' | 'content' | 'table' | 'list' | 'product' | 'pricing' | 'summary';
    keywords: string[];
  };
}

export interface ProcessedDocument {
  id: string;
  filename: string;
  originalSize: number;
  extractedText: string;
  totalTokens: number;
  chunks: DocumentChunk[];
  structuredData: {
    tables: any[];
    products: any[];
    pricing: any[];
    headers: string[];
    lists: any[];
    summary?: string;
    metadata: {
      title?: string;
      author?: string;
      date?: string;
      pages?: number;
      language?: string;
    };
  };
  processingStrategy: 'full' | 'chunked' | 'summary';
  createdAt: Date;
}

export class DocumentProcessor {
  private static instance: DocumentProcessor;
  
  // Industry-standard token limits
  private readonly CHUNK_SIZE = 4000; // ~1000 tokens per chunk
  private readonly OVERLAP_SIZE = 200; // ~50 tokens overlap
  private readonly MAX_TOKENS_FOR_FULL = 6000; // ~1500 tokens for full processing
  private readonly MAX_TOKENS_FOR_SUMMARY = 12000; // ~3000 tokens for summary

  static getInstance(): DocumentProcessor {
    if (!DocumentProcessor.instance) {
      DocumentProcessor.instance = new DocumentProcessor();
    }
    return DocumentProcessor.instance;
  }

  /**
   * Industry-standard document processing (OpenAI/Claude style)
   */
  async processDocument(
    filename: string,
    fileSize: number,
    extractedText: string,
    structuredData?: any
  ): Promise<ProcessedDocument> {
    console.log(`🏭 Industry-Standard Document Processing: ${filename}`);
    console.log(`📊 File size: ${(fileSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`📝 Extracted text: ${extractedText.length.toLocaleString()} characters`);

    // Calculate tokens (industry standard: ~4 characters per token)
    const totalTokens = Math.ceil(extractedText.length / 4);
    console.log(`🎯 Estimated tokens: ${totalTokens.toLocaleString()}`);

    // Determine processing strategy (OpenAI/Claude approach)
    const processingStrategy = this.determineProcessingStrategy(totalTokens);
    console.log(`🎯 Processing strategy: ${processingStrategy.toUpperCase()}`);

    // Create document chunks if needed
    const chunks = processingStrategy === 'chunked' 
      ? this.createDocumentChunks(extractedText)
      : [];

    // Extract structured data if not provided
    const finalStructuredData = structuredData || this.extractStructuredData(extractedText);

    // Generate summary for large documents
    if (processingStrategy === 'summary' && !finalStructuredData.summary) {
      finalStructuredData.summary = this.generateSummary(extractedText);
    }

    const document: ProcessedDocument = {
      id: uuidv4(),
      filename,
      originalSize: fileSize,
      extractedText,
      totalTokens,
      chunks,
      structuredData: finalStructuredData,
      processingStrategy,
      createdAt: new Date()
    };

    console.log(`✅ Document processed successfully`);
    console.log(`📊 Strategy: ${processingStrategy}`);
    console.log(`🔪 Chunks: ${chunks.length}`);
    console.log(`📋 Structured data: ${Object.keys(finalStructuredData).length} types`);

    return document;
  }

  /**
   * Determine processing strategy based on token count (OpenAI/Claude style)
   */
  private determineProcessingStrategy(totalTokens: number): 'full' | 'chunked' | 'summary' {
    if (totalTokens <= this.MAX_TOKENS_FOR_FULL) {
      return 'full'; // Small documents: process entirely
    } else if (totalTokens <= this.MAX_TOKENS_FOR_SUMMARY) {
      return 'chunked'; // Medium documents: chunk for progressive loading
    } else {
      return 'summary'; // Large documents: summary + chunked access
    }
  }

  /**
   * Create document chunks for progressive loading (OpenAI/Claude style)
   */
  private createDocumentChunks(text: string): DocumentChunk[] {
    console.log(`🔪 Creating document chunks...`);
    
    const chunks: DocumentChunk[] = [];
    const sentences = this.splitIntoSentences(text);
    let currentChunk = '';
    let currentTokens = 0;
    let startIndex = 0;
    let chunkIndex = 0;

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i];
      const sentenceTokens = Math.ceil(sentence.length / 4);

      // If adding this sentence would exceed chunk size, create a new chunk
      if (currentTokens + sentenceTokens > this.CHUNK_SIZE && currentChunk.trim().length > 0) {
        // Create chunk
        const chunk: DocumentChunk = {
          id: `chunk_${chunkIndex}`,
          content: currentChunk.trim(),
          tokens: currentTokens,
          startIndex,
          endIndex: startIndex + currentChunk.length,
          metadata: {
            sectionType: this.detectSectionType(currentChunk),
            keywords: this.extractKeywords(currentChunk)
          }
        };

        chunks.push(chunk);
        chunkIndex++;

        // Start new chunk with overlap
        const overlapText = this.getLastSentences(currentChunk, this.OVERLAP_SIZE);
        currentChunk = overlapText + ' ' + sentence;
        currentTokens = Math.ceil(currentChunk.length / 4);
        startIndex = text.indexOf(sentence, startIndex);
      } else {
        // Add sentence to current chunk
        currentChunk += (currentChunk ? ' ' : '') + sentence;
        currentTokens += sentenceTokens;
      }
    }

    // Add the last chunk if there's content
    if (currentChunk.trim().length > 0) {
      const chunk: DocumentChunk = {
        id: `chunk_${chunkIndex}`,
        content: currentChunk.trim(),
        tokens: currentTokens,
        startIndex,
        endIndex: text.length,
        metadata: {
          sectionType: this.detectSectionType(currentChunk),
          keywords: this.extractKeywords(currentChunk)
        }
      };
      chunks.push(chunk);
    }

    console.log(`✅ Created ${chunks.length} chunks for progressive loading`);
    return chunks;
  }

  /**
   * Extract structured data from document (OpenAI/Claude style)
   */
  private extractStructuredData(text: string): ProcessedDocument['structuredData'] {
    const structuredData: ProcessedDocument['structuredData'] = {
      tables: [],
      products: [],
      pricing: [],
      headers: [],
      lists: [],
      metadata: {}
    };

    // Extract headers
    structuredData.headers = this.extractHeaders(text);

    // Extract tables
    structuredData.tables = this.extractTables(text);

    // Extract products (shopping cart, inventory, etc.)
    structuredData.products = this.extractProducts(text);

    // Extract pricing information
    structuredData.pricing = this.extractPricing(text);

    // Extract lists
    structuredData.lists = this.extractLists(text);

    // Extract metadata
    structuredData.metadata = this.extractMetadata(text);

    return structuredData;
  }

  /**
   * Generate summary for large documents (OpenAI/Claude style)
   */
  private generateSummary(text: string): string {
    // Simple summary generation (in production, use AI model)
    const sentences = this.splitIntoSentences(text);
    const summarySentences = sentences.slice(0, 3);
    return summarySentences.join(' ') + '...';
  }

  /**
   * Split text into sentences while preserving context
   */
  private splitIntoSentences(text: string): string[] {
    return text.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 0);
  }

  /**
   * Get last N characters for chunk overlap
   */
  private getLastSentences(text: string, maxChars: number): string {
    if (text.length <= maxChars) return text;
    
    const sentences = this.splitIntoSentences(text);
    let result = '';
    
    for (let i = sentences.length - 1; i >= 0; i--) {
      const sentence = sentences[i];
      if (result.length + sentence.length <= maxChars) {
        result = sentence + ' ' + result;
      } else {
        break;
      }
    }
    
    return result.trim();
  }

  /**
   * Detect section type based on content
   */
  private detectSectionType(content: string): DocumentChunk['metadata']['sectionType'] {
    const lowerContent = content.toLowerCase();
    
    if (lowerContent.includes('table') || /\d+\s+\d+\s+\d+/.test(content)) {
      return 'table';
    }
    if (lowerContent.includes('product') || lowerContent.includes('item')) {
      return 'product';
    }
    if (lowerContent.includes('price') || lowerContent.includes('€') || lowerContent.includes('$')) {
      return 'pricing';
    }
    if (lowerContent.includes('•') || lowerContent.includes('-') || /^\d+\./.test(content)) {
      return 'list';
    }
    if (lowerContent.includes('summary') || lowerContent.includes('overview')) {
      return 'summary';
    }
    if (lowerContent.includes('header') || lowerContent.includes('title')) {
      return 'header';
    }
    
    return 'content';
  }

  /**
   * Extract keywords from content
   */
  private extractKeywords(content: string): string[] {
    const words = content.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3)
      .filter(word => !this.isCommonWord(word));

    const wordCount = new Map<string, number>();
    words.forEach(word => {
      wordCount.set(word, (wordCount.get(word) || 0) + 1);
    });

    return Array.from(wordCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word]) => word);
  }

  /**
   * Extract headers from text
   */
  private extractHeaders(text: string): string[] {
    const lines = text.split('\n');
    const headers: string[] = [];
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && 
          (trimmed.split(' ').length <= 5 || 
           /^[A-Z\s\d]+$/.test(trimmed) ||
           /^\d+\.\s/.test(trimmed))) {
        headers.push(trimmed);
      }
    }
    
    return headers.slice(0, 10);
  }

  /**
   * Extract tables from text
   */
  private extractTables(text: string): any[] {
    const tables: any[] = [];
    const lines = text.split('\n');
    
    // Simple table detection
    const tablePattern = /(\w+)\s+(\w+)\s+(\w+)/;
    const tableLines = lines.filter(line => tablePattern.test(line));
    
    if (tableLines.length > 2) {
      tables.push({
        type: 'detected_table',
        rows: tableLines.slice(0, 5) // Limit to first 5 rows
      });
    }
    
    return tables;
  }

  /**
   * Extract products from text
   */
  private extractProducts(text: string): any[] {
    const products: any[] = [];
    
    // Product pattern matching
    const productPatterns = [
      /([A-Z]+\s+[A-Za-z\s]+)\s+\((\d+)\)\s*\/\s*([^/]+)\s*\/\s*(\d+\s*kg)\s*€(\d+\.\d+)/g,
      /([A-Z]+\s+[A-Za-z+\s]+)\s+\((\d+)\)\s*\/\s*([^/]+)\s*\/\s*(\d+\s*kg)\s*€(\d+\.\d+)/g
    ];

    productPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        products.push({
          name: match[1].trim(),
          code: match[2],
          type: match[3].trim(),
          weight: match[4],
          price: `€${match[5]}`
        });
      }
    });

    return products;
  }

  /**
   * Extract pricing information
   */
  private extractPricing(text: string): any[] {
    const pricing: any[] = [];
    const priceMatches = text.match(/€(\d+\.\d+)/g);
    
    if (priceMatches) {
      pricing.push(...priceMatches.map(price => price.replace('€', '')));
    }
    
    return pricing;
  }

  /**
   * Extract lists from text
   */
  private extractLists(text: string): any[] {
    const lists: any[] = [];
    const lines = text.split('\n');
    
    let currentList: string[] = [];
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (/^[\-\*•]\s/.test(trimmed) || /^\d+\.\s/.test(trimmed)) {
        currentList.push(trimmed);
      } else if (currentList.length > 0) {
        if (currentList.length > 1) {
          lists.push(currentList);
        }
        currentList = [];
      }
    }
    
    if (currentList.length > 1) {
      lists.push(currentList);
    }
    
    return lists;
  }

  /**
   * Extract metadata from text
   */
  private extractMetadata(text: string): any {
    const metadata: any = {};
    
    // Extract date
    const dateMatch = text.match(/(\d{1,2}\/\d{1,2}\/\d{2,4})/);
    if (dateMatch) {
      metadata.date = dateMatch[1];
    }
    
    // Extract store information
    const storeMatch = text.match(/Bambu Lab EU store|https:\/\/eu\.store\.bambulab\.com/);
    if (storeMatch) {
      metadata.store = 'Bambu Lab EU Store';
    }
    
    // Extract currency
    const currencyMatch = text.match(/€/);
    if (currencyMatch) {
      metadata.currency = 'EUR';
    }
    
    return metadata;
  }

  /**
   * Check if word is common
   */
  private isCommonWord(word: string): boolean {
    const commonWords = [
      'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
      'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
      'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might',
      'this', 'that', 'these', 'those', 'a', 'an', 'as', 'from', 'not', 'no'
    ];
    return commonWords.includes(word);
  }
}

export const documentProcessor = DocumentProcessor.getInstance(); 