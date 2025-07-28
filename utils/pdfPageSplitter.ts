// Advanced PDF Page Splitter with Semantic Metadata (AI Architect's Approach)
import { v4 as uuidv4 } from 'uuid';

export interface PDFPage {
  id: string;
  pageNumber: number;
  content: string;
  tokens: number;
  metadata: {
    pageType: 'cover' | 'toc' | 'content' | 'table' | 'image' | 'footer';
    sections: PageSection[];
    semanticTags: string[];
    layout: {
      hasImages: boolean;
      hasTables: boolean;
      hasLists: boolean;
      hasHeaders: boolean;
      textDensity: number; // 0-1 scale
    };
  };
}

export interface PageSection {
  id: string;
  type: 'header' | 'paragraph' | 'table' | 'list' | 'image' | 'footer';
  content: string;
  position: { start: number; end: number };
  semanticTags: string[];
}

export interface SemanticDocument {
  id: string;
  filename: string;
  totalPages: number;
  pages: PDFPage[];
  documentMetadata: {
    title?: string;
    author?: string;
    date?: string;
    subject?: string;
    keywords?: string[];
    documentType: 'invoice' | 'report' | 'manual' | 'article' | 'contract' | 'other';
    language: string;
    totalTokens: number;
  };
  createdAt: Date;
}

export class PDFPageSplitter {
  private static instance: PDFPageSplitter;

  static getInstance(): PDFPageSplitter {
    if (!PDFPageSplitter.instance) {
      PDFPageSplitter.instance = new PDFPageSplitter();
    }
    return PDFPageSplitter.instance;
  }

  /**
   * Split PDF into pages with semantic metadata (AI Architect's approach)
   */
  async splitPDFIntoPages(
    filename: string,
    extractedText: string,
    pageCount: number = 1
  ): Promise<SemanticDocument> {
    console.log(`📄 Advanced PDF Page Splitting: ${filename}`);
    console.log(`📊 Total text: ${extractedText.length.toLocaleString()} characters`);
    console.log(`📄 Estimated pages: ${pageCount}`);

    // Split text into pages (if multi-page) or treat as single page
    const pageTexts = this.splitTextIntoPages(extractedText, pageCount);
    
    // Process each page with semantic analysis
    const pages: PDFPage[] = [];
    let totalTokens = 0;

    for (let i = 0; i < pageTexts.length; i++) {
      const pageText = pageTexts[i];
      const pageNumber = i + 1;
      
      console.log(`📄 Processing page ${pageNumber}/${pageTexts.length}`);
      
      const page = await this.processPage(pageText, pageNumber);
      pages.push(page);
      totalTokens += page.tokens;
    }

    // Extract document-level metadata
    const documentMetadata = this.extractDocumentMetadata(filename, extractedText, pages);

    const document: SemanticDocument = {
      id: uuidv4(),
      filename,
      totalPages: pages.length,
      pages,
      documentMetadata: {
        ...documentMetadata,
        totalTokens
      },
      createdAt: new Date()
    };

    console.log(`✅ Advanced PDF processing complete`);
    console.log(`📊 Pages: ${pages.length}`);
    console.log(`🎯 Total tokens: ${totalTokens.toLocaleString()}`);
    console.log(`🏷️ Document type: ${documentMetadata.documentType}`);

    return document;
  }

  /**
   * Split text into pages (handles both single and multi-page PDFs)
   */
  private splitTextIntoPages(text: string, pageCount: number): string[] {
    if (pageCount <= 1) {
      // Single page document
      return [text];
    }

    // Multi-page document - split by page indicators
    const pageIndicators = [
      /Page\s+\d+/gi,
      /^\d+$/gm, // Standalone page numbers
      /\[Page\s+\d+\]/gi,
      /Page\s+\d+\s+of\s+\d+/gi
    ];

    // Try to find page boundaries
    let pageTexts: string[] = [];
    
    for (const indicator of pageIndicators) {
      const matches = text.match(indicator);
      if (matches && matches.length >= pageCount - 1) {
        // Found page indicators, split accordingly
        const parts = text.split(indicator);
        pageTexts = parts.filter(part => part.trim().length > 0);
        break;
      }
    }

    // If no clear page boundaries found, split by content length
    if (pageTexts.length === 0) {
      const avgPageLength = Math.ceil(text.length / pageCount);
      pageTexts = [];
      
      for (let i = 0; i < pageCount; i++) {
        const start = i * avgPageLength;
        const end = i === pageCount - 1 ? text.length : (i + 1) * avgPageLength;
        const pageText = text.substring(start, end).trim();
        if (pageText.length > 0) {
          pageTexts.push(pageText);
        }
      }
    }

    return pageTexts.length > 0 ? pageTexts : [text];
  }

