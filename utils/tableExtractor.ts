// 🚀 Advanced Table Extraction Utility (LlamaParse-inspired)
// Handles complex table structures in PDFs with layout-aware parsing

export interface TableStructure {
  id: string;
  headers: string[];
  rows: TableRow[];
  metadata: {
    pageNumber: number;
    position: { x: number; y: number; width: number; height: number };
    confidence: number;
    type: 'structured' | 'unstructured' | 'mixed';
    columnCount: number;
    rowCount: number;
    hasHeaders: boolean;
    alignment: ('left' | 'center' | 'right')[];
  };
}

export interface TableRow {
  id: string;
  cells: TableCell[];
  rowIndex: number;
  type: 'header' | 'data' | 'footer';
}

export interface TableCell {
  id: string;
  content: string;
  columnIndex: number;
  rowIndex: number;
  position: { x: number; y: number; width: number; height: number };
  metadata: {
    dataType: 'text' | 'number' | 'currency' | 'date' | 'percentage';
    alignment: 'left' | 'center' | 'right';
    isHeader: boolean;
  };
}

export interface TableDetectionResult {
  tables: TableStructure[];
  confidence: number;
  processingTime: number;
  metadata: {
    totalTables: number;
    totalRows: number;
    totalCells: number;
    averageConfidence: number;
  };
}

export class TableExtractor {
  private static instance: TableExtractor;

  static getInstance(): TableExtractor {
    if (!TableExtractor.instance) {
      TableExtractor.instance = new TableExtractor();
    }
    return TableExtractor.instance;
  }

  /**
   * Extract tables from PDF text with advanced layout detection
   */
  async extractTables(
    text: string, 
    pageNumber: number = 1,
    options: {
      minColumns?: number;
      minRows?: number;
      confidenceThreshold?: number;
    } = {}
  ): Promise<TableDetectionResult> {
    const startTime = Date.now();
    
    const {
      minColumns = 2,
      minRows = 2,
      confidenceThreshold = 0.6
    } = options;

    console.log(`📊 Table Extraction: Processing page ${pageNumber}`);
    console.log(`📊 Text length: ${text.length} characters`);

    try {
      // Step 1: Detect potential table regions
      const tableRegions = this.detectTableRegions(text);
      console.log(`📊 Detected ${tableRegions.length} potential table regions`);

      // Step 2: Parse each region into structured tables
      const tables: TableStructure[] = [];
      
      for (let i = 0; i < tableRegions.length; i++) {
        const region = tableRegions[i];
        const table = await this.parseTableRegion(region, pageNumber, i);
        
        if (table && 
            table.metadata.columnCount >= minColumns && 
            table.metadata.rowCount >= minRows &&
            table.metadata.confidence >= confidenceThreshold) {
          tables.push(table);
        }
      }

      // Step 3: Calculate overall statistics
      const totalRows = tables.reduce((sum, t) => sum + t.metadata.rowCount, 0);
      const totalCells = tables.reduce((sum, t) => sum + t.rows.reduce((s, r) => s + r.cells.length, 0), 0);
      const averageConfidence = tables.length > 0 
        ? tables.reduce((sum, t) => sum + t.metadata.confidence, 0) / tables.length 
        : 0;

      const processingTime = Date.now() - startTime;

      const result: TableDetectionResult = {
        tables,
        confidence: averageConfidence,
        processingTime,
        metadata: {
          totalTables: tables.length,
          totalRows,
          totalCells,
          averageConfidence
        }
      };

      console.log(`✅ Table extraction complete in ${processingTime}ms`);
      console.log(`📊 Found ${tables.length} tables with ${totalRows} rows and ${totalCells} cells`);
      console.log(`📊 Average confidence: ${(averageConfidence * 100).toFixed(1)}%`);

      return result;

    } catch (error) {
      console.error(`❌ Table extraction failed:`, error);
      throw new Error(`Failed to extract tables: ${error}`);
    }
  }

