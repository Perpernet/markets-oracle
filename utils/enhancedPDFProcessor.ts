// 🚀 Enhanced PDF Processor with LlamaParse-inspired Features
// Combines existing PDF processing with advanced table and image detection

import { llamaParseProcessor, AdvancedPDFDocument } from './llamaParseProcessor';
import { tableExtractor, TableDetectionResult } from './tableExtractor';
import { pdfProcessor } from './pdfProcessor';
import { documentChunker, ChunkedDocument } from './documentChunker';
import { documentSessionManager, DocumentSession } from './documentSessionManager';

export interface EnhancedPDFDocument {
  id: string;
  filename: string;
  totalPages: number;
  extractedText: string;
  structuredData: {
    products: any[];
    pricing: any[];
    tables: any[];
    headers: string[];
    lists: any[];
    metadata: {
      summary?: string;
      keywords?: string[];
      store?: string;
      date?: string;
      currency?: string;
      totalItems?: number;
      totalValue?: string;
    };
  };
  advancedData: {
    layoutElements: any[];
    extractedTables: any[];
    detectedImages: any[];
    documentType: string;
    confidence: number;
    processingTime: number;
  };
  chunkedDocument?: ChunkedDocument;
  createdAt: Date;
}

export interface ProcessingOptions {
  useAdvancedParsing?: boolean;
  extractTables?: boolean;
  detectImages?: boolean;
  createSessions?: boolean;
  confidenceThreshold?: number;
}

export class EnhancedPDFProcessor {
  private static instance: EnhancedPDFProcessor;
  private documentCache: Map<string, EnhancedPDFDocument> = new Map();

  static getInstance(): EnhancedPDFProcessor {
    if (!EnhancedPDFProcessor.instance) {
      EnhancedPDFProcessor.instance = new EnhancedPDFProcessor();
    }
    return EnhancedPDFProcessor.instance;
  }

