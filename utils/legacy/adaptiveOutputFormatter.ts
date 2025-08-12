// Adaptive Output Formatter for Industry-Standard File Processing
import { ProcessedFile, StructuredData } from './universalFileProcessor';

export interface FormattedOutput {
  content: string;
  type: OutputType;
  metadata: {
    originalFile: string;
    processingTime: number;
    wordCount: number;
    characterCount: number;
  };
  downloadData?: {
    json?: any;
    csv?: string;
    markdown?: string;
  };
}

export type OutputType = 'table' | 'json' | 'code' | 'text' | 'summary' | 'mixed';

export interface FormatOptions {
  includeMetadata?: boolean;
  includeDownload?: boolean;
  maxRows?: number;
  maxColumns?: number;
  language?: string;
}

export class AdaptiveOutputFormatter {
  
  detectOutputType(files: ProcessedFile[]): OutputType {
    if (files.length === 0) return 'text';
    
    const file = files[0]; // For now, use the first file
    
    // Check for structured data
    if (file.structuredData.tables && file.structuredData.tables.length > 0) {
      return 'table';
    }
    
    if (file.structuredData.products && file.structuredData.products.length > 0) {
      return 'table';
    }
    
    if (file.structuredData.codeBlocks && file.structuredData.codeBlocks.length > 0) {
      return 'code';
    }
    
    // Check for JSON-like content
    if (file.type === 'json' || file.content.trim().startsWith('{') || file.content.trim().startsWith('[')) {
      return 'json';
    }
    
    // Check for mixed content
    if (file.structuredData.headers && file.structuredData.headers.length > 0) {
      return 'mixed';
    }
    
    return 'text';
  }
  
  formatOutput(files: ProcessedFile[], options: FormatOptions = {}): FormattedOutput {
    const outputType = this.detectOutputType(files);
    
    switch (outputType) {
      case 'table':
        return this.formatAsTable(files, options);
      case 'json':
        return this.formatAsJSON(files, options);
      case 'code':
        return this.formatAsCode(files, options);
      case 'mixed':
        return this.formatAsMixed(files, options);
      default:
        return this.formatAsText(files, options);
    }
  }
  
  private formatAsTable(files: ProcessedFile[], options: FormatOptions): FormattedOutput {
    const file = files[0];
    const tables = file.structuredData.tables || [];
    const products = file.structuredData.products || [];
    
    let content = '';
    let downloadData: any = {};
    
    // Format products as table
    if (products.length > 0) {
      content += this.formatProductsTable(products, options);
      downloadData.json = products;
      downloadData.csv = this.convertProductsToCSV(products);
    }
    
    // Format other tables
    if (tables.length > 0) {
      content += this.formatDataTables(tables, options);
      downloadData.json = { ...downloadData.json, tables };
    }
    
    return {
      content,
      type: 'table',
      metadata: {
        originalFile: file.name,
        processingTime: file.processingTime,
        wordCount: file.content.split(/\s+/).length,
        characterCount: file.content.length
      },
      downloadData
    };
  }
  
  private formatProductsTable(products: any[], options: FormatOptions): string {
    if (products.length === 0) return '';
    
    const maxRows = options.maxRows || 50;
    const displayProducts = products.slice(0, maxRows);
    
    let table = `## 📊 Extracted Products (${products.length} items)\n\n`;
    
    // Determine columns based on first product
    const firstProduct = displayProducts[0];
    const columns = Object.keys(firstProduct);
    
    // Create table header
    table += '| ' + columns.join(' | ') + ' |\n';
    table += '| ' + columns.map(() => '---').join(' | ') + ' |\n';
    
    // Add rows
    displayProducts.forEach(product => {
      const row = columns.map(col => {
        const value = product[col];
        return typeof value === 'string' ? value : JSON.stringify(value);
      });
      table += '| ' + row.join(' | ') + ' |\n';
    });
    
    if (products.length > maxRows) {
      table += `\n*Showing ${maxRows} of ${products.length} items*\n`;
    }
    
    return table + '\n';
  }
  
  private formatDataTables(tables: any[], options: FormatOptions): string {
    let content = '';
    
    tables.forEach((table, index) => {
      content += `## 📋 Table ${index + 1} (${table.type || 'data'})\n\n`;
      
      if (table.headers && table.rows) {
        content += '| ' + table.headers.join(' | ') + ' |\n';
        content += '| ' + table.headers.map(() => '---').join(' | ') + ' |\n';
        
        const maxRows = options.maxRows || 20;
        const displayRows = table.rows.slice(0, maxRows);
        
        displayRows.forEach((row: any) => {
          const values = table.headers.map((header: string) => {
            const value = row[header];
            return typeof value === 'string' ? value : JSON.stringify(value);
          });
          content += '| ' + values.join(' | ') + ' |\n';
        });
        
        if (table.rows.length > maxRows) {
          content += `\n*Showing ${maxRows} of ${table.rows.length} rows*\n`;
        }
      }
      
      content += '\n';
    });
    
    return content;
  }
  
