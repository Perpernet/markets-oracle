// 🚀 LlamaParse-Inspired Advanced PDF Processor
// Handles complex PDFs with tables, images, and structured layouts

import pdf from 'pdf-parse';
import { v4 as uuidv4 } from 'uuid';

export interface TableData {
  id: string;
  headers: string[];
  rows: string[][];
  metadata: {
    pageNumber: number;
    position: { x: number; y: number; width: number; height: number };
    confidence: number;
    type: 'structured' | 'unstructured' | 'mixed';
  };
}

export interface ImageData {
  id: string;
  pageNumber: number;
  position: { x: number; y: number; width: number; height: number };
  description?: string;
  ocrText?: string;
  type: 'chart' | 'diagram' | 'photo' | 'logo' | 'unknown';
}

export interface LayoutElement {
  id: string;
  type: 'text' | 'table' | 'image' | 'header' | 'footer' | 'list';
  content: string;
  position: { x: number; y: number; width: number; height: number };
  pageNumber: number;
  metadata: {
    confidence: number;
    style?: string;
    font?: string;
    size?: number;
  };
}

export interface AdvancedPDFDocument {
  id: string;
  filename: string;
  totalPages: number;
  layoutElements: LayoutElement[];
  tables: TableData[];
  images: ImageData[];
  extractedText: string;
  metadata: {
    documentType: 'invoice' | 'report' | 'catalog' | 'contract' | 'manual' | 'unknown';
    hasTables: boolean;
    hasImages: boolean;
    hasStructuredData: boolean;
    language: string;
    confidence: number;
    processingTime: number;
  };
  createdAt: Date;
}

export class LlamaParseProcessor {
  private static instance: LlamaParseProcessor;
  private documentCache: Map<string, AdvancedPDFDocument> = new Map();

  static getInstance(): LlamaParseProcessor {
    if (!LlamaParseProcessor.instance) {
      LlamaParseProcessor.instance = new LlamaParseProcessor();
    }
    return LlamaParseProcessor.instance;
  }

  /**
   * Advanced PDF processing with table and image detection
   */
  async processPDF(file: any): Promise<AdvancedPDFDocument> {
    const startTime = Date.now();
    const filename = file.name;
    
    // Check cache first
    if (this.documentCache.has(filename)) {
      console.log(`📄 Using cached LlamaParse result for: ${filename}`);
      return this.documentCache.get(filename)!;
    }

    console.log(`🚀 LlamaParse Processing: ${filename}`);
    console.log(`📊 File size: ${(file.size / 1024 / 1024).toFixed(2)}MB`);

    try {
      // Get file buffer
      const buffer = await this.getFileBuffer(file);
      
      // Step 1: Extract basic text and layout information
      const pdfData = await pdf(buffer, {
        max: 0, // No page limit
        normalizeWhitespace: false,
        disableCombineTextItems: false
      });

      console.log(`📄 Basic extraction: ${pdfData.numpages} pages, ${pdfData.text.length} characters`);

      // Step 2: Advanced layout analysis
      const layoutElements = await this.analyzeLayout(pdfData);
      console.log(`🏗️ Layout analysis: ${layoutElements.length} elements detected`);

      // Step 3: Table detection and extraction
      const tables = await this.extractTables(pdfData, layoutElements);
      console.log(`📊 Table extraction: ${tables.length} tables found`);

      // Step 4: Image detection and analysis
      const images = await this.detectImages(pdfData, layoutElements);
      console.log(`🖼️ Image detection: ${images.length} images found`);

      // Step 5: Document classification
      const metadata = await this.classifyDocument(pdfData, tables, images, layoutElements);

      const processingTime = Date.now() - startTime;

      const document: AdvancedPDFDocument = {
        id: uuidv4(),
        filename,
        totalPages: pdfData.numpages || 1,
        layoutElements,
        tables,
        images,
        extractedText: pdfData.text,
        metadata: {
          ...metadata,
          processingTime
        },
        createdAt: new Date()
      };

      // Cache the result
      this.documentCache.set(filename, document);

      console.log(`✅ LlamaParse processing complete in ${processingTime}ms`);
      console.log(`📊 Document type: ${metadata.documentType}`);
      console.log(`📊 Tables: ${tables.length}, Images: ${images.length}`);
      console.log(`📊 Layout elements: ${layoutElements.length}`);

      return document;

    } catch (error) {
      console.error(`❌ LlamaParse processing failed:`, error);
      throw new Error(`Failed to process PDF with LlamaParse: ${error}`);
    }
  }

