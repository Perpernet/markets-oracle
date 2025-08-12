// 📚 Shared Document Storage
// Platform AI Agents - Centralized document storage

// Simple in-memory storage for documents
const documentStorage = new Map<string, any[]>();

export function addDocumentToStorage(userId: string, document: any) {
  if (!documentStorage.has(userId)) {
    documentStorage.set(userId, []);
  }
  
  const userDocs = documentStorage.get(userId)!;
  userDocs.push(document);
  
  console.log(`📚 Added document to shared storage for user ${userId}: ${document.name}`);
  console.log(`📚 Total documents for user ${userId}: ${userDocs.length}`);
}

export function getDocumentsForUser(userId: string): any[] {
  return documentStorage.get(userId) || [];
}

export function getAllDocuments(): Map<string, any[]> {
  return documentStorage;
}

export function clearStorage(): void {
  documentStorage.clear();
  console.log('📚 Shared document storage cleared');
} 