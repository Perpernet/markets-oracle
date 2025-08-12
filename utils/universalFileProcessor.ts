// Industry-Standard Universal File Processing Pipeline
import { v4 as uuidv4 } from 'uuid';
import { enhancedPDFProcessor, ProcessingOptions } from './enhancedPDFProcessor';
import { ocrProcessor } from './ocrProcessor';
import { multiLanguageProcessor } from './multiLanguageProcessor';
import { advancedImageAnalyzer } from './advancedImageAnalyzer';
import { realTimeProcessor } from './realTimeProcessor';
import { hybridParser } from './hybridParser';

// File processing interfaces
export interface ExtractedContent {
  text: string;
  structuredData?: any;
  metadata: FileMetadata;
  processingTime: number;
  success: boolean;
  error?: string;
}

export interface FileMetadata {
  name: string;
  type: string;
  size: number;
  pages?: number;
  wordCount?: number;
  language?: string;
  encoding?: string;
  lastModified?: Date;
  mimeType: string;
  extension: string;
  // New fields for content-based processing
  textContentLength?: number;
  estimatedTokens?: number;
  processingStrategy?: 'full' | 'summary' | 'chunked';
  // PDF parsing cost tracking
  pdfParsingCost?: number;
  pdfParsingTokens?: number;
  ocrUsed?: boolean;
}

export interface StructuredData {
  tables?: any[];
  products?: any[];
  pricing?: any[];
  headers?: string[];
  lists?: any[];
  codeBlocks?: any[];
  images?: any[];
  metadata?: {
    title?: string;
    author?: string;
    date?: string;
    summary?: string;
    keywords?: string[];
  };
}

export interface ProcessedFile {
  id: string;
  name: string;
  type: string;
  size: number;
  content: string;
  structuredData: StructuredData;
  metadata: FileMetadata;
  processingTime: number;
  success: boolean;
  error?: string;
  sessionId?: string;
  uploadedAt: Date;
}

export interface FileProcessor {
  canProcess(file: File): boolean;
  extractText(file: File): Promise<ExtractedContent>;
  extractStructuredData(content: string): StructuredData;
  getMetadata(file: File): FileMetadata;
  getSupportedTypes(): string[];
}

// File type detection
export function detectFileType(file: File): string {
  const extension = file.name.split('.').pop()?.toLowerCase();
  const mimeType = file.type;
  
  // Enhanced file type detection
  if (mimeType === 'application/pdf' || extension === 'pdf') return 'pdf';
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || extension === 'docx') return 'docx';
  if (mimeType === 'text/plain' || extension === 'txt') return 'txt';
  if (mimeType === 'text/csv' || extension === 'csv') return 'csv';
  if (mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || extension === 'xlsx') return 'xlsx';
  if (mimeType === 'application/json' || extension === 'json') return 'json';
  if (mimeType === 'text/markdown' || extension === 'md') return 'markdown';
  if (mimeType === 'text/xml' || extension === 'xml') return 'xml';
  if (mimeType.startsWith('image/')) return 'image';
  if (['js', 'ts', 'jsx', 'tsx', 'py', 'java', 'cpp', 'c', 'cs', 'php', 'rb', 'go', 'rs', 'swift', 'kt'].includes(extension || '')) return 'code';
  
  return 'unknown';
}

// File size limits (industry standard)
export const FILE_SIZE_LIMITS = {
  PDF: 512 * 1024 * 1024, // 512MB
  DOCX: 100 * 1024 * 1024, // 100MB
  TXT: 100 * 1024 * 1024, // 100MB
  CSV: 50 * 1024 * 1024, // 50MB
  XLSX: 100 * 1024 * 1024, // 100MB
  JSON: 50 * 1024 * 1024, // 50MB
  MARKDOWN: 50 * 1024 * 1024, // 50MB
  XML: 50 * 1024 * 1024, // 50MB
  IMAGE: 20 * 1024 * 1024, // 20MB
  CODE: 10 * 1024 * 1024, // 10MB
  TOTAL_PER_REQUEST: 512 * 1024 * 1024, // 512MB total
  MAX_FILES_PER_REQUEST: 10,
  PROCESSING_TIMEOUT: 30000, // 30 seconds
};