  /**
   * Process individual page with semantic analysis
   */
  private async processPage(pageText: string, pageNumber: number): Promise<PDFPage> {
    const tokens = Math.ceil(pageText.length / 4);
    
    // Extract page sections
    const sections = this.extractPageSections(pageText);
    
    // Analyze page layout and content
    const layout = this.analyzePageLayout(pageText, sections);
    
    // Determine page type
    const pageType = this.determinePageType(pageText, sections, layout);
    
    // Extract semantic tags
    const semanticTags = this.extractSemanticTags(pageText, sections);

    const page: PDFPage = {
      id: `page_${pageNumber}_${uuidv4()}`,
      pageNumber,
      content: pageText,
      tokens,
      metadata: {
        pageType,
        sections,
        semanticTags,
        layout
      }
    };

    return page;
  }

  /**
   * Extract sections from page content
   */
  private extractPageSections(pageText: string): PageSection[] {
    const sections: PageSection[] = [];
    const lines = pageText.split('\n');
    let currentSection: PageSection | null = null;
    let position = 0;

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine.length === 0) continue;

      const sectionType = this.detectSectionType(trimmedLine);
      
      if (!currentSection || currentSection.type !== sectionType) {
        // End current section and start new one
        if (currentSection) {
          currentSection.position.end = position;
          sections.push(currentSection);
        }

        currentSection = {
          id: uuidv4(),
          type: sectionType,
          content: trimmedLine,
          position: { start: position, end: position + trimmedLine.length },
          semanticTags: this.extractSectionTags(trimmedLine, sectionType)
        };
      } else {
        // Continue current section
        currentSection.content += '\n' + trimmedLine;
        currentSection.position.end = position + trimmedLine.length;
      }