  /**
   * Process PDF with enhanced capabilities
   */
  async processPDF(
    file: any, 
    options: ProcessingOptions = {}
  ): Promise<EnhancedPDFDocument> {
    const startTime = Date.now();
    const filename = file.name;
    
    // Check cache first
    if (this.documentCache.has(filename)) {
      console.log(`📄 Using cached enhanced PDF result for: ${filename}`);
      return this.documentCache.get(filename)!;
    }

    console.log(`🚀 Enhanced PDF Processing: ${filename}`);
    console.log(`📊 Options:`, options);

    try {
      // Step 1: Basic PDF processing (existing functionality)
      console.log(`📄 Step 1: Basic PDF processing...`);
      const basicDocument = await pdfProcessor.extractTextFromPDF(file);
      
      // Step 2: Advanced parsing (LlamaParse-inspired)
      let advancedData = {
        layoutElements: [],
        extractedTables: [],
        detectedImages: [],
        documentType: 'unknown',
        confidence: 0.5,
        processingTime: 0
      };

      if (options.useAdvancedParsing !== false) {
        console.log(`📄 Step 2: Advanced parsing with LlamaParse-inspired features...`);
        const llamaParseResult = await llamaParseProcessor.processPDF(file);
        
        advancedData = {
          layoutElements: llamaParseResult.layoutElements,
          extractedTables: llamaParseResult.tables,
          detectedImages: llamaParseResult.images,
          documentType: llamaParseResult.metadata.documentType,
          confidence: llamaParseResult.metadata.confidence,
          processingTime: llamaParseResult.metadata.processingTime
        };
      }

      // Step 3: Enhanced table extraction
      if (options.extractTables !== false) {
        console.log(`📄 Step 3: Enhanced table extraction...`);
        const tableResult = await tableExtractor.extractTables(
          basicDocument.pages[0]?.text || '',
          1,
          { confidenceThreshold: options.confidenceThreshold || 0.6 }
        );
        
        // Merge table results
        advancedData.extractedTables = [
          ...advancedData.extractedTables,
          ...tableResult.tables
        ];
        
        // Update confidence
        advancedData.confidence = Math.max(
          advancedData.confidence, 
          tableResult.confidence
        );
      }

      // Step 4: Create chunked document for progressive loading
      let chunkedDocument: ChunkedDocument | undefined;
      if (options.createSessions !== false) {
        console.log(`📄 Step 4: Creating chunked document...`);
        const documentId = this.generateDocumentId(filename);
        chunkedDocument = documentChunker.chunkDocument(
          documentId,
          filename,
          basicDocument.pages[0]?.text || '',
          basicDocument.structuredData
        );
      }

      const totalProcessingTime = Date.now() - startTime;

      // Step 5: Combine all results
      const enhancedDocument: EnhancedPDFDocument = {
        id: basicDocument.filename,
        filename,
        totalPages: basicDocument.totalPages,
        extractedText: basicDocument.pages[0]?.text || '',
        structuredData: {
          ...basicDocument.structuredData,
          // Enhance with advanced table data
          tables: [
            ...basicDocument.structuredData.tables,
            ...advancedData.extractedTables.map((table: any) => {
              // Normalize table structure defensively
              const safeHeaders = Array.isArray(table?.headers) ? table.headers : (Array.isArray(table?.columns) ? table.columns : []);
              let safeRows: any[][] = [];
              try {
                if (Array.isArray(table?.rows)) {
                  safeRows = table.rows.map((row: any) => {
                    if (Array.isArray(row?.cells)) return row.cells.map((cell: any) => (cell?.content ?? String(cell ?? '')));
                    if (Array.isArray(row)) return row.map((c: any) => String(c ?? ''));
                    return [];
                  });
                } else if (Array.isArray(table?.data)) {
                  safeRows = (table.data as any[]).map((r: any) => Array.isArray(r) ? r.map((c: any) => String(c ?? '')) : []);
                } else if (Array.isArray(table?.df)) {
                  safeRows = (table.df as any[]).map((r: any) => Array.isArray(r) ? r.map((c: any) => String(c ?? '')) : []);
                }
              } catch {}
              return {
                type: 'enhanced_table',
                headers: safeHeaders,
                rows: safeRows,
                metadata: table?.metadata || {}
              };
            })
          ]
        },
        advancedData: {
          ...advancedData,
          processingTime: totalProcessingTime
        },
        chunkedDocument,
        createdAt: new Date()
      };

      // Cache the result
      this.documentCache.set(filename, enhancedDocument);

      console.log(`✅ Enhanced PDF processing complete in ${totalProcessingTime}ms`);
      console.log(`📊 Document type: ${advancedData.documentType}`);
      console.log(`📊 Tables found: ${advancedData.extractedTables.length}`);
      console.log(`📊 Images detected: ${advancedData.detectedImages.length}`);
      console.log(`📊 Layout elements: ${advancedData.layoutElements.length}`);
      console.log(`📊 Confidence: ${(advancedData.confidence * 100).toFixed(1)}%`);

      return enhancedDocument;

    } catch (error) {
      console.error(`❌ Enhanced PDF processing failed:`, error);
      
      // Fallback to basic processing
      console.log(`🔄 Falling back to basic PDF processing...`);
      const basicDocument = await pdfProcessor.extractTextFromPDF(file);
      
      return {
        id: basicDocument.filename,
        filename,
        totalPages: basicDocument.totalPages,
        extractedText: basicDocument.pages[0]?.text || '',
        structuredData: basicDocument.structuredData,
        advancedData: {
          layoutElements: [],
          extractedTables: [],
          detectedImages: [],
          documentType: 'unknown',
          confidence: 0.3,
          processingTime: Date.now() - startTime
        },
        createdAt: new Date()
      };
    }
  }

  /**
   * Create document session with enhanced capabilities
   */
  createDocumentSession(
    sessionId: string, 
    document: EnhancedPDFDocument
  ): DocumentSession {
    console.log(`📁 Creating enhanced document session: ${sessionId}`);
    
    if (document.chunkedDocument) {
      return documentSessionManager.createSession(
        sessionId,
        document.id,
        document.filename,
        document.chunkedDocument
      );
    } else {
      // Create chunked document if not exists
      const documentId = this.generateDocumentId(document.filename);
      const chunkedDocument = documentChunker.chunkDocument(
        documentId,
        document.filename,
        document.extractedText,
        document.structuredData
      );
      
      return documentSessionManager.createSession(
        sessionId,
        documentId,
        document.filename,
        chunkedDocument
      );
    }
  }