  /**
   * Advanced layout analysis using text positioning and structure
   */
  private async analyzeLayout(pdfData: any): Promise<LayoutElement[]> {
    const elements: LayoutElement[] = [];
    const lines = pdfData.text.split('\n');
    
    let currentPage = 1;
    let yPosition = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Detect element type based on content and position
      const elementType = this.detectElementType(line, i, lines);
      
      // Estimate position (simplified - in real implementation, use PDF.js for exact positioning)
      const position = {
        x: 0,
        y: yPosition,
        width: line.length * 8, // Rough estimate
        height: 20
      };

      const element: LayoutElement = {
        id: `element_${currentPage}_${i}`,
        type: elementType,
        content: line,
        position,
        pageNumber: currentPage,
        metadata: {
          confidence: this.calculateConfidence(line, elementType),
          style: this.detectStyle(line),
          font: this.detectFont(line),
          size: this.detectFontSize(line)
        }
      };

      elements.push(element);
      yPosition += 25; // Move down for next line
    }

    return elements;
  }

  /**
   * Detect element type based on content and context
   */
  private detectElementType(line: string, index: number, allLines: string[]): LayoutElement['type'] {
    const lowerLine = line.toLowerCase();
    
    // Header detection
    if (line.length < 100 && (
      /^[A-Z\s\d]+$/.test(line) ||
      /^\d+\.\s/.test(line) ||
      /^[A-Z][a-z]+(\s+[A-Z][a-z]+)*$/.test(line) ||
      lowerLine.includes('page') ||
      lowerLine.includes('chapter') ||
      lowerLine.includes('section')
    )) {
      return 'header';
    }

    // Table detection
    if (this.isTableRow(line, allLines, index)) {
      return 'table';
    }

    // List detection
    if (/^[\-\*•]\s/.test(line) || /^\d+\.\s/.test(line)) {
      return 'list';
    }

    // Footer detection
    if (lowerLine.includes('©') || lowerLine.includes('confidential') || 
        lowerLine.includes('page') || lowerLine.includes('total')) {
      return 'footer';
    }

    // Image detection (placeholder text)
    if (lowerLine.includes('image') || lowerLine.includes('figure') || 
        lowerLine.includes('chart') || lowerLine.includes('diagram')) {
      return 'image';
    }

    return 'text';
  }

  /**
   * Detect if a line is part of a table
   */
  private isTableRow(line: string, allLines: string[], index: number): boolean {
    // Check for tab-separated or space-separated columns
    const hasMultipleColumns = /\t|\s{3,}/.test(line);
    const hasNumbers = /\d+/.test(line);
    
    // Check if surrounding lines also look like table rows
    const contextLines = allLines.slice(Math.max(0, index - 2), index + 3);
    const tableLikeLines = contextLines.filter(l => /\t|\s{3,}/.test(l.trim())).length;
    
    return hasMultipleColumns && hasNumbers && tableLikeLines >= 2;
  }

  /**
   * Extract tables from layout elements
   */
  private async extractTables(pdfData: any, layoutElements: LayoutElement[]): Promise<TableData[]> {
    const tables: TableData[] = [];
    const tableElements = layoutElements.filter(el => el.type === 'table');
    
    // Group consecutive table elements
    const tableGroups = this.groupTableElements(tableElements);
    
    for (let i = 0; i < tableGroups.length; i++) {
      const group = tableGroups[i];
      if (group.length < 2) continue; // Need at least header + data row
      
      const table = await this.parseTableGroup(group, i);
      if (table) {
        tables.push(table);
      }
    }

    return tables;
  }

  /**
   * Group consecutive table elements into table structures
   */
  private groupTableElements(tableElements: LayoutElement[]): LayoutElement[][] {
    const groups: LayoutElement[][] = [];
    let currentGroup: LayoutElement[] = [];
    
    for (const element of tableElements) {
      if (currentGroup.length === 0) {
        currentGroup = [element];
      } else {
        const lastElement = currentGroup[currentGroup.length - 1];
        
        // Check if elements are consecutive (same page, close position)
        if (element.pageNumber === lastElement.pageNumber &&
            Math.abs(element.position.y - lastElement.position.y) < 50) {
          currentGroup.push(element);
        } else {
          // Start new group
          if (currentGroup.length > 0) {
            groups.push([...currentGroup]);
          }
          currentGroup = [element];
        }
      }
    }
    
    // Add last group
    if (currentGroup.length > 0) {
      groups.push(currentGroup);
    }
    
    return groups;
  }

  /**
   * Parse a group of table elements into structured table data
   */
  private async parseTableGroup(group: LayoutElement[], tableIndex: number): Promise<TableData | null> {
    if (group.length < 2) return null;
    
    const rows: string[][] = [];
    
    for (const element of group) {
      // Split by tabs or multiple spaces
      const columns = element.content.split(/\t|\s{3,}/).map(col => col.trim()).filter(col => col);
      if (columns.length > 1) {
        rows.push(columns);
      }
    }
    
    if (rows.length < 2) return null; // Need at least header + data
    
    const headers = rows[0];
    const dataRows = rows.slice(1);
    
    // Calculate table position
    const firstElement = group[0];
    const lastElement = group[group.length - 1];
    
    const table: TableData = {
      id: `table_${tableIndex}`,
      headers,
      rows: dataRows,
      metadata: {
        pageNumber: firstElement.pageNumber,
        position: {
          x: firstElement.position.x,
          y: firstElement.position.y,
          width: Math.max(...dataRows.map(row => row.join('').length * 8)),
          height: group.length * 25
        },
        confidence: this.calculateTableConfidence(headers, dataRows),
        type: this.determineTableType(headers, dataRows)
      }
    };
    
    return table;
  }

  /**
   * Detect images in the document
   */
  private async detectImages(pdfData: any, layoutElements: LayoutElement[]): Promise<ImageData[]> {
    const images: ImageData[] = [];
    const imageElements = layoutElements.filter(el => el.type === 'image');
    
    for (let i = 0; i < imageElements.length; i++) {
      const element = imageElements[i];
      
      const image: ImageData = {
        id: `image_${i}`,
        pageNumber: element.pageNumber,
        position: element.position,
        description: element.content,
        type: this.classifyImageType(element.content)
      };
      
      images.push(image);
    }
    
    return images;
  }

  /**
   * Classify document type based on content and structure
   */
  private async classifyDocument(
    pdfData: any, 
    tables: TableData[], 
    images: ImageData[], 
    layoutElements: LayoutElement[]
  ): Promise<AdvancedPDFDocument['metadata']> {
    const text = pdfData.text.toLowerCase();
    
    let documentType: AdvancedPDFDocument['metadata']['documentType'] = 'unknown';
    let confidence = 0.5;
    
    // Invoice detection
    if (text.includes('invoice') || text.includes('bill') || text.includes('receipt') ||
        tables.some(t => t.headers.some(h => h.toLowerCase().includes('price') || h.toLowerCase().includes('amount')))) {
      documentType = 'invoice';
      confidence = 0.9;
    }
    
    // Report detection
    else if (text.includes('report') || text.includes('analysis') || text.includes('summary') ||
             layoutElements.filter(el => el.type === 'header').length > 3) {
      documentType = 'report';
      confidence = 0.8;
    }
    
    // Catalog detection
    else if (text.includes('catalog') || text.includes('product') || text.includes('item') ||
             tables.some(t => t.headers.some(h => h.toLowerCase().includes('product') || h.toLowerCase().includes('item')))) {
      documentType = 'catalog';
      confidence = 0.85;
    }
    
    // Contract detection
    else if (text.includes('contract') || text.includes('agreement') || text.includes('terms') ||
             text.includes('clause') || text.includes('section')) {
      documentType = 'contract';
      confidence = 0.8;
    }
    
    // Manual detection
    else if (text.includes('manual') || text.includes('guide') || text.includes('instruction') ||
             text.includes('step') || text.includes('procedure')) {
      documentType = 'manual';
      confidence = 0.75;
    }
    
    return {
      documentType,
      hasTables: tables.length > 0,
      hasImages: images.length > 0,
      hasStructuredData: tables.length > 0 || layoutElements.filter(el => el.type === 'list').length > 0,
      language: this.detectLanguage(pdfData.text),
      confidence,
      processingTime: 0 // Will be set by caller
    };
  }

  /**
   * Helper methods
   */
  private async getFileBuffer(file: any): Promise<Buffer> {
    if (file.arrayBuffer) {
      const arrayBuffer = await file.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } else if (file.data) {
      return Buffer.from(file.data, 'base64');
    } else if (file.content) {
      return Buffer.from(file.content, 'base64');
    } else {
      throw new Error('File object does not contain readable data');
    }
  }

  private calculateConfidence(line: string, type: LayoutElement['type']): number {
    // Base confidence on line characteristics
    let confidence = 0.7;
    
    if (type === 'header' && line.length < 100) confidence += 0.2;
    if (type === 'table' && /\t|\s{3,}/.test(line)) confidence += 0.2;
    if (type === 'list' && /^[\-\*•]\s/.test(line)) confidence += 0.2;
    
    return Math.min(confidence, 1.0);
  }

  private detectStyle(line: string): string {
    if (/^[A-Z\s]+$/.test(line)) return 'uppercase';
    if (/^[a-z\s]+$/.test(line)) return 'lowercase';
    if (/^\d+\.\s/.test(line)) return 'numbered';
    return 'normal';
  }

  private detectFont(line: string): string {
    // Simplified font detection
    if (line.length < 50) return 'header';
    if (line.length > 200) return 'body';
    return 'normal';
  }

  private detectFontSize(line: string): number {
    // Simplified size detection
    if (line.length < 30) return 16;
    if (line.length < 100) return 14;
    return 12;
  }

  private calculateTableConfidence(headers: string[], rows: string[][]): number {
    if (headers.length < 2) return 0.3;
    if (rows.length < 1) return 0.4;
    
    // Check for consistent column count
    const columnCounts = rows.map(row => row.length);
    const consistentColumns = columnCounts.every(count => count === headers.length);
    
    return consistentColumns ? 0.9 : 0.6;
  }

  private determineTableType(headers: string[], rows: string[][]): TableData['metadata']['type'] {
    const headerText = headers.join(' ').toLowerCase();
    
    if (headerText.includes('price') || headerText.includes('amount') || headerText.includes('total')) {
      return 'structured';
    }
    
    if (headers.length >= 3 && rows.length >= 2) {
      return 'structured';
    }
    
    return 'unstructured';
  }

  private classifyImageType(description: string): ImageData['type'] {
    const lowerDesc = description.toLowerCase();
    
    if (lowerDesc.includes('chart') || lowerDesc.includes('graph')) return 'chart';
    if (lowerDesc.includes('diagram') || lowerDesc.includes('flow')) return 'diagram';
    if (lowerDesc.includes('photo') || lowerDesc.includes('image')) return 'photo';
    if (lowerDesc.includes('logo') || lowerDesc.includes('brand')) return 'logo';
    
    return 'unknown';
  }

  private detectLanguage(text: string): string {
    // Simple language detection
    if (text.includes('€')) return 'de';
    if (text.includes('£')) return 'en';
    if (text.includes('¥')) return 'ja';
    return 'en';
  }

  /**
   * Get document from cache
   */
  getDocument(filename: string): AdvancedPDFDocument | undefined {
    return this.documentCache.get(filename);
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.documentCache.clear();
    console.log('📄 LlamaParse cache cleared');
  }
}

export const llamaParseProcessor = LlamaParseProcessor.getInstance(); 