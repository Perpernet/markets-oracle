import { openDB } from 'idb';

// Initialize the database
const dbPromise = openDB('chat-history-db', 1, {
  upgrade(db) {
    // Create a store with a timestamp index for sorting
    const store = db.createObjectStore('conversations', { keyPath: 'id' });
    store.createIndex('lastUpdated', 'lastUpdated');
  }
});

// Add proper interfaces and types for the conversation parameter
interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  model?: string;
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string;
  lastUpdated: string;
  model?: string;
  tokenUsage?: {
    total: number;
    prompt: number;
    completion: number;
  };
}

export const chatDB = {
  async saveConversation(conversation: Conversation) {
    const db = await dbPromise;
    // Add timestamps if not present
    if (!conversation.lastUpdated) {
      conversation.lastUpdated = new Date().toISOString();
    }
    if (!conversation.createdAt) {
      conversation.createdAt = new Date().toISOString();
    }
    return db.put('conversations', conversation);
  },
  
  async getConversation(id: string): Promise<Conversation | undefined> {
    const db = await dbPromise;
    return db.get('conversations', id);
  },
  
  async getAllConversations(): Promise<Conversation[]> {
    console.log('Getting all conversations from IndexedDB...');
    const db = await dbPromise;
    return db.getAll('conversations');
  },
  
  async deleteConversation(id: string) {
    const db = await dbPromise;
    return db.delete('conversations', id);
  },
  
  async updateConversation(id: string, updates: Partial<Conversation>) {
    const db = await dbPromise;
    const existing = await db.get('conversations', id);
    if (existing) {
      const updated = { ...existing, ...updates, lastUpdated: new Date().toISOString() };
      return db.put('conversations', updated);
    }
    throw new Error(`Conversation ${id} not found`);
  }
}; 