  /**
   * Detect regions in text that likely contain tables
   */
  private detectTableRegions(text: string): string[] {
    const lines = text.split('\n');
    const regions: string[] = [];
    let currentRegion: string[] = [];
    let inTableRegion = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Check if line looks like table content
      const isTableLine = this.isTableLine(line);
      
      if (isTableLine && !inTableRegion) {
        // Start new table region
        inTableRegion = true;
        currentRegion = [line];
      } else if (isTableLine && inTableRegion) {
        // Continue current table region
        currentRegion.push(line);
      } else if (!isTableLine && inTableRegion) {
        // End current table region
        if (currentRegion.length >= 2) {
          regions.push(currentRegion.join('\n'));
        }
        inTableRegion = false;
        currentRegion = [];
      }
    }

    // Handle table region at end of text
    if (inTableRegion && currentRegion.length >= 2) {
      regions.push(currentRegion.join('\n'));
    }

    return regions;
  }

  /**
   * Check if a line looks like table content
   */
  private isTableLine(line: string): boolean {
    if (!line || line.length < 10) return false;

    // Check for tab-separated content
    if (line.includes('\t')) return true;

    // Check for multiple columns separated by spaces
    const columns = line.split(/\s{3,}/);
    if (columns.length >= 2) {
      // Check if columns contain meaningful data
      const meaningfulColumns = columns.filter(col => col.trim().length > 0);
      if (meaningfulColumns.length >= 2) {
        return true;
      }
    }

    // Check for pipe-separated content (markdown tables)
    if (line.includes('|') && line.split('|').length >= 3) {
      return true;
    }

    // Check for comma-separated content (CSV-like)
    if (line.includes(',') && line.split(',').length >= 3) {
      return true;
    }

    return false;
  }

  /**
   * Parse a table region into structured table data
   */
  private async parseTableRegion(
    regionText: string, 
    pageNumber: number, 
    tableIndex: number
  ): Promise<TableStructure | null> {
    const lines = regionText.split('\n').filter(line => line.trim());
    if (lines.length < 2) return null;

    try {
      // Step 1: Determine table format and parse accordingly
      const format = this.detectTableFormat(lines);
      console.log(`📊 Table ${tableIndex}: Detected format: ${format}`);

      let headers: string[] = [];
      let rows: TableRow[] = [];

      switch (format) {
        case 'tab-separated':
          ({ headers, rows } = this.parseTabSeparatedTable(lines));
          break;
        case 'space-separated':
          ({ headers, rows } = this.parseSpaceSeparatedTable(lines));
          break;
        case 'pipe-separated':
          ({ headers, rows } = this.parsePipeSeparatedTable(lines));
          break;
        case 'comma-separated':
          ({ headers, rows } = this.parseCommaSeparatedTable(lines));
          break;
        default:
          return null;
      }

      if (rows.length === 0) return null;

      // Step 2: Analyze table structure and metadata
      const metadata = this.analyzeTableMetadata(headers, rows, pageNumber, tableIndex);

      // Step 3: Create table structure
      const table: TableStructure = {
        id: `table_${pageNumber}_${tableIndex}`,
        headers,
        rows,
        metadata
      };

      return table;

    } catch (error) {
      console.error(`❌ Failed to parse table region ${tableIndex}:`, error);
      return null;
    }
  }

  /**
   * Detect the format of table data
   */
  private detectTableFormat(lines: string[]): 'tab-separated' | 'space-separated' | 'pipe-separated' | 'comma-separated' | 'unknown' {
    const sampleLines = lines.slice(0, Math.min(5, lines.length));
    
    // Count separators in each line
    const separatorCounts = {
      tab: 0,
      space: 0,
      pipe: 0,
      comma: 0
    };

    sampleLines.forEach(line => {
      separatorCounts.tab += (line.match(/\t/g) || []).length;
      separatorCounts.space += (line.match(/\s{3,}/g) || []).length;
      separatorCounts.pipe += (line.match(/\|/g) || []).length;
      separatorCounts.comma += (line.match(/,/g) || []).length;
    });

    // Determine most common separator
    const maxCount = Math.max(...Object.values(separatorCounts));
    
    if (separatorCounts.tab === maxCount && maxCount > 0) return 'tab-separated';
    if (separatorCounts.space === maxCount && maxCount > 0) return 'space-separated';
    if (separatorCounts.pipe === maxCount && maxCount > 0) return 'pipe-separated';
    if (separatorCounts.comma === maxCount && maxCount > 0) return 'comma-separated';
    
    return 'unknown';
  }

  /**
   * Parse tab-separated table
   */
  private parseTabSeparatedTable(lines: string[]): { headers: string[]; rows: TableRow[] } {
    const headers = lines[0].split('\t').map(h => h.trim()).filter(h => h);
    const rows: TableRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cells = lines[i].split('\t').map(c => c.trim());
      const tableCells: TableCell[] = cells.map((content, colIndex) => ({
        id: `cell_${i}_${colIndex}`,
        content,
        columnIndex: colIndex,
        rowIndex: i,
        position: { x: colIndex * 100, y: i * 25, width: 100, height: 25 },
        metadata: {
          dataType: this.detectDataType(content),
          alignment: this.detectAlignment(content),
          isHeader: false
        }
      }));

      rows.push({
        id: `row_${i}`,
        cells: tableCells,
        rowIndex: i,
        type: 'data'
      });
    }

    return { headers, rows };
  }

  /**
   * Parse space-separated table
   */
  private parseSpaceSeparatedTable(lines: string[]): { headers: string[]; rows: TableRow[] } {
    const headers = lines[0].split(/\s{3,}/).map(h => h.trim()).filter(h => h);
    const rows: TableRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cells = lines[i].split(/\s{3,}/).map(c => c.trim());
      const tableCells: TableCell[] = cells.map((content, colIndex) => ({
        id: `cell_${i}_${colIndex}`,
        content,
        columnIndex: colIndex,
        rowIndex: i,
        position: { x: colIndex * 100, y: i * 25, width: 100, height: 25 },
        metadata: {
          dataType: this.detectDataType(content),
          alignment: this.detectAlignment(content),
          isHeader: false
        }
      }));

      rows.push({
        id: `row_${i}`,
        cells: tableCells,
        rowIndex: i,
        type: 'data'
      });
    }

    return { headers, rows };
  }

  /**
   * Parse pipe-separated table (markdown format)
   */
  private parsePipeSeparatedTable(lines: string[]): { headers: string[]; rows: TableRow[] } {
    // Skip separator line (e.g., |----|----|)
    const dataLines = lines.filter(line => !line.match(/^\|[\s\-:|]+\|$/));
    
    const headers = dataLines[0].split('|').map(h => h.trim()).filter(h => h);
    const rows: TableRow[] = [];

    for (let i = 1; i < dataLines.length; i++) {
      const cells = dataLines[i].split('|').map(c => c.trim());
      const tableCells: TableCell[] = cells.map((content, colIndex) => ({
        id: `cell_${i}_${colIndex}`,
        content,
        columnIndex: colIndex,
        rowIndex: i,
        position: { x: colIndex * 100, y: i * 25, width: 100, height: 25 },
        metadata: {
          dataType: this.detectDataType(content),
          alignment: this.detectAlignment(content),
          isHeader: false
        }
      }));

      rows.push({
        id: `row_${i}`,
        cells: tableCells,
        rowIndex: i,
        type: 'data'
      });
    }

    return { headers, rows };
  }

  /**
   * Parse comma-separated table
   */
  private parseCommaSeparatedTable(lines: string[]): { headers: string[]; rows: TableRow[] } {
    const headers = lines[0].split(',').map(h => h.trim()).filter(h => h);
    const rows: TableRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cells = lines[i].split(',').map(c => c.trim());
      const tableCells: TableCell[] = cells.map((content, colIndex) => ({
        id: `cell_${i}_${colIndex}`,
        content,
        columnIndex: colIndex,
        rowIndex: i,
        position: { x: colIndex * 100, y: i * 25, width: 100, height: 25 },
        metadata: {
          dataType: this.detectDataType(content),
          alignment: this.detectAlignment(content),
          isHeader: false
        }
      }));

      rows.push({
        id: `row_${i}`,
        cells: tableCells,
        rowIndex: i,
        type: 'data'
      });
    }

    return { headers, rows };
  }

  /**
   * Analyze table metadata and structure
   */
  private analyzeTableMetadata(
    headers: string[], 
    rows: TableRow[], 
    pageNumber: number, 
    tableIndex: number
  ): TableStructure['metadata'] {
    const columnCount = headers.length;
    const rowCount = rows.length;
    const totalCells = rows.reduce((sum, row) => sum + row.cells.length, 0);

    // Calculate confidence based on structure consistency
    let confidence = 0.7;
    
    // Bonus for consistent column count
    const consistentColumns = rows.every(row => row.cells.length === columnCount);
    if (consistentColumns) confidence += 0.2;
    
    // Bonus for meaningful headers
    const meaningfulHeaders = headers.filter(h => h.length > 0 && h.length < 50).length;
    if (meaningfulHeaders === columnCount) confidence += 0.1;

    // Determine table type
    let type: TableStructure['metadata']['type'] = 'unstructured';
    if (columnCount >= 3 && rowCount >= 3) {
      type = 'structured';
    } else if (columnCount >= 2 && rowCount >= 2) {
      type = 'mixed';
    }

    // Detect column alignments
    const alignment: ('left' | 'center' | 'right')[] = headers.map(() => 'left');

    return {
      pageNumber,
      position: { x: 0, y: tableIndex * 200, width: columnCount * 100, height: rowCount * 25 },
      confidence: Math.min(confidence, 1.0),
      type,
      columnCount,
      rowCount,
      hasHeaders: headers.length > 0,
      alignment
    };
  }

  /**
   * Detect data type of cell content
   */
  private detectDataType(content: string): TableCell['metadata']['dataType'] {
    if (!content) return 'text';
    
    // Currency detection
    if (/^[\$€£¥]\d+([.,]\d{2})?$/.test(content)) return 'currency';
    
    // Percentage detection
    if (/^\d+([.,]\d+)?%$/.test(content)) return 'percentage';
    
    // Date detection
    if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(content) || 
        /^\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}$/.test(content)) return 'date';
    
    // Number detection
    if (/^\d+([.,]\d+)?$/.test(content)) return 'number';
    
    return 'text';
  }

  /**
   * Detect alignment of cell content
   */
  private detectAlignment(content: string): TableCell['metadata']['alignment'] {
    if (!content) return 'left';
    
    // Numbers and currency are typically right-aligned
    if (this.detectDataType(content) === 'number' || 
        this.detectDataType(content) === 'currency' ||
        this.detectDataType(content) === 'percentage') {
      return 'right';
    }
    
    // Short text might be center-aligned
    if (content.length < 10) return 'center';
    
    return 'left';
  }

  /**
   * Convert table structure to markdown format
   */
  static toMarkdown(table: TableStructure): string {
    if (!table.headers.length || !table.rows.length) return '';

    let markdown = '| ' + table.headers.join(' | ') + ' |\n';
    markdown += '| ' + table.headers.map(() => '---').join(' | ') + ' |\n';
    
    table.rows.forEach(row => {
      const cells = row.cells.map(cell => cell.content);
      markdown += '| ' + cells.join(' | ') + ' |\n';
    });

    return markdown;
  }

  /**
   * Convert table structure to JSON format
   */
  static toJSON(table: TableStructure): any {
    return {
      headers: table.headers,
      rows: table.rows.map(row => 
        row.cells.reduce((obj, cell) => {
          obj[table.headers[cell.columnIndex] || `column_${cell.columnIndex}`] = cell.content;
          return obj;
        }, {} as any)
      ),
      metadata: table.metadata
    };
  }
}

export const tableExtractor = TableExtractor.getInstance(); 