  private formatAsJSON(files: ProcessedFile[], options: FormatOptions): FormattedOutput {
    const file = files[0];
    
    let content = '## 📄 JSON Data\n\n';
    content += '```json\n';
    
    try {
      const jsonData = JSON.parse(file.content);
      content += JSON.stringify(jsonData, null, 2);
    } catch {
      content += file.content;
    }
    
    content += '\n```\n';
    
    return {
      content,
      type: 'json',
      metadata: {
        originalFile: file.name,
        processingTime: file.processingTime,
        wordCount: file.content.split(/\s+/).length,
        characterCount: file.content.length
      },
      downloadData: {
        json: file.content
      }
    };
  }
  
  private formatAsCode(files: ProcessedFile[], options: FormatOptions): FormattedOutput {
    const file = files[0];
    const codeBlocks = file.structuredData.codeBlocks || [];
    
    let content = '## 💻 Code Analysis\n\n';
    
    if (codeBlocks.length > 0) {
      codeBlocks.forEach((block: any, index: number) => {
        content += `### Code Block ${index + 1}\n\n`;
        content += `\`\`\`${block.language || 'text'}\n`;
        content += block.content;
        content += '\n```\n\n';
      });
    } else {
      content += '```text\n';
      content += file.content;
      content += '\n```\n';
    }
    
    return {
      content,
      type: 'code',
      metadata: {
        originalFile: file.name,
        processingTime: file.processingTime,
        wordCount: file.content.split(/\s+/).length,
        characterCount: file.content.length
      }
    };
  }
  
  private formatAsMixed(files: ProcessedFile[], options: FormatOptions): FormattedOutput {
    const file = files[0];
    
    let content = '## 📄 Document Analysis\n\n';
    
    // Add summary if available
    if (file.structuredData.metadata?.summary) {
      content += `### Summary\n${file.structuredData.metadata.summary}\n\n`;
    }
    
    // Add headers if available
    if (file.structuredData.headers && file.structuredData.headers.length > 0) {
      content += '### Document Structure\n\n';
      file.structuredData.headers.slice(0, 10).forEach((header: string, index: number) => {
        content += `${index + 1}. ${header}\n`;
      });
      content += '\n';
    }
    
    // Add content preview
    const previewLength = 500;
    const preview = file.content.length > previewLength 
      ? file.content.substring(0, previewLength) + '...'
      : file.content;
    
    content += '### Content Preview\n\n';
    content += preview;
    
    if (file.content.length > previewLength) {
      content += `\n\n*Full content: ${file.content.length} characters*`;
    }
    
    return {
      content,
      type: 'mixed',
      metadata: {
        originalFile: file.name,
        processingTime: file.processingTime,
        wordCount: file.content.split(/\s+/).length,
        characterCount: file.content.length
      }
    };
  }
  
  private formatAsText(files: ProcessedFile[], options: FormatOptions): FormattedOutput {
    const file = files[0];
    
    let content = '## 📄 Document Content\n\n';
    
    if (options.includeMetadata) {
      content += `**File:** ${file.name}\n`;
      content += `**Type:** ${file.type}\n`;
      content += `**Size:** ${this.formatFileSize(file.size)}\n`;
      content += `**Processing Time:** ${file.processingTime}ms\n\n`;
    }
    
    content += file.content;
    
    return {
      content,
      type: 'text',
      metadata: {
        originalFile: file.name,
        processingTime: file.processingTime,
        wordCount: file.content.split(/\s+/).length,
        characterCount: file.content.length
      }
    };
  }
  
  private convertProductsToCSV(products: any[]): string {
    if (products.length === 0) return '';
    
    const headers = Object.keys(products[0]);
    const csvRows = [headers.join(',')];
    
    products.forEach(product => {
      const row = headers.map(header => {
        const value = product[header];
        const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
        return `"${stringValue.replace(/"/g, '""')}"`;
      });
      csvRows.push(row.join(','));
    });
    
    return csvRows.join('\n');
  }
  
  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

// Export singleton instance
export const adaptiveOutputFormatter = new AdaptiveOutputFormatter(); 