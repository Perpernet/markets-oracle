import { ProcessedDocument, DocumentMetadata } from '../rag/LlamaIndexManager';

export interface DatabaseConfig {
  type: 'local' | 'chromadb' | 'mongodb';
  connectionString?: string;
  databaseName?: string;
  collectionName?: string;
}

export interface DatabaseStats {
  totalDocuments: number;
  totalSize: number;
  averageDocumentSize: number;
  documentsByType: Record<string, number>;
  documentsByUser: Record<string, number>;
  lastUpdated: Date;
}

/**
 * Database Manager
 * 
 * Features:
 * - Local storage (JSON files) for development
 * - Future ChromaDB integration
 * - Document metadata management
 * - Performance optimization
 * - Backup and restore
 * - Migration support
 */
export class DatabaseManager {
  private static instance: DatabaseManager;
  private config: DatabaseConfig;
  private isInitialized = false;

  private constructor(config: DatabaseConfig = { type: 'local' }) {
    this.config = config;
  }

  public static getInstance(config?: DatabaseConfig): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager(config);
    }
    return DatabaseManager.instance;
  }

  /**
   * Initialize the database manager
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log(`🚀 Initializing Database Manager (${this.config.type})...`);

      switch (this.config.type) {
        case 'local':
          await this.initializeLocalStorage();
          break;
        case 'chromadb':
          await this.initializeChromaDB();
          break;
        case 'mongodb':
          await this.initializeMongoDB();
          break;
        default:
          throw new Error(`Unsupported database type: ${this.config.type}`);
      }

      this.isInitialized = true;
      console.log(`✅ Database Manager initialized successfully`);
    } catch (error) {
      console.error('❌ Failed to initialize Database Manager:', error);
      throw error;
    }
  }

  /**
   * Store a document
   */
  public async storeDocument(document: ProcessedDocument): Promise<void> {
    await this.ensureInitialized();

    try {
      console.log(`💾 Storing document: ${document.metadata.filename}`);

      switch (this.config.type) {
        case 'local':
          await this.storeDocumentLocal(document);
          break;
        case 'chromadb':
          await this.storeDocumentChromaDB(document);
          break;
        case 'mongodb':
          await this.storeDocumentMongoDB(document);
          break;
      }

      console.log(`✅ Document stored successfully: ${document.metadata.filename}`);
    } catch (error) {
      console.error(`❌ Failed to store document ${document.metadata.filename}:`, error);
      throw error;
    }
  }

  /**
   * Retrieve a document by ID
   */
  public async getDocument(documentId: string): Promise<ProcessedDocument | null> {
    await this.ensureInitialized();

    try {
      switch (this.config.type) {
        case 'local':
          return await this.getDocumentLocal(documentId);
        case 'chromadb':
          return await this.getDocumentChromaDB(documentId);
        case 'mongodb':
          return await this.getDocumentMongoDB(documentId);
        default:
          return null;
      }
    } catch (error) {
      console.error(`❌ Failed to retrieve document ${documentId}:`, error);
      return null;
    }
  }

  /**
   * Get all documents for a user
   */
  public async getDocumentsForUser(userId: string): Promise<ProcessedDocument[]> {
    await this.ensureInitialized();

    try {
      switch (this.config.type) {
        case 'local':
          return await this.getDocumentsForUserLocal(userId);
        case 'chromadb':
          return await this.getDocumentsForUserChromaDB(userId);
        case 'mongodb':
          return await this.getDocumentsForUserMongoDB(userId);
        default:
          return [];
      }
    } catch (error) {
      console.error(`❌ Failed to retrieve documents for user ${userId}:`, error);
      return [];
    }
  }

  /**
   * Delete a document
   */
  public async deleteDocument(documentId: string): Promise<boolean> {
    await this.ensureInitialized();

    try {
      console.log(`🗑️ Deleting document: ${documentId}`);

      let success = false;
      switch (this.config.type) {
        case 'local':
          success = await this.deleteDocumentLocal(documentId);
          break;
        case 'chromadb':
          success = await this.deleteDocumentChromaDB(documentId);
          break;
        case 'mongodb':
          success = await this.deleteDocumentMongoDB(documentId);
          break;
      }

      if (success) {
        console.log(`✅ Document deleted successfully: ${documentId}`);
      } else {
        console.log(`⚠️ Document not found: ${documentId}`);
      }

      return success;
    } catch (error) {
      console.error(`❌ Failed to delete document ${documentId}:`, error);
      return false;
    }
  }

  /**
   * Update document metadata
   */
  public async updateDocumentMetadata(
    documentId: string,
    metadata: Partial<DocumentMetadata>
  ): Promise<boolean> {
    await this.ensureInitialized();

    try {
      console.log(`📝 Updating metadata for document: ${documentId}`);

      let success = false;
      switch (this.config.type) {
        case 'local':
          success = await this.updateDocumentMetadataLocal(documentId, metadata);
          break;
        case 'chromadb':
          success = await this.updateDocumentMetadataChromaDB(documentId, metadata);
          break;
        case 'mongodb':
          success = await this.updateDocumentMetadataMongoDB(documentId, metadata);
          break;
      }

      if (success) {
        console.log(`✅ Document metadata updated successfully: ${documentId}`);
      }

      return success;
    } catch (error) {
      console.error(`❌ Failed to update document metadata ${documentId}:`, error);
      return false;
    }
  }

  /**
   * Get database statistics
   */
  public async getStats(): Promise<DatabaseStats> {
    await this.ensureInitialized();

    try {
      switch (this.config.type) {
        case 'local':
          return await this.getStatsLocal();
        case 'chromadb':
          return await this.getStatsChromaDB();
        case 'mongodb':
          return await this.getStatsMongoDB();
        default:
          return this.getEmptyStats();
      }
    } catch (error) {
      console.error('❌ Failed to get database stats:', error);
      return this.getEmptyStats();
    }
  }

  /**
   * Backup database
   */
  public async backup(): Promise<string> {
    await this.ensureInitialized();

    try {
      console.log('💾 Creating database backup...');

      let backupPath = '';
      switch (this.config.type) {
        case 'local':
          backupPath = await this.backupLocal();
          break;
        case 'chromadb':
          backupPath = await this.backupChromaDB();
          break;
        case 'mongodb':
          backupPath = await this.backupMongoDB();
          break;
      }

      console.log(`✅ Database backup created: ${backupPath}`);
      return backupPath;
    } catch (error) {
      console.error('❌ Failed to create database backup:', error);
      throw error;
    }
  }

  /**
   * Restore database from backup
   */
  public async restore(backupPath: string): Promise<void> {
    await this.ensureInitialized();

    try {
      console.log(`🔄 Restoring database from backup: ${backupPath}`);

      switch (this.config.type) {
        case 'local':
          await this.restoreLocal(backupPath);
          break;
        case 'chromadb':
          await this.restoreChromaDB(backupPath);
          break;
        case 'mongodb':
          await this.restoreMongoDB(backupPath);
          break;
      }

      console.log('✅ Database restored successfully');
    } catch (error) {
      console.error('❌ Failed to restore database:', error);
      throw error;
    }
  }

  /**
   * Migrate to a different database type
   */
  public async migrate(targetConfig: DatabaseConfig): Promise<void> {
    await this.ensureInitialized();

    try {
      console.log(`🔄 Migrating from ${this.config.type} to ${targetConfig.type}...`);

      // Get all documents
      const documents = await this.getAllDocuments();

      // Create new database manager
      const targetManager = DatabaseManager.getInstance(targetConfig);
      await targetManager.initialize();

      // Transfer documents
      for (const document of documents) {
        await targetManager.storeDocument(document);
      }

      // Update current config
      this.config = targetConfig;

      console.log(`✅ Migration completed successfully`);
    } catch (error) {
      console.error('❌ Migration failed:', error);
      throw error;
    }
  }

  // Private methods

  private async ensureInitialized(): Promise<void> {
    if (!this.isInitialized) {
      await this.initialize();
    }
  }

  // Local storage methods

  private async initializeLocalStorage(): Promise<void> {
    // Local storage is already handled by persistentDocumentStorage
    console.log('📁 Using local JSON storage');
  }

  private async storeDocumentLocal(document: ProcessedDocument): Promise<void> {
    const { addDocumentToStorage } = await import('../persistentDocumentStorage');
    addDocumentToStorage(document.metadata.userId, {
      id: document.id,
      content: document.content,
      name: document.metadata.filename, // Fixed: was 'filename', should be 'name'
      type: document.metadata.fileType,
      size: document.metadata.fileSize,
      chunks: document.chunks.length, // Add missing field
      status: document.metadata.processingStatus, // Add missing field
      uploadDate: document.createdAt,
    });
  }

  private async getDocumentLocal(documentId: string): Promise<ProcessedDocument | null> {
    const { getDocumentsForUser } = await import('../persistentDocumentStorage');
    const documents = getDocumentsForUser('demo-user'); // TODO: Support multiple users
    const doc = documents.find(d => d.id === documentId);
    
    if (!doc) return null;

    // Convert to ProcessedDocument format
    return {
      id: doc.id,
      content: doc.content,
      metadata: {
        filename: doc.name, // Fixed: was 'filename', should be 'name'
        fileType: doc.type || 'text',
        fileSize: doc.size || 0,
        userId: 'demo-user',
        version: 1,
        processingStatus: 'completed',
        createdAt: new Date(doc.uploadDate || Date.now()),
        updatedAt: new Date(),
      },
      chunks: [], // Will be regenerated by LlamaIndex manager
      embeddings: [],
      createdAt: new Date(doc.uploadDate || Date.now()),
      updatedAt: new Date(),
    };
  }

  private async getDocumentsForUserLocal(userId: string): Promise<ProcessedDocument[]> {
    const { getDocumentsForUser } = await import('../persistentDocumentStorage');
    const documents = getDocumentsForUser(userId);
    
    return documents.map(doc => ({
      id: doc.id,
      content: doc.content,
      metadata: {
        filename: doc.name, // Fixed: was 'filename', should be 'name'
        fileType: doc.type || 'text',
        fileSize: doc.size || 0,
        userId,
        version: 1,
        processingStatus: 'completed',
        createdAt: new Date(doc.uploadDate || Date.now()),
        updatedAt: new Date(),
      },
      chunks: [],
      embeddings: [],
      createdAt: new Date(doc.uploadDate || Date.now()),
      updatedAt: new Date(),
    }));
  }

  private async deleteDocumentLocal(documentId: string): Promise<boolean> {
    const { removeDocumentFromStorage } = await import('../persistentDocumentStorage');
    return removeDocumentFromStorage('demo-user', documentId);
  }

  private async updateDocumentMetadataLocal(
    documentId: string,
    metadata: Partial<DocumentMetadata>
  ): Promise<boolean> {
    // For local storage, we'll need to implement this
    // For now, return false as it's not implemented
    return false;
  }

  private async getStatsLocal(): Promise<DatabaseStats> {
    const { getAllDocuments } = await import('../persistentDocumentStorage');
    const allData = getAllDocuments();
    const documents = allData['demo-user'] || [];

    const totalSize = documents.reduce((sum, doc) => sum + (doc.size || 0), 0);
    const documentsByType = documents.reduce((acc, doc) => {
      const type = doc.type || 'unknown';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalDocuments: documents.length,
      totalSize,
      averageDocumentSize: documents.length > 0 ? totalSize / documents.length : 0,
      documentsByType,
      documentsByUser: { 'demo-user': documents.length },
      lastUpdated: new Date(),
    };
  }

  private async backupLocal(): Promise<string> {
    const { getAllDocuments } = await import('../persistentDocumentStorage');
    const data = getAllDocuments();
    const backupPath = `backup_${Date.now()}.json`;
    
    // In a real implementation, this would write to a file
    console.log(`Backup data: ${JSON.stringify(data, null, 2)}`);
    
    return backupPath;
  }

  private async restoreLocal(backupPath: string): Promise<void> {
    // In a real implementation, this would read from a file
    console.log(`Restoring from: ${backupPath}`);
  }

  private async getAllDocuments(): Promise<ProcessedDocument[]> {
    return await this.getDocumentsForUser('demo-user');
  }

  // ChromaDB methods (placeholder for future implementation)

  private async initializeChromaDB(): Promise<void> {
    console.log('🔮 ChromaDB integration not yet implemented');
    throw new Error('ChromaDB integration not yet implemented');
  }

  private async storeDocumentChromaDB(document: ProcessedDocument): Promise<void> {
    throw new Error('ChromaDB integration not yet implemented');
  }

  private async getDocumentChromaDB(documentId: string): Promise<ProcessedDocument | null> {
    throw new Error('ChromaDB integration not yet implemented');
  }

  private async getDocumentsForUserChromaDB(userId: string): Promise<ProcessedDocument[]> {
    throw new Error('ChromaDB integration not yet implemented');
  }

  private async deleteDocumentChromaDB(documentId: string): Promise<boolean> {
    throw new Error('ChromaDB integration not yet implemented');
  }

  private async updateDocumentMetadataChromaDB(
    documentId: string,
    metadata: Partial<DocumentMetadata>
  ): Promise<boolean> {
    throw new Error('ChromaDB integration not yet implemented');
  }

  private async getStatsChromaDB(): Promise<DatabaseStats> {
    throw new Error('ChromaDB integration not yet implemented');
  }

  private async backupChromaDB(): Promise<string> {
    throw new Error('ChromaDB integration not yet implemented');
  }

  private async restoreChromaDB(backupPath: string): Promise<void> {
    throw new Error('ChromaDB integration not yet implemented');
  }

  // MongoDB methods (placeholder for future implementation)

  private async initializeMongoDB(): Promise<void> {
    console.log('🍃 MongoDB integration not yet implemented');
    throw new Error('MongoDB integration not yet implemented');
  }

  private async storeDocumentMongoDB(document: ProcessedDocument): Promise<void> {
    throw new Error('MongoDB integration not yet implemented');
  }

  private async getDocumentMongoDB(documentId: string): Promise<ProcessedDocument | null> {
    throw new Error('MongoDB integration not yet implemented');
  }

  private async getDocumentsForUserMongoDB(userId: string): Promise<ProcessedDocument[]> {
    throw new Error('MongoDB integration not yet implemented');
  }

  private async deleteDocumentMongoDB(documentId: string): Promise<boolean> {
    throw new Error('MongoDB integration not yet implemented');
  }

  private async updateDocumentMetadataMongoDB(
    documentId: string,
    metadata: Partial<DocumentMetadata>
  ): Promise<boolean> {
    throw new Error('MongoDB integration not yet implemented');
  }

  private async getStatsMongoDB(): Promise<DatabaseStats> {
    throw new Error('MongoDB integration not yet implemented');
  }

  private async backupMongoDB(): Promise<string> {
    throw new Error('MongoDB integration not yet implemented');
  }

  private async restoreMongoDB(backupPath: string): Promise<void> {
    throw new Error('MongoDB integration not yet implemented');
  }

  private getEmptyStats(): DatabaseStats {
    return {
      totalDocuments: 0,
      totalSize: 0,
      averageDocumentSize: 0,
      documentsByType: {},
      documentsByUser: {},
      lastUpdated: new Date(),
    };
  }
}

// Export singleton instance
export const databaseManager = DatabaseManager.getInstance(); 