// PDF Processor for Universal File Processing System
import { FileProcessor, ExtractedContent, StructuredData, FileMetadata } from '../universalFileProcessor';
import { pdfProcessor } from '../pdfProcessor';

export class PDFProcessor implements FileProcessor {
  canProcess(file: File): boolean {
    return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  }

  async extractText(file: File): Promise<ExtractedContent> {
    const startTime = Date.now();
    
    try {
      console.log(`📄 PDF Processor: Extracting text from ${file.name}`);
      
      // Convert File to the format expected by existing pdfProcessor
      const fileData = {
        name: file.name,
        type: file.type,
        size: file.size,
        data: await this.fileToBase64(file)
      };
      
      const pdfDocument = await pdfProcessor.extractTextFromPDF(fileData);
      
      const processingTime = Date.now() - startTime;
      
      const extractedText = pdfDocument.pages.map(page => page.text).join('\n\n');
      const textContentLength = extractedText.length;
      const estimatedTokens = Math.ceil(textContentLength / 4);
      
      return {
        text: extractedText,
        metadata: {
          name: file.name,
          type: 'pdf',
          size: file.size,
          pages: pdfDocument.totalPages,
          wordCount: pdfDocument.totalWordCount,
          mimeType: file.type,
          extension: 'pdf',
          lastModified: new Date(file.lastModified),
          // New content-based metadata
          textContentLength,
          estimatedTokens,
          processingStrategy: textContentLength < 8000 ? 'full' : textContentLength < 20000 ? 'summary' : 'chunked'
        },
        processingTime,
        success: true
      };
      
    } catch (error) {
      const processingTime = Date.now() - startTime;
      console.error(`❌ PDF Processor: Error extracting text from ${file.name}:`, error);
      
      return {
        text: '',
        metadata: {
          name: file.name,
          type: 'pdf',
          size: file.size,
          mimeType: file.type,
          extension: 'pdf',
          lastModified: new Date(file.lastModified)
        },
        processingTime,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  extractStructuredData(content: string): StructuredData {
    try {
      // Use existing PDF processor's structured data extraction
      const mockFile = { name: 'temp.pdf', type: 'application/pdf', size: content.length };
      const structuredData = pdfProcessor['extractStructuredData'](content);
      
      return {
        tables: structuredData.tables || [],
        products: structuredData.products || [],
        pricing: structuredData.pricing || [],
        headers: this.extractHeaders(content),
        lists: this.extractLists(content),
        metadata: {
          summary: this.generateSummary(content),
          keywords: this.extractKeywords(content)
        }
      };
      
    } catch (error) {
      console.error('❌ PDF Processor: Error extracting structured data:', error);
      return {};
    }
  }

  getMetadata(file: File): FileMetadata {
    return {
      name: file.name,
      type: 'pdf',
      size: file.size,
      mimeType: file.type,
      extension: 'pdf',
      lastModified: new Date(file.lastModified)
    };
  }

  getSupportedTypes(): string[] {
    return ['application/pdf', 'pdf'];
  }

  private async fileToBase64(file: File | any): Promise<string> {
    // Server-side file processing - handle different file formats
    if (file.arrayBuffer) {
      // If it's a File object with arrayBuffer method
      const arrayBuffer = await file.arrayBuffer();
      return Buffer.from(arrayBuffer).toString('base64');
    } else if ((file as any).data) {
      // If it's already base64 data
      return (file as any).data;
    } else if ((file as any).content) {
      // Alternative property name
      return (file as any).content;
    } else {
      // Fallback: try to read as buffer
      try {
        const buffer = Buffer.from(file as any);
        return buffer.toString('base64');
      } catch (error) {
        throw new Error('Unable to convert file to base64');
      }
    }
  }

  private extractHeaders(content: string): string[] {
    const headers: string[] = [];
    const lines = content.split('\n');
    
    for (const line of lines) {
      const trimmed = line.trim();
      // Simple header detection (lines with few words, ending with numbers, or all caps)
      if (trimmed && 
          (trimmed.split(' ').length <= 5 || 
           /^[A-Z\s\d]+$/.test(trimmed) ||
           /^\d+\.\s/.test(trimmed))) {
        headers.push(trimmed);
      }
    }
    
    return headers.slice(0, 20); // Limit to first 20 headers
  }

  private extractLists(content: string): any[] {
    const lists: any[] = [];
    const lines = content.split('\n');
    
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
    
    // Add final list if it exists
    if (currentList.length > 1) {
      lists.push(currentList);
    }
    
    return lists;
  }

  private generateSummary(content: string): string {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 10);
    const summarySentences = sentences.slice(0, 3);
    return summarySentences.join('. ') + '.';
  }

  private extractKeywords(content: string): string[] {
    const words = content.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 3);
    
    const wordCount: { [key: string]: number } = {};
    words.forEach(word => {
      wordCount[word] = (wordCount[word] || 0) + 1;
    });
    
    return Object.entries(wordCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([word]) => word);
  }
} 