  /**
   * Search document session with enhanced capabilities
   */
  searchDocumentSession(sessionId: string, query: string): any[] {
    const session = documentSessionManager.getSession(sessionId);
    if (!session) {
      console.log(`❌ Session not found: ${sessionId}`);
      return [];
    }

    // Enhanced search that includes table and image data
    const results = documentSessionManager.searchSession(sessionId, query);
    
    // Add advanced data to search results if available
    const document = this.getDocument(session.filename);
    if (document && document.advancedData) {
      // Search in table data
      const tableResults = document.advancedData.extractedTables
        .filter(table => 
          table.headers.some((h: string) => h.toLowerCase().includes(query.toLowerCase())) ||
          table.rows.some((row: any) => 
            row.cells.some((cell: any) => 
              cell.content.toLowerCase().includes(query.toLowerCase())
            )
          )
        )
        .map(table => ({
          type: 'table',
          content: `Table: ${table.headers.join(' | ')}`,
          relevance: 0.8
        }));

      results.push(...tableResults);
    }

    return results;
  }

  /**
   * Get enhanced document from cache
   */
  getDocument(filename: string): EnhancedPDFDocument | undefined {
    return this.documentCache.get(filename);
  }

  /**
   * Generate summary with enhanced information
   */
  generateEnhancedSummary(document: EnhancedPDFDocument): string {
    const summary = [];
    
    summary.push(`📄 Enhanced Document Analysis: ${document.filename}`);
    summary.push(`📊 Basic Statistics:`);
    summary.push(`   • Total Pages: ${document.totalPages}`);
    summary.push(`   • Text Length: ${document.extractedText.length.toLocaleString()} characters`);
    summary.push(`   • Processing Time: ${document.advancedData.processingTime}ms`);
    
    // Advanced data summary
    summary.push(`\n🚀 Advanced Features:`);
    summary.push(`   • Document Type: ${document.advancedData.documentType}`);
    summary.push(`   • Confidence: ${(document.advancedData.confidence * 100).toFixed(1)}%`);
    summary.push(`   • Layout Elements: ${document.advancedData.layoutElements.length}`);
    summary.push(`   • Enhanced Tables: ${document.advancedData.extractedTables.length}`);
    summary.push(`   • Detected Images: ${document.advancedData.detectedImages.length}`);
    
    // Structured data summary
    if (document.structuredData.products.length > 0) {
      summary.push(`\n🛒 Shopping Cart Analysis:`);
      summary.push(`   • Total Products: ${document.structuredData.products.length}`);
      summary.push(`   • Total Items: ${document.structuredData.metadata.totalItems || 0}`);
      summary.push(`   • Total Value: ${document.structuredData.metadata.totalValue || 'N/A'}`);
    }
    
    // Table summary
    if (document.structuredData.tables.length > 0) {
      summary.push(`\n📊 Table Analysis:`);
      summary.push(`   • Total Tables: ${document.structuredData.tables.length}`);
      document.structuredData.tables.forEach((table, index) => {
        const rowCount = table.rows?.length || 0;
        const colCount = table.headers?.length || 0;
        summary.push(`   • Table ${index + 1}: ${rowCount} rows × ${colCount} columns`);
      });
    }
    
    // Chunking summary
    if (document.chunkedDocument) {
      summary.push(`\n🔪 Progressive Loading:`);
      summary.push(`   • Total Chunks: ${document.chunkedDocument.totalChunks}`);
      summary.push(`   • Total Words: ${document.chunkedDocument.totalWords.toLocaleString()}`);
      summary.push(`   • Average Chunk Size: ${Math.round(document.chunkedDocument.totalWords / document.chunkedDocument.totalChunks)} words`);
    }
    
    return summary.join('\n');
  }

  /**
   * Export table data in various formats
   */
  exportTableData(document: EnhancedPDFDocument, format: 'markdown' | 'json' | 'csv' = 'markdown'): string {
    const tables = document.advancedData.extractedTables;
    
    if (tables.length === 0) {
      return 'No tables found in document.';
    }

    switch (format) {
      case 'markdown':
        return tables.map((table, index) => {
          return `## Table ${index + 1}\n\n${tableExtractor.toMarkdown(table)}\n`;
        }).join('\n');
      
      case 'json':
        return JSON.stringify(tables.map(table => tableExtractor.toJSON(table)), null, 2);
      
      case 'csv':
        return tables.map((table, index) => {
          const csv = [
            `# Table ${index + 1}`,
            table.headers.join(','),
            ...table.rows.map(row => row.cells.map(cell => cell.content).join(','))
          ].join('\n');
          return csv;
        }).join('\n\n');
      
      default:
        return 'Unsupported format.';
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.documentCache.clear();
    console.log('📄 Enhanced PDF cache cleared');
  }

  /**
   * Generate document ID
   */
  private generateDocumentId(filename: string): string {
    return `doc_${filename.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}`;
  }
}

export const enhancedPDFProcessor = EnhancedPDFProcessor.getInstance(); 