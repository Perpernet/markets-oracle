// ⚡ Real-Time Document Processing with Streaming Capabilities
// Handles large documents with progressive loading and streaming responses

export interface StreamingChunk {
  id: string;
  type: 'text' | 'table' | 'chart' | 'diagram' | 'metadata' | 'progress' | 'complete';
  content: string;
  metadata?: any;
  progress?: number;
  timestamp: number;
}

export interface StreamingSession {
  sessionId: string;
  documentId: string;
  status: 'processing' | 'streaming' | 'completed' | 'error';
  chunks: StreamingChunk[];
  metadata: {
    totalChunks: number;
    processedChunks: number;
    startTime: number;
    lastUpdateTime: number;
    processingTime: number;
    documentSize: number;
    estimatedTimeRemaining: number;
  };
  subscribers: Set<(chunk: StreamingChunk) => void>;
}

export interface RealTimeProcessingOptions {
  chunkSize?: number;
  streamingEnabled?: boolean;
  progressUpdates?: boolean;
  metadataUpdates?: boolean;
  enableBackpressure?: boolean;
  maxConcurrentChunks?: number;
  timeoutMs?: number;
}

export interface ProcessingProgress {
  sessionId: string;
  status: 'initializing' | 'analyzing' | 'extracting' | 'processing' | 'streaming' | 'completed';
  progress: number;
  currentStep: string;
  estimatedTimeRemaining: number;
  processedBytes: number;
  totalBytes: number;
  chunksProcessed: number;
  totalChunks: number;
}

export class RealTimeProcessor {
  private static instance: RealTimeProcessor;
  private sessions: Map<string, StreamingSession> = new Map();
  private processingQueue: Map<string, NodeJS.Timeout> = new Map();
  private maxSessions = 50;
  private maxConcurrentChunks = 5;

  static getInstance(): RealTimeProcessor {
    if (!RealTimeProcessor.instance) {
      RealTimeProcessor.instance = new RealTimeProcessor();
    }
    return RealTimeProcessor.instance;
  }

  /**
   * Start real-time processing of a document
   */
  async startProcessing(
    documentId: string,
    content: string,
    options: RealTimeProcessingOptions = {}
  ): Promise<string> {
    const sessionId = `stream_${documentId}_${Date.now()}`;
    
    const {
      chunkSize = 1000,
      streamingEnabled = true,
      progressUpdates = true,
      metadataUpdates = true,
      enableBackpressure = true,
      maxConcurrentChunks = this.maxConcurrentChunks,
      timeoutMs = 300000 // 5 minutes
    } = options;

    console.log(`⚡ Starting real-time processing: ${sessionId}`);
    console.log(`📄 Document size: ${content.length} characters`);

    // Create streaming session
    const session: StreamingSession = {
      sessionId,
      documentId,
      status: 'processing',
      chunks: [],
      metadata: {
        totalChunks: Math.ceil(content.length / chunkSize),
        processedChunks: 0,
        startTime: Date.now(),
        lastUpdateTime: Date.now(),
        processingTime: 0,
        documentSize: content.length,
        estimatedTimeRemaining: 0
      },
      subscribers: new Set()
    };

    this.sessions.set(sessionId, session);

    // Clean up old sessions if needed
    this.cleanupOldSessions();

    // Start processing in background
    this.processDocumentAsync(sessionId, content, options);

    // Set timeout for session
    const timeout = setTimeout(() => {
      this.handleSessionTimeout(sessionId);
    }, timeoutMs);

    this.processingQueue.set(sessionId, timeout);

    return sessionId;
  }