// File validation
export function validateFile(file: File): { valid: boolean; error?: string; warnings?: string[] } {
  const warnings: string[] = [];
  
  // Check file size
  const fileType = detectFileType(file);
  const maxSize = FILE_SIZE_LIMITS[fileType as keyof typeof FILE_SIZE_LIMITS] || FILE_SIZE_LIMITS.TXT;
  
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File too large. Maximum size: ${formatFileSize(maxSize)} for ${fileType.toUpperCase()} files`
    };
  }
  
  if (file.size > FILE_SIZE_LIMITS.TOTAL_PER_REQUEST) {
    return {
      valid: false,
      error: `File too large. Maximum total size: ${formatFileSize(FILE_SIZE_LIMITS.TOTAL_PER_REQUEST)}`
    };
  }
  
  // Performance warnings
  if (file.size > 10 * 1024 * 1024) { // 10MB
    warnings.push(`Large file detected (${formatFileSize(file.size)}). Processing may take longer.`);
  }
  
  // Check if file type is supported
  if (fileType === 'unknown') {
    return {
      valid: false,
      error: `Unsupported file type: ${file.type}. Supported types: PDF, DOCX, TXT, CSV, XLSX, JSON, Markdown, XML, Images, Code files`
    };
  }
  
  return { valid: true, warnings };
}

// Utility functions
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function estimateProcessingTime(fileSize: number, fileType: string): number {
  const baseTime = 2000; // 2 seconds base
  const sizeMultiplier = fileSize / (1024 * 1024); // MB
  const typeMultiplier = {
    pdf: 3,
    docx: 2,
    txt: 1,
    csv: 1.5,
    xlsx: 2.5,
    json: 1,
    markdown: 1,
    xml: 1.5,
    image: 2,
    code: 1
  }[fileType] || 1;
  
  return Math.min(baseTime * sizeMultiplier * typeMultiplier, 30000); // Max 30 seconds
}

// Main Universal File Processor
export class UniversalFileProcessor {
  private processors: Map<string, FileProcessor> = new Map();
  private processingCache: Map<string, ProcessedFile> = new Map();
  
  constructor() {
    this.initializeProcessors();
  }
  
  private initializeProcessors() {
    // Register processors
    try {
      const { PDFProcessor } = require('./processors/PDFProcessor');
      const { TextProcessor } = require('./processors/TextProcessor');
      const { ImageProcessor } = require('./processors/ImageProcessor');
      
      this.registerProcessor('pdf', new PDFProcessor());
      this.registerProcessor('txt', new TextProcessor());
      this.registerProcessor('csv', new TextProcessor());
      this.registerProcessor('json', new TextProcessor());
      this.registerProcessor('markdown', new TextProcessor());
      this.registerProcessor('xml', new TextProcessor());
      this.registerProcessor('image', new ImageProcessor());
      
      console.log('📁 Universal File Processor: All processors registered successfully');
    } catch (error) {
      console.error('❌ Universal File Processor: Error registering processors:', error);
    }
  }
  
  registerProcessor(fileType: string, processor: FileProcessor) {
    this.processors.set(fileType, processor);
    console.log(`📁 Registered processor for ${fileType} files`);
  }
  
  getProcessor(file: File): FileProcessor | null {
    const fileType = detectFileType(file);
    return this.processors.get(fileType) || null;
  }
  
  async processFile(file: File, sessionId?: string): Promise<ProcessedFile> {
    const startTime = Date.now();
    const fileId = uuidv4();
    
    console.log(`📁 Processing file: ${file.name} (${file.type}, ${formatFileSize(file.size)})`);
    
    // Check cache first
    const cacheKey = `${file.name}-${file.size}-${file.lastModified}`;
    if (this.processingCache.has(cacheKey)) {
      console.log(`📁 Using cached result for: ${file.name}`);
      return this.processingCache.get(cacheKey)!;
    }
    
    try {
      // Validate file
      const validation = validateFile(file);
      if (!validation.valid) {
        throw new Error(validation.error);
      }
      
      // Special handling for PDF files with enhanced processing
      if (detectFileType(file) === 'pdf') {
        console.log(`🚀 Using enhanced PDF processing for: ${file.name}`);
        
        // 📊 PDF PARSING COST TRACKING
          const pdfParsingCost = 0.0; // Billing handled by pdf-parser oracle; universal processor is free
          console.log(`💰 PDF Parsing Cost (universal pipeline): $${pdfParsingCost.toFixed(3)} (billing moved to pdf-parser oracle)`);
        
        try {
          const enhancedDocument = await enhancedPDFProcessor.processPDF(file, {
            useAdvancedParsing: true,
            extractTables: true,
            detectImages: true,
            createSessions: true,
            confidenceThreshold: 0.6
          });
          
          const processingTime = Date.now() - startTime;
          
          // Helper to normalize advanced table shapes into headers: string[], rows: string[][]
          const normalizeAdvancedTable = (table: any) => {
            const safeHeaders: string[] = Array.isArray(table?.headers)
              ? table.headers.map((h: any) => String(h ?? ''))
              : Array.isArray(table?.columns)
                ? table.columns.map((h: any) => String(h ?? ''))
                : [];

            const normalizedRows: string[][] = [];
            try {
              if (Array.isArray(table?.rows)) {
                for (const row of table.rows) {
                  if (row && Array.isArray(row?.cells)) {
                    normalizedRows.push(row.cells.map((cell: any) => String(cell?.content ?? cell ?? '')));
                  } else if (Array.isArray(row)) {
                    normalizedRows.push(row.map((c: any) => String(c ?? '')));
                  }
                }
              } else if (Array.isArray(table?.data)) {
                for (const row of table.data) {
                  if (Array.isArray(row)) normalizedRows.push(row.map((c: any) => String(c ?? '')));
                }
              } else if (Array.isArray(table?.df)) {
                for (const row of table.df) {
                  if (Array.isArray(row)) normalizedRows.push(row.map((c: any) => String(c ?? '')));
                }
              }
            } catch (e) {
              console.warn('⚠️ Table normalization error (advancedData):', e);
            }

            return {
              type: 'enhanced_table',
              headers: safeHeaders,
              rows: normalizedRows,
              metadata: table?.metadata || {}
            };
          };

          const processedFile: ProcessedFile = {
            id: fileId,
            name: file.name,
            type: 'pdf',
            size: file.size,
            content: enhancedDocument.extractedText,
            structuredData: {
              ...enhancedDocument.structuredData,
              // Add enhanced table data
              tables: [
                ...enhancedDocument.structuredData.tables,
                ...enhancedDocument.advancedData.extractedTables.map(normalizeAdvancedTable)
              ]
            },
            metadata: {
              name: file.name,
              type: file.type,
              size: file.size,
              pages: enhancedDocument.totalPages,
              wordCount: enhancedDocument.extractedText.split(' ').length,
              language: 'en',
              mimeType: file.type,
              extension: 'pdf',
              lastModified: new Date(file.lastModified),
              textContentLength: enhancedDocument.extractedText.length,
              estimatedTokens: Math.ceil(enhancedDocument.extractedText.length / 4),
              processingStrategy: enhancedDocument.extractedText.length < 8000 ? 'full' : 'chunked',
              // Add PDF parsing cost information
              pdfParsingCost: pdfParsingCost,
              pdfParsingTokens: Math.ceil(enhancedDocument.extractedText.length / 4)
            },
            processingTime,
            success: true,
            sessionId,
            uploadedAt: new Date()
          };
          
          // 🌍 FUTURE ENHANCEMENTS: Multi-language and OCR processing
          let enhancedContent = enhancedDocument.extractedText;
          let enhancedStructuredData = enhancedDocument.structuredData;
          
          // Step 1: Multi-language processing
          try {
            console.log(`🌍 Multi-language processing: ${file.name}`);
            const multiLangDocument = await multiLanguageProcessor.processDocument(
              enhancedDocument.extractedText,
              file.name,
              {
                detectLanguages: true,
                extractText: true,
                translate: false,
                confidenceThreshold: 0.6
              }
            );
            
            if (multiLangDocument.detectedLanguages.length > 1) {
              console.log(`🌍 Multi-language document detected: ${multiLangDocument.detectedLanguages.map(l => l.name).join(', ')}`);
              enhancedContent += `\n\n[Multi-language Analysis]\n`;
              enhancedContent += `Primary Language: ${multiLangDocument.primaryLanguage.name} (${multiLangDocument.primaryLanguage.confidence.toFixed(2)})\n`;
              enhancedContent += `Detected Languages: ${multiLangDocument.detectedLanguages.map(l => `${l.name} (${l.confidence.toFixed(2)})`).join(', ')}\n`;
            }
          } catch (langError) {
            console.warn(`⚠️ Multi-language processing failed:`, langError);
          }
          
          // Step 2: OCR processing for images (if any detected)
          let ocrUsed = false;
          if (enhancedDocument.advancedData.detectedImages.length > 0) {
            try {
              console.log(`📸 OCR processing for ${enhancedDocument.advancedData.detectedImages.length} images`);
              
              for (const image of enhancedDocument.advancedData.detectedImages) {
                const ocrResult = await ocrProcessor.extractTextFromImage(
                  Buffer.from(image.data, 'base64'),
                  image.id,
                  {
                    engine: 'qwen-vision',
                    visionModel: 'Qwen/Qwen2.5-VL-32B-Instruct',
                    languages: ['eng', 'deu', 'fra', 'spa'],
                    confidenceThreshold: 0.6
                  }
                );
                
                if (ocrResult.extractedText) {
                  enhancedContent += `\n\n[Image ${image.id} - OCR Text]\n${ocrResult.extractedText}\n`;
                  console.log(`📸 OCR extracted ${ocrResult.metadata.wordCount} words from image ${image.id}`);
                  ocrUsed = true;
                }
              }
            } catch (ocrError) {
              console.warn(`⚠️ OCR processing failed:`, ocrError);
            }
          }
          
          // Step 3: Advanced image analysis for charts and diagrams
          if (enhancedDocument.advancedData.detectedImages.length > 0) {
            try {
              console.log(`🎨 Advanced image analysis for ${enhancedDocument.advancedData.detectedImages.length} images`);
              
              for (const image of enhancedDocument.advancedData.detectedImages) {
                const imageAnalysis = await advancedImageAnalyzer.analyzeImage(
                  Buffer.from(image.data, 'base64'),
                  image.id,
                  {
                    detectCharts: true,
                    detectDiagrams: true,
                    detectTables: true,
                    detectForms: true,
                    confidenceThreshold: 0.6
                  }
                );
                
                if (imageAnalysis.analysis.charts.length > 0 || imageAnalysis.analysis.diagrams.length > 0) {
                  enhancedContent += `\n\n[Image ${image.id} - Visual Analysis]\n`;
                  enhancedContent += `Charts: ${imageAnalysis.analysis.charts.length}\n`;
                  enhancedContent += `Diagrams: ${imageAnalysis.analysis.diagrams.length}\n`;
                  enhancedContent += `Tables: ${imageAnalysis.analysis.tables.length}\n`;
                  enhancedContent += `Forms: ${imageAnalysis.analysis.forms.length}\n`;
                  
                  // Add chart data if available
                  imageAnalysis.analysis.charts.forEach(chart => {
                    enhancedContent += `\nChart: ${chart.title || 'Untitled'}\n`;
                    enhancedContent += `Type: ${chart.type}\n`;
                    enhancedContent += `Data Points: ${chart.labels.length}\n`;
                  });
                }
              }
            } catch (analysisError) {
              console.warn(`⚠️ Advanced image analysis failed:`, analysisError);
            }
          }
          
          // Step 4: Hybrid parsing for optimal results
          try {
            console.log(`🧠 Hybrid parsing for optimal results: ${file.name}`);
            
            const hybridResult = await hybridParser.parseContent(
              enhancedDocument.extractedText,
              enhancedDocument.advancedData.documentType,
              {
                forceStrategy: undefined, // Let hybrid parser choose optimal strategy
                enableCaching: true,
                confidenceThreshold: 0.7,
                maxProcessingTime: 30000
              }
            );
            
            enhancedContent += `\n\n[Hybrid Parser Analysis]\n`;
            enhancedContent += `Strategy: ${hybridResult.strategy.type} (${(hybridResult.strategy.confidence * 100).toFixed(1)}% confidence)\n`;
            enhancedContent += `Reasoning: ${hybridResult.strategy.reasoning}\n`;
            enhancedContent += `Processing Time: ${hybridResult.processingTime}ms\n`;
            
            // Add hybrid parsing results
            if (hybridResult.finalResult.tables && hybridResult.finalResult.tables.length > 0) {
              enhancedContent += `\nHybrid Tables Found: ${hybridResult.finalResult.tables.length}\n`;
            }
            
            if (hybridResult.finalResult.lists && hybridResult.finalResult.lists.length > 0) {
              enhancedContent += `Hybrid Lists Found: ${hybridResult.finalResult.lists.length}\n`;
            }
            
            if (hybridResult.finalResult.entities && hybridResult.finalResult.entities.length > 0) {
              enhancedContent += `AI Entities Found: ${hybridResult.finalResult.entities.length}\n`;
            }
            
            // Update structured data with hybrid results
            enhancedStructuredData = {
              ...enhancedStructuredData,
              ...hybridResult.finalResult,
              hybridAnalysis: {
                strategy: hybridResult.strategy.type,
                confidence: hybridResult.confidence,
                classicalResult: hybridResult.classicalResult,
                aiResult: hybridResult.aiResult
              }
            };
            
            console.log(`🧠 Hybrid parsing completed: ${hybridResult.strategy.type} strategy`);
            console.log(`📊 Hybrid confidence: ${(hybridResult.confidence * 100).toFixed(1)}%`);
            
          } catch (hybridError) {
            console.warn(`⚠️ Hybrid parsing failed:`, hybridError);
          }
          
          // Step 5: Real-time processing for large documents
          if (enhancedDocument.extractedText.length > 50000) { // 50KB threshold
            try {
              console.log(`⚡ Real-time processing for large document: ${file.name}`);
              
              const streamSessionId = await realTimeProcessor.startProcessing(
                fileId,
                enhancedDocument.extractedText,
                {
                  chunkSize: 2000,
                  streamingEnabled: true,
                  progressUpdates: true,
                  metadataUpdates: true
                }
              );
              
              enhancedContent += `\n\n[Real-time Processing]\n`;
              enhancedContent += `Stream Session ID: ${streamSessionId}\n`;
              enhancedContent += `Large document detected - streaming available for progressive loading\n`;
            } catch (streamError) {
              console.warn(`⚠️ Real-time processing failed:`, streamError);
            }
          }
          
          // Update processed file with enhanced content
          processedFile.content = enhancedContent;
          processedFile.structuredData = enhancedStructuredData;
          processedFile.metadata.ocrUsed = ocrUsed;
          
          // Cache the result
          this.processingCache.set(cacheKey, processedFile);
          
          console.log(`✅ Enhanced PDF processed successfully: ${file.name} (${processingTime}ms)`);
          console.log(`📊 Enhanced Analysis:`);
          console.log(`   📝 Characters: ${enhancedDocument.extractedText.length.toLocaleString()}`);
          console.log(`   📊 Document Type: ${enhancedDocument.advancedData.documentType}`);
          console.log(`   📊 Tables Found: ${enhancedDocument.advancedData.extractedTables.length}`);
          console.log(`   📊 Images Detected: ${enhancedDocument.advancedData.detectedImages.length}`);
          console.log(`   📊 Confidence: ${(enhancedDocument.advancedData.confidence * 100).toFixed(1)}%`);
          console.log(`🌍 Future Enhancements: Multi-language, OCR, Advanced Image Analysis, Real-time Processing`);
          
          return processedFile;
          
        } catch (enhancedError) {
          console.warn(`⚠️ Enhanced PDF processing failed, falling back to standard processing:`, enhancedError);
        }
      }
      
      // Standard processing for non-PDF files or fallback
      const processor = this.getProcessor(file);
      if (!processor) {
        throw new Error(`No processor available for file type: ${detectFileType(file)}`);
      }
      
      // Extract content
      const extractedContent = await processor.extractText(file);
      
      if (!extractedContent.success) {
        throw new Error(extractedContent.error || 'Failed to extract content');
      }
      
      // Extract structured data
      const structuredData = processor.extractStructuredData(extractedContent.text);
      
      // Get metadata and enhance with content-based information
      const metadata = {
        ...processor.getMetadata(file),
        ...extractedContent.metadata // Include content-based metadata from processor
      };
      
      const processingTime = Date.now() - startTime;
      
      const processedFile: ProcessedFile = {
        id: fileId,
        name: file.name,
        type: detectFileType(file),
        size: file.size,
        content: extractedContent.text,
        structuredData,
        metadata: {
          ...metadata
        },
        processingTime,
        success: true,
        sessionId,
        uploadedAt: new Date()
      };
      
      // Cache the result
      this.processingCache.set(cacheKey, processedFile);
      
      console.log(`✅ File processed successfully: ${file.name} (${processingTime}ms)`);
      console.log(`📊 Content Analysis:`);
      console.log(`   📝 Characters: ${extractedContent.text.length.toLocaleString()}`);
      console.log(`   📝 Words: ${extractedContent.text.split(' ').length.toLocaleString()}`);
      console.log(`   🎯 Estimated tokens: ${metadata.estimatedTokens?.toLocaleString() || 'N/A'}`);
      console.log(`   🎯 Processing strategy: ${metadata.processingStrategy || 'N/A'}`);
      console.log(`   📁 File size: ${formatFileSize(file.size)}`);
      
      return processedFile;
      
    } catch (error) {
      const processingTime = Date.now() - startTime;
      console.error(`❌ Error processing file ${file.name}:`, error);
      
      return {
        id: fileId,
        name: file.name,
        type: detectFileType(file),
        size: file.size,
        content: '',
        structuredData: {},
        metadata: {
          name: file.name,
          type: file.type,
          size: file.size,
          mimeType: file.type,
          extension: file.name.split('.').pop() || ''
        },
        processingTime,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        sessionId,
        uploadedAt: new Date()
      };
    }
  }
  
  async processFiles(files: File[], sessionId?: string): Promise<ProcessedFile[]> {
    console.log(`📁 Processing ${files.length} files...`);
    
    const results: ProcessedFile[] = [];
    const totalSize = files.reduce((sum, file) => sum + file.size, 0);
    
    if (totalSize > FILE_SIZE_LIMITS.TOTAL_PER_REQUEST) {
      throw new Error(`Total file size (${formatFileSize(totalSize)}) exceeds limit (${formatFileSize(FILE_SIZE_LIMITS.TOTAL_PER_REQUEST)})`);
    }
    
    for (const file of files) {
      try {
        const result = await this.processFile(file, sessionId);
        results.push(result);
      } catch (error) {
        console.error(`❌ Failed to process ${file.name}:`, error);
        // Continue with other files
      }
    }
    
    console.log(`✅ Processed ${results.filter(r => r.success).length}/${files.length} files successfully`);
    return results;
  }
  
  clearCache() {
    this.processingCache.clear();
    console.log('📁 File processing cache cleared');
  }
  
  getSupportedTypes(): string[] {
    return Array.from(this.processors.keys());
  }
  
  getProcessorInfo(): { [key: string]: string[] } {
    const info: { [key: string]: string[] } = {};
    for (const [type, processor] of this.processors) {
      info[type] = processor.getSupportedTypes();
    }
    return info;
  }
}

// Export singleton instance
export const universalFileProcessor = new UniversalFileProcessor(); 