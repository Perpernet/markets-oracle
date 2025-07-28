import pdf from 'pdf-parse';
import { documentChunker, ChunkedDocument } from './documentChunker';
import { documentSessionManager, DocumentSession } from './documentSessionManager';

export interface PDFPage {
  pageNumber: number;
  text: string;
  wordCount: number;
  sections: DocumentSection[];
}

export interface DocumentSection {
  type: 'header' | 'content' | 'footer' | 'table' | 'list' | 'product' | 'pricing';
  content: string;
  data?: any;
  position: { start: number; end: number };
}

export interface ProductInfo {
  name: string;
  code: string;
  type: string;
  weight: string;
  price: {
    regular: string;
    bulk?: string;
    savings?: string;
  };
  quantity?: number;
  total?: string;
}

export interface PDFDocument {
  filename: string;
  totalPages: number;
  pages: PDFPage[];
  totalWordCount: number;
  extractedAt: Date;
  structuredData: {
    products: ProductInfo[];
    pricing: any[];
    tables: any[];
    metadata: {
      store?: string;
      date?: string;
      currency?: string;
      totalItems?: number;
      totalValue?: string;
    };
  };
  chunkedDocument?: ChunkedDocument; // New: chunked version for progressive loading
}

export class PDFProcessor {
  private static instance: PDFProcessor;
  private documentCache: Map<string, PDFDocument> = new Map();

  static getInstance(): PDFProcessor {
    if (!PDFProcessor.instance) {
      PDFProcessor.instance = new PDFProcessor();
    }
    return PDFProcessor.instance;
  }

  async extractTextFromPDF(file: any): Promise<PDFDocument> {
    const filename = file.name;
    
    // Check cache first
    if (this.documentCache.has(filename)) {
      console.log(`📄 Using cached PDF content for: ${filename}`);
      return this.documentCache.get(filename)!;
    }

    console.log(`📄 Extracting text from PDF: ${filename} (${(file.size / 1024 / 1024).toFixed(2)}MB)`);

    try {
      // Handle different file formats
      let buffer: Buffer;
      
      if (file.arrayBuffer) {
        // If it's a File object (browser environment)
        const arrayBuffer = await file.arrayBuffer();
        buffer = Buffer.from(arrayBuffer);
      } else if (file.data) {
        // If it's a serialized object with base64 data (API environment)
        console.log(`📄 Processing base64 data for: ${filename}`);
        buffer = Buffer.from(file.data, 'base64');
      } else if (file.content) {
        // Alternative property name for base64 content
        console.log(`📄 Processing content data for: ${filename}`);
        buffer = Buffer.from(file.content, 'base64');
      } else {
        throw new Error('File object does not contain readable data');
      }
      
      // Extract text using pdf-parse
      const data = await pdf(buffer);
      
      console.log(`📄 PDF parsed successfully. Pages: ${data.numpages}`);
      
      // Process the extracted text for structured data
      const pageText = data.text.replace(/\s+/g, ' ').trim();
      const wordCount = pageText.split(/\s+/).filter(word => word.length > 0).length;
      
      // Extract structured data
      const structuredData = this.extractStructuredData(pageText);
      
      // Create document sections
      const sections = this.createDocumentSections(pageText, structuredData);
      
      const pages: PDFPage[] = [{
        pageNumber: 1,
        text: pageText,
        wordCount,
        sections
      }];

      const document: PDFDocument = {
        filename,
        totalPages: data.numpages || 1,
        pages,
        totalWordCount: wordCount,
        extractedAt: new Date(),
        structuredData
      };

      // Create chunked document for progressive loading
      const documentId = this.generateDocumentId(filename);
      const chunkedDocument = documentChunker.chunkDocument(
        documentId,
        filename,
        pageText,
        structuredData
      );
      document.chunkedDocument = chunkedDocument;

      // Cache the document
      this.documentCache.set(filename, document);
      
      console.log(`📄 PDF extraction complete: ${wordCount} total words across ${data.numpages || 1} pages`);
      console.log(`📊 Structured data extracted: ${structuredData.products.length} products, ${structuredData.tables.length} tables`);
      console.log(`🔪 Document chunked into ${chunkedDocument.totalChunks} chunks for progressive loading`);
      
      return document;
      
    } catch (error) {
      console.error(`❌ Error extracting PDF text:`, error);
      throw new Error(`Failed to extract text from PDF: ${error}`);
    }
  }

