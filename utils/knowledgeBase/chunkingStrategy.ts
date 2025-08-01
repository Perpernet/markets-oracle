// 🔧 Knowledge Base Chunking Strategy
// Platform AI Agents - Document Chunking and Processing

import { DocumentChunk, KnowledgeBaseConfig } from '../../types/knowledgeBase';

/**
 * Knowledge Base Chunking Configuration
 * Platform AI Agents - MVP Settings
 */
const CHUNKING_CONFIG: KnowledgeBaseConfig = {
  maxFileSize: 50 * 1024 * 1024, // 50MB
  supportedTypes: [
    'application/pdf',
    'text/plain',
    'text/markdown'
  ],
  maxChunkSize: 1000, // 1000 characters per chunk
  chunkOverlap: 200,  // 200 character overlap
  embeddingModel: 'text-embedding-ada-002',
  maxDocumentsPerUser: 100,
  maxChunksPerDocument: 1000
};

/**
 * Create document chunks for vector storage
 * Platform AI Agents - Chunking strategy
 */
export async function createDocumentChunks(
  content: string, 
  documentId: string
): Promise<DocumentChunk[]> {
  try {
    console.log(`🔧 Creating chunks for document: ${documentId}`);
    console.log(`📄 Content length: ${content.length} characters`);

    // Clean and normalize content
    const cleanedContent = cleanContent(content);
    
    // Split content into chunks
    const chunks = splitContentIntoChunks(cleanedContent, documentId);
    
    // Validate chunks
    validateChunks(chunks);
    
    console.log(`✅ Created ${chunks.length} chunks for document: ${documentId}`);
    
    return chunks;
  } catch (error) {
    console.error(`❌ Chunking error for document ${documentId}:`, error);
    throw new Error(`Chunking failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Clean and normalize document content
 * Platform AI Agents - Content preprocessing
 */
function cleanContent(content: string): string {
  if (!content || typeof content !== 'string') {
    throw new Error('Invalid content provided');
  }

  return content
    // Remove excessive whitespace
    .replace(/\s+/g, ' ')
    // Remove null characters
    .replace(/\0/g, '')
    // Normalize line endings
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // Trim whitespace
    .trim();
}

/**
 * Split content into chunks with overlap
 * Platform AI Agents - Intelligent chunking
 */
function splitContentIntoChunks(content: string, documentId: string): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  const maxChunkSize = CHUNKING_CONFIG.maxChunkSize;
  const overlap = CHUNKING_CONFIG.chunkOverlap;
  
  let startIndex = 0;
  let chunkIndex = 0;

  while (startIndex < content.length) {
    // Calculate end index for this chunk
    let endIndex = startIndex + maxChunkSize;
    
    // If this isn't the last chunk, try to break at a sentence boundary
    if (endIndex < content.length) {
      endIndex = findSentenceBoundary(content, startIndex, endIndex);
    }
    
    // Extract chunk content
    const chunkContent = content.substring(startIndex, endIndex).trim();
    
    if (chunkContent.length > 0) {
      // Create chunk object
      const chunk: DocumentChunk = {
        id: generateChunkId(documentId, chunkIndex),
        documentId,
        content: chunkContent,
        chunkIndex,
        metadata: {
          startPosition: startIndex,
          endPosition: endIndex,
          section: detectSection(chunkContent)
        },
        createdAt: new Date()
      };
      
      chunks.push(chunk);
      chunkIndex++;
    }
    
    // Move to next chunk with overlap
    startIndex = endIndex - overlap;
    
    // Ensure we don't go backwards
    if (startIndex <= chunks.length > 0 ? chunks[chunks.length - 1].metadata?.startPosition || 0 : 0) {
      startIndex = endIndex;
    }
  }

  return chunks;
}

/**
 * Find optimal sentence boundary for chunk splitting
 * Platform AI Agents - Smart boundary detection
 */
function findSentenceBoundary(content: string, startIndex: number, maxEndIndex: number): number {
  const searchRange = content.substring(startIndex, maxEndIndex);
  
  // Look for sentence endings (., !, ?) followed by whitespace
  const sentenceEndings = searchRange.match(/[.!?]\s/g);
  
  if (sentenceEndings && sentenceEndings.length > 0) {
    // Find the last sentence ending within our range
    const lastEnding = sentenceEndings[sentenceEndings.length - 1];
    const endingIndex = searchRange.lastIndexOf(lastEnding);
    
    if (endingIndex > 0) {
      return startIndex + endingIndex + 1; // +1 to include the punctuation
    }
  }
  
  // If no sentence boundary found, look for paragraph breaks
  const paragraphBreak = searchRange.lastIndexOf('\n\n');
  if (paragraphBreak > 0) {
    return startIndex + paragraphBreak + 2;
  }
  
  // If no paragraph break, look for single line breaks
  const lineBreak = searchRange.lastIndexOf('\n');
  if (lineBreak > 0) {
    return startIndex + lineBreak + 1;
  }
  
  // If no natural break found, use the max end index
  return maxEndIndex;
}

/**
 * Detect section type from chunk content
 * Platform AI Agents - Content analysis
 */
function detectSection(content: string): string {
  const lowerContent = content.toLowerCase();
  
  // Look for common section indicators
  if (lowerContent.includes('introduction') || lowerContent.includes('intro')) {
    return 'introduction';
  }
  
  if (lowerContent.includes('conclusion') || lowerContent.includes('summary')) {
    return 'conclusion';
  }
  
  if (lowerContent.includes('abstract')) {
    return 'abstract';
  }
  
  if (lowerContent.includes('references') || lowerContent.includes('bibliography')) {
    return 'references';
  }
  
  if (lowerContent.includes('table of contents')) {
    return 'toc';
  }
  
  // Check for numbered sections
  const sectionMatch = content.match(/^(\d+\.?\s*)/);
  if (sectionMatch) {
    return `section_${sectionMatch[1].replace(/[^\d]/g, '')}`;
  }
  
  return 'content';
}

/**
 * Generate unique chunk ID
 * Platform AI Agents - ID generation
 */
function generateChunkId(documentId: string, chunkIndex: number): string {
  return `chunk_${documentId}_${chunkIndex}_${Date.now()}`;
}

/**
 * Validate chunks meet requirements
 * Platform AI Agents - Quality assurance
 */
function validateChunks(chunks: DocumentChunk[]): void {
  if (chunks.length === 0) {
    throw new Error('No chunks created from content');
  }
  
  if (chunks.length > CHUNKING_CONFIG.maxChunksPerDocument) {
    throw new Error(`Too many chunks: ${chunks.length} exceeds limit of ${CHUNKING_CONFIG.maxChunksPerDocument}`);
  }
  
  // Validate each chunk
  chunks.forEach((chunk, index) => {
    if (!chunk.content || chunk.content.length === 0) {
      throw new Error(`Empty chunk at index ${index}`);
    }
    
    if (chunk.content.length > CHUNKING_CONFIG.maxChunkSize * 2) {
      throw new Error(`Chunk ${index} too large: ${chunk.content.length} characters`);
    }
    
    if (!chunk.id || !chunk.documentId) {
      throw new Error(`Invalid chunk metadata at index ${index}`);
    }
  });
  
  console.log(`✅ Validated ${chunks.length} chunks`);
}

/**
 * Get chunking statistics
 * Platform AI Agents - Analytics
 */
export function getChunkingStats(chunks: DocumentChunk[]): {
  totalChunks: number;
  averageChunkSize: number;
  totalContentLength: number;
  chunkSizeDistribution: Record<string, number>;
} {
  const totalChunks = chunks.length;
  const totalContentLength = chunks.reduce((sum, chunk) => sum + chunk.content.length, 0);
  const averageChunkSize = totalChunks > 0 ? Math.round(totalContentLength / totalChunks) : 0;
  
  // Calculate size distribution
  const sizeDistribution: Record<string, number> = {
    small: 0,    // < 500 chars
    medium: 0,   // 500-1000 chars
    large: 0     // > 1000 chars
  };
  
  chunks.forEach(chunk => {
    const size = chunk.content.length;
    if (size < 500) {
      sizeDistribution.small++;
    } else if (size <= 1000) {
      sizeDistribution.medium++;
    } else {
      sizeDistribution.large++;
    }
  });
  
  return {
    totalChunks,
    averageChunkSize,
    totalContentLength,
    chunkSizeDistribution: sizeDistribution
  };
}

/**
 * Optimize chunk size based on content type
 * Platform AI Agents - Adaptive chunking
 */
export function optimizeChunkSize(content: string, fileType: string): number {
  // Adjust chunk size based on content characteristics
  const contentLength = content.length;
  const hasStructuredContent = content.includes('\n\n') || content.includes('  ');
  
  if (fileType === 'application/pdf') {
    // PDFs often have structured content, use larger chunks
    return hasStructuredContent ? 1200 : 800;
  }
  
  if (fileType === 'text/markdown') {
    // Markdown has clear structure, use larger chunks
    return 1200;
  }
  
  if (fileType === 'text/plain') {
    // Plain text varies, adjust based on content
    return hasStructuredContent ? 1000 : 800;
  }
  
  // Default chunk size
  return CHUNKING_CONFIG.maxChunkSize;
} 