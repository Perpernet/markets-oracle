// 🗄️ Knowledge Base TypeScript Interfaces
// Platform AI Agents - Document Storage System

/**
 * Document status during processing
 */
export type DocumentStatus = 
  | 'uploading'    // File is being uploaded
  | 'processing'   // Document is being processed
  | 'indexed'      // Document has been processed and indexed
  | 'error'        // Processing failed
  | 'deleted';     // Document has been deleted

/**
 * Supported file types for knowledge base (MVP)
 */
export type KnowledgeBaseFileType = 
  | 'application/pdf'    // PDF documents
  | 'text/plain'         // Text files
  | 'text/markdown';     // Markdown files

/**
 * Document chunk for vector storage
 */
export interface DocumentChunk {
  id: string;
  documentId: string;
  content: string;
  chunkIndex: number;
  embedding?: number[];  // Vector embedding (1536 dimensions for OpenAI)
  metadata?: {
    pageNumber?: number;
    section?: string;
    startPosition?: number;
    endPosition?: number;
  };
  createdAt: Date;
}

/**
 * Document metadata and content
 */
export interface KnowledgeBaseDocument {
  id: string;
  userId: string;           // User who owns this document
  filename: string;
  fileType: KnowledgeBaseFileType;
  fileSize: number;
  status: DocumentStatus;
  content: string;          // Full document content
  chunks: DocumentChunk[];  // Document chunks for search
  metadata: {
    title?: string;
    author?: string;
    pages?: number;
    language?: string;
    uploadDate: Date;
    processingDate?: Date;
    errorMessage?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Search result from knowledge base
 */
export interface SearchResult {
  document: KnowledgeBaseDocument;
  chunk: DocumentChunk;
  relevance: number;        // 0-1 relevance score
  snippet: string;          // Highlighted text snippet
  matchType: 'semantic' | 'keyword' | 'hybrid';
}

/**
 * Search query parameters
 */
export interface SearchQuery {
  query: string;
  userId: string;
  limit?: number;           // Max results to return
  threshold?: number;       // Minimum relevance score (0-1)
  filters?: {
    fileType?: KnowledgeBaseFileType[];
    dateRange?: {
      start: Date;
      end: Date;
    };
  };
}

/**
 * RAG context for AI responses
 */
export interface RAGContext {
  context: string;          // Combined relevant content
  sources: SearchResult[];  // Source documents and chunks
  confidence: number;       // Overall confidence score (0-1)
  metadata: {
    totalDocuments: number;
    totalChunks: number;
    processingTime: number;
  };
}

/**
 * Document upload request
 */
export interface DocumentUploadRequest {
  file: File;
  userId: string;
  metadata?: {
    title?: string;
    description?: string;
  };
}

/**
 * Document upload response
 */
export interface DocumentUploadResponse {
  success: boolean;
  documentId?: string;
  status: DocumentStatus;
  message: string;
  error?: string;
  processingTime?: number;
}

/**
 * Document list response
 */
export interface DocumentListResponse {
  documents: KnowledgeBaseDocument[];
  total: number;
  page: number;
  limit: number;
}

/**
 * Knowledge base statistics
 */
export interface KnowledgeBaseStats {
  totalDocuments: number;
  totalChunks: number;
  totalSize: number;        // Total file size in bytes
  averageProcessingTime: number;
  documentsByType: Record<KnowledgeBaseFileType, number>;
  recentUploads: KnowledgeBaseDocument[];
}

/**
 * Error response for knowledge base operations
 */
export interface KnowledgeBaseError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
}

/**
 * Validation result for document uploads
 */
export interface DocumentValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  fileType: KnowledgeBaseFileType | null;
  estimatedProcessingTime: number;
}

/**
 * Processing progress for document uploads
 */
export interface ProcessingProgress {
  documentId: string;
  status: DocumentStatus;
  progress: number;         // 0-100 percentage
  currentStep: string;
  estimatedTimeRemaining?: number;
  error?: string;
}

/**
 * Knowledge base configuration
 */
export interface KnowledgeBaseConfig {
  maxFileSize: number;      // Maximum file size in bytes
  supportedTypes: KnowledgeBaseFileType[];
  maxChunkSize: number;     // Maximum chunk size in characters
  chunkOverlap: number;     // Overlap between chunks
  embeddingModel: string;   // Embedding model to use
  maxDocumentsPerUser: number;
  maxChunksPerDocument: number;
}

/**
 * User knowledge base session
 */
export interface KnowledgeBaseSession {
  userId: string;
  sessionId: string;
  documents: KnowledgeBaseDocument[];
  searchHistory: SearchQuery[];
  createdAt: Date;
  lastAccessed: Date;
} 