  /**
   * Subscribe to streaming updates
   */
  subscribeToSession(
    sessionId: string,
    callback: (chunk: StreamingChunk) => void
  ): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) {
      console.log(`❌ Session not found: ${sessionId}`);
      return false;
    }

    session.subscribers.add(callback);
    console.log(`📡 Subscriber added to session: ${sessionId}`);
    
    // Send current chunks to new subscriber
    session.chunks.forEach(chunk => callback(chunk));
    
    return true;
  }

  /**
   * Unsubscribe from streaming updates
   */
  unsubscribeFromSession(
    sessionId: string,
    callback: (chunk: StreamingChunk) => void
  ): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;

    session.subscribers.delete(callback);
    console.log(`📡 Subscriber removed from session: ${sessionId}`);
    return true;
  }

  /**
   * Get session status
   */
  getSessionStatus(sessionId: string): StreamingSession | null {
    return this.sessions.get(sessionId) || null;
  }

  /**
   * Get processing progress
   */
  getProcessingProgress(sessionId: string): ProcessingProgress | null {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    const { metadata } = session;
    const progress = metadata.totalChunks > 0 
      ? (metadata.processedChunks / metadata.totalChunks) * 100 
      : 0;

    const currentTime = Date.now();
    const elapsed = currentTime - metadata.startTime;
    const estimatedTimeRemaining = progress > 0 
      ? (elapsed / progress) * (100 - progress) 
      : 0;

    return {
      sessionId,
      status: session.status,
      progress,
      currentStep: this.getCurrentStep(session),
      estimatedTimeRemaining,
      processedBytes: metadata.processedChunks * 1000, // Approximate
      totalBytes: metadata.documentSize,
      chunksProcessed: metadata.processedChunks,
      totalChunks: metadata.totalChunks
    };
  }

  /**
   * Process document asynchronously
   */
  private async processDocumentAsync(
    sessionId: string,
    content: string,
    options: RealTimeProcessingOptions
  ): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    try {
      console.log(`⚡ Processing document: ${sessionId}`);

      // Step 1: Send initialization chunk
      this.sendChunk(sessionId, {
        id: `chunk_${sessionId}_init`,
        type: 'metadata',
        content: 'Initializing document processing...',
        metadata: {
          step: 'initializing',
          documentSize: content.length,
          estimatedChunks: session.metadata.totalChunks
        },
        timestamp: Date.now()
      });

      // Step 2: Analyze document structure
      await this.analyzeDocumentStructure(sessionId, content);

      // Step 3: Process content in chunks
      await this.processContentChunks(sessionId, content, options);

      // Step 4: Send completion chunk
      this.sendChunk(sessionId, {
        id: `chunk_${sessionId}_complete`,
        type: 'complete',
        content: 'Document processing completed successfully',
        metadata: {
          totalChunks: session.metadata.processedChunks,
          processingTime: Date.now() - session.metadata.startTime
        },
        timestamp: Date.now()
      });

      // Update session status
      session.status = 'completed';
      session.metadata.processingTime = Date.now() - session.metadata.startTime;

      // Clean up timeout
      const timeout = this.processingQueue.get(sessionId);
      if (timeout) {
        clearTimeout(timeout);
        this.processingQueue.delete(sessionId);
      }

      console.log(`✅ Document processing completed: ${sessionId}`);

    } catch (error) {
      console.error(`❌ Document processing failed: ${sessionId}`, error);
      
      // Send error chunk
      this.sendChunk(sessionId, {
        id: `chunk_${sessionId}_error`,
        type: 'complete',
        content: `Processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        metadata: { error: true },
        timestamp: Date.now()
      });

      session.status = 'error';
    }
  }

  /**
   * Analyze document structure
   */
  private async analyzeDocumentStructure(sessionId: string, content: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    console.log(`🔍 Analyzing document structure: ${sessionId}`);

    // Send analysis progress
    this.sendChunk(sessionId, {
      id: `chunk_${sessionId}_analysis`,
      type: 'metadata',
      content: 'Analyzing document structure...',
      metadata: { step: 'analyzing' },
      timestamp: Date.now()
    });

    // Simulate analysis time
    await this.delay(500);

    // Detect document type and structure
    const analysis = this.performDocumentAnalysis(content);

    this.sendChunk(sessionId, {
      id: `chunk_${sessionId}_analysis_complete`,
      type: 'metadata',
      content: 'Document analysis completed',
      metadata: {
        step: 'analysis_complete',
        documentType: analysis.type,
        hasTables: analysis.hasTables,
        hasCharts: analysis.hasCharts,
        hasImages: analysis.hasImages,
        language: analysis.language,
        complexity: analysis.complexity
      },
      timestamp: Date.now()
    });
  }

  /**
   * Process content in chunks
   */
  private async processContentChunks(
    sessionId: string,
    content: string,
    options: RealTimeProcessingOptions
  ): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    const chunkSize = options.chunkSize || 1000;
    const chunks = this.splitIntoChunks(content, chunkSize);

    console.log(`📄 Processing ${chunks.length} chunks: ${sessionId}`);

    // Process chunks with concurrency control
    const concurrency = options.maxConcurrentChunks || this.maxConcurrentChunks;
    const chunkBatches = this.createBatches(chunks, concurrency);

    for (let batchIndex = 0; batchIndex < chunkBatches.length; batchIndex++) {
      const batch = chunkBatches[batchIndex];
      
      // Process batch concurrently
      const batchPromises = batch.map((chunk, chunkIndex) => 
        this.processChunk(sessionId, chunk, batchIndex * concurrency + chunkIndex)
      );

      await Promise.all(batchPromises);

      // Update progress
      session.metadata.processedChunks += batch.length;
      session.metadata.lastUpdateTime = Date.now();

      // Send progress update
      if (options.progressUpdates) {
        const progress = (session.metadata.processedChunks / session.metadata.totalChunks) * 100;
        this.sendChunk(sessionId, {
          id: `chunk_${sessionId}_progress_${batchIndex}`,
          type: 'progress',
          content: `Processing progress: ${progress.toFixed(1)}%`,
          progress,
          timestamp: Date.now()
        });
      }

      // Add delay for backpressure control
      if (options.enableBackpressure) {
        await this.delay(100);
      }
    }
  }

  /**
   * Process individual chunk
   */
  private async processChunk(
    sessionId: string,
    chunk: string,
    chunkIndex: number
  ): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    // Simulate processing time
    await this.delay(50 + Math.random() * 100);

    // Analyze chunk content
    const chunkAnalysis = this.analyzeChunkContent(chunk);
    
    // Determine chunk type
    let chunkType: StreamingChunk['type'] = 'text';
    if (chunkAnalysis.hasTable) chunkType = 'table';
    if (chunkAnalysis.hasChart) chunkType = 'chart';
    if (chunkAnalysis.hasDiagram) chunkType = 'diagram';

    // Send chunk
    this.sendChunk(sessionId, {
      id: `chunk_${sessionId}_${chunkIndex}`,
      type: chunkType,
      content: chunk,
      metadata: {
        chunkIndex,
        wordCount: chunk.split(/\s+/).length,
        characterCount: chunk.length,
        hasTable: chunkAnalysis.hasTable,
        hasChart: chunkAnalysis.hasChart,
        hasDiagram: chunkAnalysis.hasDiagram,
        keywords: chunkAnalysis.keywords
      },
      timestamp: Date.now()
    });
  }

  /**
   * Send chunk to all subscribers
   */
  private sendChunk(sessionId: string, chunk: StreamingChunk): void {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    // Add chunk to session
    session.chunks.push(chunk);

    // Send to all subscribers
    session.subscribers.forEach(callback => {
      try {
        callback(chunk);
      } catch (error) {
        console.error(`❌ Error sending chunk to subscriber:`, error);
      }
    });

    console.log(`📡 Sent chunk ${chunk.id} to ${session.subscribers.size} subscribers`);
  }

  /**
   * Split content into chunks
   */
  private splitIntoChunks(content: string, chunkSize: number): string[] {
    const chunks: string[] = [];
    
    for (let i = 0; i < content.length; i += chunkSize) {
      chunks.push(content.substring(i, i + chunkSize));
    }
    
    return chunks;
  }

  /**
   * Create batches for concurrent processing
   */
  private createBatches<T>(items: T[], batchSize: number): T[][] {
    const batches: T[][] = [];
    
    for (let i = 0; i < items.length; i += batchSize) {
      batches.push(items.slice(i, i + batchSize));
    }
    
    return batches;
  }

  /**
   * Perform document analysis
   */
  private performDocumentAnalysis(content: string): {
    type: string;
    hasTables: boolean;
    hasCharts: boolean;
    hasImages: boolean;
    language: string;
    complexity: string;
  } {
    const lowerContent = content.toLowerCase();
    
    return {
      type: this.detectDocumentType(lowerContent),
      hasTables: lowerContent.includes('table') || /\|\s*\|/.test(content),
      hasCharts: lowerContent.includes('chart') || lowerContent.includes('graph'),
      hasImages: lowerContent.includes('image') || lowerContent.includes('figure'),
      language: this.detectLanguage(content),
      complexity: this.assessComplexity(content)
    };
  }

  /**
   * Analyze chunk content
   */
  private analyzeChunkContent(chunk: string): {
    hasTable: boolean;
    hasChart: boolean;
    hasDiagram: boolean;
    keywords: string[];
  } {
    const lowerChunk = chunk.toLowerCase();
    
    return {
      hasTable: /\|\s*\|/.test(chunk) || lowerChunk.includes('table'),
      hasChart: lowerChunk.includes('chart') || lowerChunk.includes('graph'),
      hasDiagram: lowerChunk.includes('diagram') || lowerChunk.includes('flow'),
      keywords: this.extractKeywords(chunk)
    };
  }

  /**
   * Detect document type
   */
  private detectDocumentType(content: string): string {
    if (content.includes('invoice') || content.includes('bill')) return 'invoice';
    if (content.includes('report') || content.includes('analysis')) return 'report';
    if (content.includes('contract') || content.includes('agreement')) return 'contract';
    if (content.includes('manual') || content.includes('guide')) return 'manual';
    if (content.includes('product') || content.includes('catalog')) return 'catalog';
    return 'document';
  }

  /**
   * Detect language
   */
  private detectLanguage(content: string): string {
    if (content.includes('€')) return 'de';
    if (content.includes('£')) return 'en';
    if (content.includes('¥')) return 'ja';
    return 'en';
  }

  /**
   * Assess complexity
   */
  private assessComplexity(content: string): string {
    const wordCount = content.split(/\s+/).length;
    if (wordCount < 100) return 'simple';
    if (wordCount < 1000) return 'medium';
    return 'complex';
  }

  /**
   * Extract keywords
   */
  private extractKeywords(text: string): string[] {
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3)
      .filter(word => !this.isCommonWord(word));

    const wordCount = new Map<string, number>();
    words.forEach(word => {
      wordCount.set(word, (wordCount.get(word) || 0) + 1);
    });

    return Array.from(wordCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word]) => word);
  }

  /**
   * Check if word is common
   */
  private isCommonWord(word: string): boolean {
    const commonWords = [
      'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
      'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
      'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might'
    ];
    return commonWords.includes(word);
  }

  /**
   * Get current processing step
   */
  private getCurrentStep(session: StreamingSession): string {
    const progress = session.metadata.processedChunks / session.metadata.totalChunks;
    
    if (progress === 0) return 'initializing';
    if (progress < 0.25) return 'analyzing';
    if (progress < 0.75) return 'extracting';
    if (progress < 1) return 'processing';
    return 'completed';
  }

  /**
   * Handle session timeout
   */
  private handleSessionTimeout(sessionId: string): void {
    console.log(`⏰ Session timeout: ${sessionId}`);
    
    const session = this.sessions.get(sessionId);
    if (session) {
      session.status = 'error';
      
      this.sendChunk(sessionId, {
        id: `chunk_${sessionId}_timeout`,
        type: 'complete',
        content: 'Processing timeout - session expired',
        metadata: { error: true, timeout: true },
        timestamp: Date.now()
      });
    }
    
    this.processingQueue.delete(sessionId);
  }

  /**
   * Clean up old sessions
   */
  private cleanupOldSessions(): void {
    if (this.sessions.size <= this.maxSessions) return;

    const sessions = Array.from(this.sessions.entries());
    const oldSessions = sessions
      .filter(([_, session]) => session.status === 'completed' || session.status === 'error')
      .sort((a, b) => a[1].metadata.lastUpdateTime - b[1].metadata.lastUpdateTime);

    const sessionsToRemove = oldSessions.slice(0, this.sessions.size - this.maxSessions + 1);
    
    sessionsToRemove.forEach(([sessionId]) => {
      console.log(`🗑️ Removing old session: ${sessionId}`);
      this.sessions.delete(sessionId);
    });
  }

  /**
   * Utility delay function
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get session statistics
   */
  getSessionStats(): {
    totalSessions: number;
    activeSessions: number;
    completedSessions: number;
    errorSessions: number;
    totalSubscribers: number;
  } {
    let activeSessions = 0;
    let completedSessions = 0;
    let errorSessions = 0;
    let totalSubscribers = 0;

    this.sessions.forEach(session => {
      switch (session.status) {
        case 'processing':
        case 'streaming':
          activeSessions++;
          break;
        case 'completed':
          completedSessions++;
          break;
        case 'error':
          errorSessions++;
          break;
      }
      totalSubscribers += session.subscribers.size;
    });

    return {
      totalSessions: this.sessions.size,
      activeSessions,
      completedSessions,
      errorSessions,
      totalSubscribers
    };
  }

  /**
   * Clear all sessions
   */
  clearAllSessions(): void {
    this.sessions.clear();
    this.processingQueue.forEach(timeout => clearTimeout(timeout));
    this.processingQueue.clear();
    console.log('🗑️ All real-time processing sessions cleared');
  }
}

export const realTimeProcessor = RealTimeProcessor.getInstance(); 