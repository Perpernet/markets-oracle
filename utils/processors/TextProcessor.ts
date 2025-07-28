// Text Processor for Universal File Processing System
import { FileProcessor, ExtractedContent, StructuredData, FileMetadata } from '../universalFileProcessor';

export class TextProcessor implements FileProcessor {
  canProcess(file: File): boolean {
    return file.type.startsWith('text/') || 
           file.type === 'application/json' || 
           file.type === 'text/xml' ||
           file.type === 'text/csv' ||
           ['txt', 'md', 'json', 'xml', 'csv'].includes(file.name.split('.').pop()?.toLowerCase() || '');
  }

  async extractText(file: File): Promise<ExtractedContent> {
    const startTime = Date.now();
    
    try {
      console.log(`📄 Text Processor: Extracting text from ${file.name}`);
      
      const text = await this.fileToText(file);
      const processingTime = Date.now() - startTime;
      
      const textContentLength = text.length;
      const estimatedTokens = Math.ceil(textContentLength / 4);
      
      return {
        text,
        metadata: {
          name: file.name,
          type: this.getFileType(file),
          size: file.size,
          wordCount: text.split(/\s+/).length,
          mimeType: file.type,
          extension: file.name.split('.').pop() || '',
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
      console.error(`❌ Text Processor: Error extracting text from ${file.name}:`, error);
      
      return {
        text: '',
        metadata: {
          name: file.name,
          type: this.getFileType(file),
          size: file.size,
          mimeType: file.type,
          extension: file.name.split('.').pop() || '',
          lastModified: new Date(file.lastModified),
          // New content-based metadata
          textContentLength: 0,
          estimatedTokens: 0,
          processingStrategy: 'full'
        },
        processingTime,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  extractStructuredData(content: string): StructuredData {
    try {
      const fileType = this.detectContentType(content);
      
      switch (fileType) {
        case 'csv':
          return this.extractCSVData(content);
        case 'json':
          return this.extractJSONData(content);
        case 'xml':
          return this.extractXMLData(content);
        case 'markdown':
          return this.extractMarkdownData(content);
        default:
          return this.extractPlainTextData(content);
      }
      
    } catch (error) {
      console.error('❌ Text Processor: Error extracting structured data:', error);
      return {};
    }
  }

  getMetadata(file: File): FileMetadata {
    return {
      name: file.name,
      type: this.getFileType(file),
      size: file.size,
      mimeType: file.type,
      extension: file.name.split('.').pop() || '',
      lastModified: new Date(file.lastModified)
    };
  }

  getSupportedTypes(): string[] {
    return [
      'text/plain',
      'text/csv',
      'text/markdown',
      'text/xml',
      'application/json',
      'txt',
      'csv',
      'md',
      'xml',
      'json'
    ];
  }

  private async fileToText(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result);
      };
      reader.onerror = reject;
      reader.readAsText(file, 'utf-8');
    });
  }

  private getFileType(file: File): string {
    const extension = file.name.split('.').pop()?.toLowerCase();
    
    if (file.type === 'text/csv' || extension === 'csv') return 'csv';
    if (file.type === 'application/json' || extension === 'json') return 'json';
    if (file.type === 'text/markdown' || extension === 'md') return 'markdown';
    if (file.type === 'text/xml' || extension === 'xml') return 'xml';
    
    return 'txt';
  }

  private detectContentType(content: string): string {
    const firstLine = content.trim().split('\n')[0];
    
    // Try to detect CSV
    if (firstLine.includes(',') && firstLine.split(',').length > 2) {
      return 'csv';
    }
    
    // Try to detect JSON
    try {
      JSON.parse(content);
      return 'json';
    } catch {
      // Not JSON
    }
    
    // Try to detect XML
    if (content.trim().startsWith('<?xml') || content.trim().startsWith('<')) {
      return 'xml';
    }
    
    // Try to detect Markdown
    if (content.includes('# ') || content.includes('## ') || content.includes('### ')) {
      return 'markdown';
    }
    
    return 'txt';
  }

  private extractCSVData(content: string): StructuredData {
    const lines = content.split('\n').filter(line => line.trim());
    if (lines.length === 0) return {};
    
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const rows = lines.slice(1).map(line => {
      const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
      const row: any = {};
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      return row;
    });
    
    return {
      tables: [{
        headers,
        rows,
        type: 'csv'
      }],
      metadata: {
        summary: `CSV file with ${rows.length} rows and ${headers.length} columns`,
        keywords: headers
      }
    };
  }

  private extractJSONData(content: string): StructuredData {
    try {
      const data = JSON.parse(content);
      
      if (Array.isArray(data)) {
        return {
          tables: [{
            headers: Object.keys(data[0] || {}),
            rows: data,
            type: 'json-array'
          }],
          metadata: {
            summary: `JSON array with ${data.length} items`,
            keywords: Object.keys(data[0] || {})
          }
        };
      } else {
        return {
          metadata: {
            summary: `JSON object with ${Object.keys(data).length} properties`,
            keywords: Object.keys(data)
          }
        };
      }
    } catch {
      return {};
    }
  }

  private extractXMLData(content: string): StructuredData {
    try {
      // Simple XML parsing (for basic structure)
      const tags = content.match(/<[^>]+>/g) || [];
      const uniqueTags = Array.from(new Set(tags.map(tag => tag.replace(/[<>/]/g, ''))));
      
      return {
        metadata: {
          summary: `XML document with ${uniqueTags.length} unique tags`,
          keywords: uniqueTags
        }
      };
    } catch {
      return {};
    }
  }

  private extractMarkdownData(content: string): StructuredData {
    const lines = content.split('\n');
    const headers: string[] = [];
    const lists: any[] = [];
    let currentList: string[] = [];
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      // Extract headers
      if (trimmed.startsWith('# ')) {
        headers.push(trimmed.substring(2));
      } else if (trimmed.startsWith('## ')) {
        headers.push(trimmed.substring(3));
      } else if (trimmed.startsWith('### ')) {
        headers.push(trimmed.substring(4));
      }
      
      // Extract lists
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('1. ')) {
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
    
    return {
      headers,
      lists,
      metadata: {
        summary: `Markdown document with ${headers.length} headers`,
        keywords: headers
      }
    };
  }

  private extractPlainTextData(content: string): StructuredData {
    const lines = content.split('\n');
    const headers: string[] = [];
    
    // Extract potential headers (lines with few words, all caps, or numbered)
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && 
          (trimmed.split(' ').length <= 5 || 
           /^[A-Z\s\d]+$/.test(trimmed) ||
           /^\d+\.\s/.test(trimmed))) {
        headers.push(trimmed);
      }
    }
    
    return {
      headers: headers.slice(0, 20),
      metadata: {
        summary: `Text document with ${lines.length} lines`,
        keywords: this.extractKeywords(content)
      }
    };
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