  /**
   * Creates a document session for progressive loading
   */
  createDocumentSession(sessionId: string, document: PDFDocument): DocumentSession {
    if (!document.chunkedDocument) {
      throw new Error('Document must be chunked before creating session');
    }

    return documentSessionManager.createSession(
      sessionId,
      document.chunkedDocument.documentId,
      document.filename,
      document.chunkedDocument
    );
  }

  /**
   * Searches for relevant content in a document session
   */
  searchDocumentSession(sessionId: string, query: string): any[] {
    return documentSessionManager.searchSession(sessionId, query);
  }

  /**
   * Gets conversation context for a session
   */
  getSessionContext(sessionId: string): string[] {
    return documentSessionManager.getConversationContext(sessionId);
  }

  /**
   * Adds conversation context to a session
   */
  addSessionContext(sessionId: string, context: string): void {
    documentSessionManager.addConversationContext(sessionId, context);
  }

  /**
   * Generates a unique document ID
   */
  private generateDocumentId(filename: string): string {
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 8);
    return `${filename.replace(/[^a-zA-Z0-9]/g, '_')}_${timestamp}_${randomId}`;
  }

  private extractStructuredData(text: string): PDFDocument['structuredData'] {
    const products: ProductInfo[] = [];
    const pricing: any[] = [];
    const tables: any[] = [];
    const metadata: any = {};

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

    // Extract date
    const dateMatch = text.match(/(\d{1,2}\/\d{1,2}\/\d{2,4})/);
    if (dateMatch) {
      metadata.date = dateMatch[1];
    }

    // Extract product information using regex patterns
    const productPatterns = [
      // Pattern for: "PLA Basic Jade White (10100) / Filament with spool / 1kg €14.99€25.99"
      /([A-Z]+\s+[A-Za-z\s]+)\s+\((\d+)\)\s*\/\s*([^/]+)\s*\/\s*(\d+\s*kg)\s*€(\d+\.\d+)€(\d+\.\d+)/g,
      // Pattern for: "PLA Silk+ Mint (13507) / Filament with spool / 1 kg €14.99€25.99"
      /([A-Z]+\s+[A-Za-z+\s]+)\s+\((\d+)\)\s*\/\s*([^/]+)\s*\/\s*(\d+\s*kg)\s*€(\d+\.\d+)€(\d+\.\d+)/g,
      // Pattern for: "PETG Translucent Clear (32101) / Filament with spool / 1 kg €14.99€25.99"
      /([A-Z]+\s+[A-Za-z\s]+)\s+\((\d+)\)\s*\/\s*([^/]+)\s*\/\s*(\d+\s*kg)\s*€(\d+\.\d+)€(\d+\.\d+)/g,
    ];

    productPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        const [fullMatch, name, code, type, weight, regularPrice, bulkPrice] = match;
        
        const product: ProductInfo = {
          name: name.trim(),
          code: code,
          type: type.trim(),
          weight: weight,
          price: {
            regular: `€${regularPrice}`,
            bulk: `€${bulkPrice}`,
            savings: `€${(parseFloat(bulkPrice) - parseFloat(regularPrice)).toFixed(2)}`
          }
        };

        // Look for quantity information near this product
        const afterProduct = text.substring(match.index + fullMatch.length, match.index + fullMatch.length + 200);
        const quantityMatch = afterProduct.match(/(\d+)\s+(\d+)\s+€(\d+\.\d+)€(\d+\.\d+)/);
        if (quantityMatch) {
          product.quantity = parseInt(quantityMatch[1]);
          product.total = `€${quantityMatch[4]}`;
        }

        products.push(product);
      }
    });

    // Extract pricing information
    const priceMatches = text.match(/€(\d+\.\d+)/g);
    if (priceMatches) {
      pricing.push(...priceMatches.map(price => price.replace('€', '')));
    }

    // Extract table-like structures
    const tablePattern = /Cart\s+ProductQuantityTotal\s+(.*?)(?=Remove|$)/;
    const tableMatch = text.match(tablePattern);
    if (tableMatch) {
      tables.push({
        type: 'shopping_cart',
        headers: ['Product', 'Quantity', 'Total'],
        data: products.map(p => [p.name, p.quantity || 1, p.total || p.price.regular])
      });
    }

    // Calculate totals
    metadata.totalItems = products.reduce((sum, p) => sum + (p.quantity || 1), 0);
    metadata.totalValue = products.reduce((sum, p) => {
      const price = parseFloat(p.total?.replace('€', '') || p.price.regular.replace('€', ''));
      return sum + price;
    }, 0).toFixed(2);

    return {
      products,
      pricing,
      tables,
      metadata
    };
  }

  private createDocumentSections(text: string, structuredData: PDFDocument['structuredData']): DocumentSection[] {
    const sections: DocumentSection[] = [];
    let currentPosition = 0;

    // Extract header section
    const headerMatch = text.match(/Cart\s+ProductQuantityTotal/);
    if (headerMatch) {
      sections.push({
        type: 'header',
        content: 'Shopping Cart - Product List',
        position: { start: headerMatch.index || 0, end: (headerMatch.index || 0) + headerMatch[0].length }
      });
      currentPosition = (headerMatch.index || 0) + headerMatch[0].length;
    }

    // Extract product sections
    structuredData.products.forEach((product, index) => {
      const productText = `${product.name} (${product.code}) / ${product.type} / ${product.weight} ${product.price.regular}${product.price.bulk}`;
      const startPos = text.indexOf(productText, currentPosition);
      if (startPos !== -1) {
        sections.push({
          type: 'product',
          content: productText,
          data: product,
          position: { start: startPos, end: startPos + productText.length }
        });
        currentPosition = startPos + productText.length;
      }
    });

    // Extract footer section
    const footerMatch = text.match(/Remove.*?Bambu Lab EU store/);
    if (footerMatch) {
      sections.push({
        type: 'footer',
        content: footerMatch[0],
        position: { start: footerMatch.index || 0, end: (footerMatch.index || 0) + footerMatch[0].length }
      });
    }

    return sections;
  }

  generateSummary(document: PDFDocument): string {
    const summary = [];
    
    summary.push(`📄 Document: ${document.filename}`);
    summary.push(`📊 Statistics:`);
    summary.push(`   • Total Pages: ${document.totalPages}`);
    summary.push(`   • Total Words: ${document.totalWordCount.toLocaleString()}`);
    summary.push(`   • Average Words per Page: ${Math.round(document.totalWordCount / document.totalPages)}`);
    summary.push(`   • Extracted: ${document.extractedAt.toLocaleString()}`);
    
    // Add structured data summary
    if (document.structuredData.products.length > 0) {
      summary.push(`\n🛒 Shopping Cart Analysis:`);
      summary.push(`   • Total Products: ${document.structuredData.products.length}`);
      summary.push(`   • Total Items: ${document.structuredData.metadata.totalItems}`);
      summary.push(`   • Total Value: €${document.structuredData.metadata.totalValue}`);
      summary.push(`   • Store: ${document.structuredData.metadata.store || 'Unknown'}`);
      
      summary.push(`\n📦 Product Categories:`);
      const categories = new Map<string, number>();
      document.structuredData.products.forEach(p => {
        const category = p.name.split(' ')[0]; // PLA, PETG, ABS, etc.
        categories.set(category, (categories.get(category) || 0) + 1);
      });
      categories.forEach((count, category) => {
        summary.push(`   • ${category}: ${count} products`);
      });
    }
    
    // Add page summaries
    summary.push(`\n📖 Page Overview:`);
    document.pages.forEach(page => {
      const preview = page.text.substring(0, 100).replace(/\s+/g, ' ').trim();
      summary.push(`   • Page ${page.pageNumber}: ${page.wordCount} words - "${preview}..."`);
    });
    
    return summary.join('\n');
  }

  getDocument(filename: string): PDFDocument | undefined {
    return this.documentCache.get(filename);
  }

  clearCache(): void {
    this.documentCache.clear();
    console.log('📄 PDF cache cleared');
  }
}

export const pdfProcessor = PDFProcessor.getInstance(); 