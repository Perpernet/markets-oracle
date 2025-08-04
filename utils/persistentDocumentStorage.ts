// 📚 Persistent Document Storage
// Platform AI Agents - Documents that survive server restarts

import fs from 'fs';
import path from 'path';

// Storage directory
const STORAGE_DIR = path.join(process.cwd(), 'data', 'documents');

// Ensure storage directory exists
function ensureStorageDir() {
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
    console.log(`📁 Created storage directory: ${STORAGE_DIR}`);
  }
}

// Initialize storage directory
ensureStorageDir();

interface DocumentData {
  id: string;
  name: string;
  type: string;
  size: number;
  chunks: number;
  uploadedAt: string;
  status: string;
  content: string;
  metadata?: any;
}

interface UserDocuments {
  [userId: string]: DocumentData[];
}

class PersistentDocumentStorage {
  private static instance: PersistentDocumentStorage;
  private storageFile: string;
  private documents: UserDocuments = {};

  private constructor() {
    this.storageFile = path.join(STORAGE_DIR, 'documents.json');
    this.loadDocuments();
    console.log('📚 Persistent Document Storage initialized');
  }

  static getInstance(): PersistentDocumentStorage {
    if (!PersistentDocumentStorage.instance) {
      PersistentDocumentStorage.instance = new PersistentDocumentStorage();
    }
    return PersistentDocumentStorage.instance;
  }

  private loadDocuments(): void {
    try {
      if (fs.existsSync(this.storageFile)) {
        const data = fs.readFileSync(this.storageFile, 'utf8');
        this.documents = JSON.parse(data);
        console.log(`📚 Loaded ${Object.keys(this.documents).length} users with documents from persistent storage`);
      } else {
        this.documents = {};
        console.log('📚 No existing documents found, starting fresh');
      }
    } catch (error) {
      console.error('❌ Error loading documents from persistent storage:', error);
      this.documents = {};
    }
  }

  private saveDocuments(): void {
    try {
      ensureStorageDir();
      fs.writeFileSync(this.storageFile, JSON.stringify(this.documents, null, 2));
      console.log(`📚 Saved documents to persistent storage: ${this.storageFile}`);
    } catch (error) {
      console.error('❌ Error saving documents to persistent storage:', error);
    }
  }

  addDocument(userId: string, document: DocumentData): void {
    if (!this.documents[userId]) {
      this.documents[userId] = [];
    }
    
    // Check for duplicates by name and content hash
    const existingDocument = this.documents[userId].find(doc => 
      doc.name === document.name || 
      doc.content === document.content
    );
    
    if (existingDocument) {
      console.log(`⚠️ Document already exists: ${document.name} - skipping duplicate`);
      return;
    }
    
    this.documents[userId].push(document);
    this.saveDocuments();
    
    console.log(`📚 Added document to persistent storage for user ${userId}: ${document.name}`);
    console.log(`📚 Total documents for user ${userId}: ${this.documents[userId].length}`);
  }

  getDocuments(userId: string): DocumentData[] {
    return this.documents[userId] || [];
  }

  getAllDocuments(): UserDocuments {
    return this.documents;
  }

  deleteDocument(userId: string, documentId: string): boolean {
    if (!this.documents[userId]) {
      return false;
    }
    
    const initialLength = this.documents[userId].length;
    this.documents[userId] = this.documents[userId].filter(doc => doc.id !== documentId);
    
    if (this.documents[userId].length < initialLength) {
      this.saveDocuments();
      console.log(`📚 Deleted document ${documentId} for user ${userId}`);
      return true;
    }
    
    return false;
  }

  clearUserDocuments(userId: string): void {
    if (this.documents[userId]) {
      delete this.documents[userId];
      this.saveDocuments();
      console.log(`📚 Cleared all documents for user ${userId}`);
    }
  }

  clearAllDocuments(): void {
    this.documents = {};
    this.saveDocuments();
    console.log('📚 Cleared all documents from persistent storage');
  }

  removeDuplicates(userId: string): number {
    if (!this.documents[userId]) {
      return 0;
    }
    
    const originalCount = this.documents[userId].length;
    const uniqueDocuments = [];
    const seen = new Set();
    
    for (const doc of this.documents[userId]) {
      const key = `${doc.name}-${doc.content.substring(0, 100)}`; // Use name + first 100 chars as key
      if (!seen.has(key)) {
        seen.add(key);
        uniqueDocuments.push(doc);
      }
    }
    
    this.documents[userId] = uniqueDocuments;
    const removedCount = originalCount - uniqueDocuments.length;
    
    if (removedCount > 0) {
      this.saveDocuments();
      console.log(`🧹 Removed ${removedCount} duplicate documents for user ${userId}`);
    }
    
    return removedCount;
  }

  getStats(): { totalUsers: number; totalDocuments: number; storageSize: number } {
    const totalUsers = Object.keys(this.documents).length;
    const totalDocuments = Object.values(this.documents).reduce((sum, docs) => sum + docs.length, 0);
    
    let storageSize = 0;
    try {
      if (fs.existsSync(this.storageFile)) {
        const stats = fs.statSync(this.storageFile);
        storageSize = stats.size;
      }
    } catch (error) {
      console.error('❌ Error getting storage size:', error);
    }
    
    return { totalUsers, totalDocuments, storageSize };
  }
}

// Export singleton instance
export const persistentDocumentStorage = PersistentDocumentStorage.getInstance();

// Export functions for backward compatibility
export function addDocumentToStorage(userId: string, document: any): void {
  persistentDocumentStorage.addDocument(userId, document);
}

export function getDocumentsForUser(userId: string): any[] {
  return persistentDocumentStorage.getDocuments(userId);
}

export function getAllDocuments(): any {
  return persistentDocumentStorage.getAllDocuments();
}

export function clearStorage(): void {
  persistentDocumentStorage.clearAllDocuments();
}

export function clearUserStorage(userId: string): void {
  persistentDocumentStorage.clearUserDocuments(userId);
}

export function removeDocumentFromStorage(userId: string, documentId: string): boolean {
  return persistentDocumentStorage.deleteDocument(userId, documentId);
}

export function removeDuplicates(userId: string): number {
  return persistentDocumentStorage.removeDuplicates(userId);
} 