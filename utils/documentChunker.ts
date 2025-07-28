export interface DocumentChunk {
  id: string;
  pageNumber: number;
  content: string;
  wordCount: number;
  metadata: {
    sectionType: 'header' | 'content' | 'table' | 'list' | 'product' | 'pricing';
    keywords: string[];
    position: { start: number; end: number };
  };
  embeddings?: number[]; // For future semantic search
}

export interface ChunkedDocument {
  documentId: string;
  filename: string;
  totalChunks: number;
  totalWords: number;
  chunks: DocumentChunk[];
  metadata: {
    store?: string;
    date?: string;
    currency?: string;
    totalItems?: number;
    totalValue?: string;
  };
  createdAt: Date;
}

export class DocumentChunker {
  private static instance: DocumentChunker;

  static getInstance(): DocumentChunker {
    if (!DocumentChunker.instance) {
      DocumentChunker.instance = new DocumentChunker();
    }
    return DocumentChunker.instance;
  }

  /**
   * Chunks a document into smaller, manageable pieces for progressive loading
   */
  chunkDocument(
    documentId: string,
    filename: string,
    fullText: string,
    structuredData?: any
  ): ChunkedDocument {
    console.log(`🔪 Chunking document: ${filename} (${fullText.length} characters)`);

    const chunks: DocumentChunk[] = [];
    const chunkSize = 500; // Target chunk size in words
    const overlap = 50; // Overlap between chunks for context

    // Split text into sentences first to maintain context
    const sentences = this.splitIntoSentences(fullText);
    let currentChunk = '';
    let currentWordCount = 0;
    let chunkIndex = 0;
    let startPosition = 0;

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i];
      const sentenceWordCount = sentence.split(/\s+/).filter(word => word.length > 0).length;

      // If adding this sentence would exceed chunk size, create a new chunk
      if (currentWordCount + sentenceWordCount > chunkSize && currentChunk.trim().length > 0) {
        // Create chunk
        const chunk: DocumentChunk = {
          id: `${documentId}_chunk_${chunkIndex}`,
          pageNumber: 1, // For now, assume single page
          content: currentChunk.trim(),
          wordCount: currentWordCount,
          metadata: {
            sectionType: this.detectSectionType(currentChunk),
            keywords: this.extractKeywords(currentChunk),
            position: { start: startPosition, end: startPosition + currentChunk.length }
          }
        };

        chunks.push(chunk);
        chunkIndex++;

        // Start new chunk with overlap
        const overlapWords = this.getLastWords(currentChunk, overlap);
        currentChunk = overlapWords + ' ' + sentence;
        currentWordCount = overlapWords.split(/\s+/).filter(word => word.length > 0).length + sentenceWordCount;
        startPosition = fullText.indexOf(sentence, startPosition);
      } else {
        // Add sentence to current chunk
        currentChunk += (currentChunk ? ' ' : '') + sentence;
        currentWordCount += sentenceWordCount;
      }
    }

    // Add the last chunk if there's content
    if (currentChunk.trim().length > 0) {
      const chunk: DocumentChunk = {
        id: `${documentId}_chunk_${chunkIndex}`,
        pageNumber: 1,
        content: currentChunk.trim(),
        wordCount: currentWordCount,
        metadata: {
          sectionType: this.detectSectionType(currentChunk),
          keywords: this.extractKeywords(currentChunk),
          position: { start: startPosition, end: fullText.length }
        }
      };
      chunks.push(chunk);
    }

    console.log(`🔪 Created ${chunks.length} chunks for document: ${filename}`);

    return {
      documentId,
      filename,
      totalChunks: chunks.length,
      totalWords: fullText.split(/\s+/).filter(word => word.length > 0).length,
      chunks,
      metadata: structuredData?.metadata || {},
      createdAt: new Date()
    };
  }

  /**
   * Splits text into sentences while preserving context
   */
  private splitIntoSentences(text: string): string[] {
    // Split by sentence endings, but be careful with abbreviations
    const sentences = text.split(/(?<=[.!?])\s+/);
    return sentences.filter(sentence => sentence.trim().length > 0);
  }

  /**
   * Detects the type of content section
   */
  private detectSectionType(content: string): DocumentChunk['metadata']['sectionType'] {
    const lowerContent = content.toLowerCase();
    
    if (lowerContent.includes('cart') || lowerContent.includes('product') || lowerContent.includes('€')) {
      return 'product';
    }
    if (lowerContent.includes('€') && (lowerContent.includes('price') || lowerContent.includes('total'))) {
      return 'pricing';
    }
    if (lowerContent.includes('table') || /\d+\s+\d+\s+\d+/.test(content)) {
      return 'table';
    }
    if (lowerContent.includes('•') || lowerContent.includes('-') || /^\d+\./.test(content)) {
      return 'list';
    }
    if (lowerContent.includes('header') || lowerContent.includes('title')) {
      return 'header';
    }
    
    return 'content';
  }

  /**
   * Extracts keywords from content for better search
   */
  private extractKeywords(content: string): string[] {
    const words = content.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3) // Filter out short words
      .filter(word => !this.isCommonWord(word)); // Filter out common words

    // Count word frequency
    const wordCount = new Map<string, number>();
    words.forEach(word => {
      wordCount.set(word, (wordCount.get(word) || 0) + 1);
    });

    // Return top 10 keywords
    return Array.from(wordCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word]) => word);
  }

  /**
   * Gets the last N words from a string for overlap
   */
  private getLastWords(text: string, wordCount: number): string {
    const words = text.split(/\s+/).filter(word => word.length > 0);
    return words.slice(-wordCount).join(' ');
  }

  /**
   * Checks if a word is a common word that should be filtered out
   */
  private isCommonWord(word: string): boolean {
    const commonWords = [
      'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
      'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
      'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might',
      'this', 'that', 'these', 'those', 'a', 'an', 'as', 'from', 'not', 'no',
      'all', 'any', 'can', 'each', 'every', 'if', 'it', 'its', 'more', 'most',
      'my', 'new', 'now', 'only', 'other', 'our', 'out', 'over', 'some', 'such',
      'than', 'their', 'them', 'then', 'there', 'they', 'this', 'time', 'two',
      'up', 'very', 'what', 'when', 'where', 'which', 'who', 'why', 'your'
    ];
    return commonWords.includes(word);
  }
}

export const documentChunker = DocumentChunker.getInstance(); 