      position += line.length + 1; // +1 for newline
    }

    // Add final section
    if (currentSection) {
      currentSection.position.end = position;
      sections.push(currentSection);
    }

    return sections;
  }

  /**
   * Detect section type based on content
   */
  private detectSectionType(content: string): PageSection['type'] {
    const lowerContent = content.toLowerCase();
    
    // Header detection
    if (content.length < 100 && (
      /^[A-Z\s\d]+$/.test(content) ||
      /^\d+\.\s/.test(content) ||
      /^[A-Z][a-z]+(\s+[A-Z][a-z]+)*$/.test(content)
    )) {
      return 'header';
    }
    
    // Table detection
    if (/\t|\s{3,}/.test(content) && /\d+/.test(content)) {
      return 'table';
    }
    
    // List detection
    if (/^[\-\*•]\s/.test(content) || /^\d+\.\s/.test(content)) {
      return 'list';
    }
    
    // Image detection (placeholder)
    if (lowerContent.includes('image') || lowerContent.includes('figure')) {
      return 'image';
    }
    
    // Footer detection
    if (lowerContent.includes('page') || lowerContent.includes('©') || lowerContent.includes('confidential')) {
      return 'footer';
    }
    
    return 'paragraph';
  }

  /**
   * Extract semantic tags for section
   */
  private extractSectionTags(content: string, type: PageSection['type']): string[] {
    const tags: string[] = [];
    const lowerContent = content.toLowerCase();
    
    // Add type-based tags
    tags.push(type);
    
    // Add content-based tags
    if (lowerContent.includes('product') || lowerContent.includes('item')) {
      tags.push('product', 'inventory');
    }
    if (lowerContent.includes('price') || lowerContent.includes('€') || lowerContent.includes('$')) {
      tags.push('pricing', 'financial');
    }
    if (lowerContent.includes('date') || lowerContent.includes('time')) {
      tags.push('temporal');
    }
    if (lowerContent.includes('total') || lowerContent.includes('sum')) {
      tags.push('calculation', 'summary');
    }
    if (lowerContent.includes('customer') || lowerContent.includes('client')) {
      tags.push('customer', 'contact');
    }
    
    return tags;
  }

  /**
   * Analyze page layout and content structure
   */
  private analyzePageLayout(pageText: string, sections: PageSection[]): PDFPage['metadata']['layout'] {
    const hasImages = sections.some(s => s.type === 'image');
    const hasTables = sections.some(s => s.type === 'table');
    const hasLists = sections.some(s => s.type === 'list');
    const hasHeaders = sections.some(s => s.type === 'header');
    
    // Calculate text density (ratio of text to whitespace)
    const textLength = pageText.replace(/\s/g, '').length;
    const totalLength = pageText.length;
    const textDensity = totalLength > 0 ? textLength / totalLength : 0;

    return {
      hasImages,
      hasTables,
      hasLists,
      hasHeaders,
      textDensity
    };
  }

  /**
   * Determine page type based on content and layout
   */
  private determinePageType(
    pageText: string, 
    sections: PageSection[], 
    layout: PDFPage['metadata']['layout']
  ): PDFPage['metadata']['pageType'] {
    const lowerText = pageText.toLowerCase();
    
    // Cover page detection
    if (pageText.length < 500 && layout.hasHeaders && !layout.hasTables) {
      return 'cover';
    }
    
    // Table of contents detection
    if (lowerText.includes('contents') || lowerText.includes('index') || 
        sections.some(s => s.type === 'list' && s.content.includes('.'))) {
      return 'toc';
    }
    
    // Table-heavy page
    if (layout.hasTables && sections.filter(s => s.type === 'table').length > 1) {
      return 'table';
    }
    
    // Image-heavy page
    if (layout.hasImages) {
      return 'image';
    }
    
    // Footer page
    if (layout.hasHeaders && lowerText.includes('page')) {
      return 'footer';
    }
    
    return 'content';
  }

  /**
   * Extract semantic tags for entire page
   */
  private extractSemanticTags(pageText: string, sections: PageSection[]): string[] {
    const tags: Set<string> = new Set();
    const lowerText = pageText.toLowerCase();
    
    // Add page type tags
    sections.forEach(section => {
      section.semanticTags.forEach(tag => tags.add(tag));
    });
    
    // Add content-based tags
    if (lowerText.includes('invoice') || lowerText.includes('bill')) {
      tags.add('invoice');
      tags.add('billing');
    }
    if (lowerText.includes('report') || lowerText.includes('analysis')) {
      tags.add('report');
      tags.add('analysis');
    }
    if (lowerText.includes('contract') || lowerText.includes('agreement')) {
      tags.add('contract');
      tags.add('legal');
    }
    if (lowerText.includes('manual') || lowerText.includes('guide')) {
      tags.add('manual');
      tags.add('instruction');
    }
    if (lowerText.includes('receipt') || lowerText.includes('purchase')) {
      tags.add('receipt');
      tags.add('transaction');
    }
    
    return Array.from(tags);
  }

  /**
   * Extract document-level metadata
   */
  private extractDocumentMetadata(
    filename: string, 
    fullText: string, 
    pages: PDFPage[]
  ): SemanticDocument['documentMetadata'] {
    const lowerText = fullText.toLowerCase();
    
    // Determine document type
    let documentType: SemanticDocument['documentMetadata']['documentType'] = 'other';
    
    if (lowerText.includes('invoice') || lowerText.includes('bill')) {
      documentType = 'invoice';
    } else if (lowerText.includes('report') || lowerText.includes('analysis')) {
      documentType = 'report';
    } else if (lowerText.includes('manual') || lowerText.includes('guide')) {
      documentType = 'manual';
    } else if (lowerText.includes('contract') || lowerText.includes('agreement')) {
      documentType = 'contract';
    }
    
    // Extract title (usually in first page headers)
    const firstPage = pages[0];
    const title = firstPage?.metadata.sections
      .filter(s => s.type === 'header')
      .map(s => s.content)
      .join(' ') || filename;
    
    // Extract date
    const dateMatch = fullText.match(/(\d{1,2}\/\d{1,2}\/\d{2,4})|(\d{4}-\d{2}-\d{2})/);
    const date = dateMatch ? dateMatch[0] : undefined;
    
    // Extract keywords
    const keywords = this.extractKeywords(fullText);
    
    // Detect language (simple detection)
    const language = this.detectLanguage(fullText);
    
    // Calculate total tokens (rough estimate)
    const totalTokens = Math.ceil(fullText.length / 4);

    return {
      title,
      date,
      keywords,
      documentType,
      language,
      totalTokens
    };
  }

  /**
   * Extract keywords from document
   */
  private extractKeywords(text: string): string[] {
    const words = text.toLowerCase()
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
      .slice(0, 10)
      .map(([word]) => word);
  }

  /**
   * Detect document language
   */
  private detectLanguage(text: string): string {
    // Simple language detection
    const englishWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for'];
    const englishCount = englishWords.filter(word => text.toLowerCase().includes(word)).length;
    
    if (englishCount > 3) return 'en';
    if (text.includes('€')) return 'de'; // German/Euro
    if (text.includes('£')) return 'en'; // British
    
    return 'en'; // Default to English
  }

  /**
   * Check if word is common
   */
  private isCommonWord(word: string): boolean {
    const commonWords = [
      'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
      'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
      'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might'
    ];
    return commonWords.includes(word);
  }
}

export const pdfPageSplitter = PDFPageSplitter.getInstance(); 