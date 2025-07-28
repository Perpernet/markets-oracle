import Dexie from 'dexie';
import { v4 as uuidv4 } from 'uuid';

// Industry-standard message interface
export interface StoredMessage {
  id: string;
  role: string;
  content: string;
  model?: string;
  oracles?: string[];
  timestamp: number;
  tokens?: number;
  cost?: number;
}

// Simplified but robust conversation metadata
export interface ConversationMetadata {
  totalMessages: number;
  totalTokens: number;
  totalCost: number;
  lastModel: string;
  topics: string[];
  isFavorite: boolean;
  tags: string[];
  archived: boolean;
  // Oracle usage tracking
  oraclesUsed: string[];
  hasOracleEnrichment: boolean;
  oracleUsageCount: number;
}

// Core conversation interface with database constraints
export interface StoredConversation {
  id: string; // PRIMARY KEY - never changes once set
  title: string;
  createdAt: string;
  updatedAt: string;
  model?: string;
  messages: StoredMessage[];
  metadata: ConversationMetadata;
  pinned: boolean;
  shared: boolean;
  summary?: string;
}

// Search and pagination interfaces
export interface SearchFilters {
  query?: string;
  models?: string[];
  tags?: string[];
  favorites?: boolean;
  archived?: boolean;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy: 'updatedAt' | 'createdAt' | 'title';
  sortOrder: 'asc' | 'desc';
}

export interface ConversationStats {
  totalConversations: number;
  totalMessages: number;
  totalTokens: number;
  totalCost: number;
  modelUsage: Record<string, number>;
  tagsUsage: Record<string, number>;
  averageLength: number;
  oldestDate: string;
  newestDate: string;
}

// Industry-standard database with proper constraints
class ChatDatabase extends Dexie {
  conversations!: Dexie.Table<StoredConversation, string>;

  constructor() {
    super('OraicleChat');
    
    // Version 1: Core schema with PRIMARY KEY constraint
    this.version(1).stores({
      conversations: 'id, title, createdAt, updatedAt' // id is PRIMARY KEY
    });

    // Version 2: Add indexes for better performance
    this.version(2).stores({
      conversations: 'id, title, createdAt, updatedAt, pinned, [metadata.isFavorite], [metadata.archived]'
    }).upgrade(tx => {
      console.log('📊 Upgrading to v2 with performance indexes');
    });
  }
}

const db = new ChatDatabase();

// Configuration constants
const CONFIG = {
  MAX_CONVERSATIONS: 1000,
  DEFAULT_PAGE_SIZE: 50,
  AUTO_SAVE_INTERVAL: 2000, // 2 seconds delay for auto-save
  MAX_RETRIES: 3
};

// Storage preferences
const STORAGE_ENABLED_KEY = 'chat_history_enabled';

export const getChatHistoryEnabled = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_ENABLED_KEY) !== 'false';
  } catch (e) {
    console.error('Error reading storage preference:', e);
    return true;
  }
};

export const setChatHistoryEnabled = (enabled: boolean): void => {
  try {
    localStorage.setItem(STORAGE_ENABLED_KEY, enabled.toString());
  } catch (e) {
    console.error('Error setting storage preference:', e);
  }
};

// Industry-standard chat database interface
export const chatDB = {
  // ATOMIC UPSERT - Industry standard approach
  async saveConversation(conversation: StoredConversation): Promise<string> {
    try {
      if (!conversation.id) {
        throw new Error('Conversation ID is required');
      }

      console.log('💾 UPSERT conversation:', conversation.id, '- Messages:', conversation.messages.length);
      
      // Ensure metadata exists with defaults
      if (!conversation.metadata) {
        conversation.metadata = this.calculateMetadata(conversation);
      }
      
      // Generate summary if missing
      if (!conversation.summary) {
        conversation.summary = this.generateSummary(conversation);
      }
      
      // Set required fields with defaults
      const conversationToSave = {
        ...conversation,
        pinned: conversation.pinned ?? false,
        shared: conversation.shared ?? false,
        updatedAt: new Date().toISOString()
      };
      
      // ATOMIC UPSERT: Use Dexie's put method which handles insert/update automatically
      await db.conversations.put(conversationToSave);
      
      console.log('✅ Conversation UPSERTED successfully');
      return conversation.id;
    } catch (error) {
      console.error('❌ Error in saveConversation:', error);
      // Fallback to localStorage if IndexedDB fails
      this.saveToLocalStorageFallback(conversation);
      return conversation.id;
    }
  },

  // Get all conversations with industry-standard pagination
  async getAllConversations(pagination?: PaginationOptions): Promise<StoredConversation[]> {
    try {
      console.log('🔄 Loading conversations from database...');
      
      const defaultPagination: PaginationOptions = {
        page: 1,
        limit: CONFIG.DEFAULT_PAGE_SIZE,
        sortBy: 'updatedAt',
        sortOrder: 'desc'
      };
      
      const options = { ...defaultPagination, ...pagination };
      
      let collection = db.conversations.orderBy(options.sortBy);
      
      if (options.sortOrder === 'desc') {
        collection = collection.reverse();
      }
      
      const offset = (options.page - 1) * options.limit;
      const conversations = await collection.offset(offset).limit(options.limit).toArray();
      
      // DATABASE-LEVEL deduplication (should not be needed with proper constraints)
      const uniqueConversations = this.deduplicateConversations(conversations);
      
      console.log(`✅ Loaded ${uniqueConversations.length} unique conversations`);
      return uniqueConversations;
    } catch (error) {
      console.error('❌ Error loading conversations:', error);
      return [];
    }
  },

  // Search with proper filtering
  async searchConversations(
    filters: SearchFilters = {},
    pagination: PaginationOptions = {
      page: 1,
      limit: CONFIG.DEFAULT_PAGE_SIZE,
      sortBy: 'updatedAt',
      sortOrder: 'desc'
    }
  ): Promise<{ conversations: StoredConversation[]; total: number; hasMore: boolean }> {
    try {
      console.log('🔍 Searching conversations:', filters);
      
      let collection = db.conversations.toCollection();
      
      // Apply filters
      if (filters.query) {
        const query = filters.query.toLowerCase();
        collection = collection.filter(conv => 
          conv.title.toLowerCase().includes(query) ||
          conv.summary?.toLowerCase().includes(query) ||
          conv.messages.some(msg => msg.content.toLowerCase().includes(query))
        );
      }
      
      if (filters.models && filters.models.length > 0) {
        collection = collection.filter(conv => 
          conv.metadata && filters.models!.includes(conv.metadata.lastModel)
        );
      }
      
      if (filters.favorites !== undefined) {
        collection = collection.filter(conv => 
          conv.metadata && conv.metadata.isFavorite === filters.favorites
        );
      }
      
      if (filters.archived !== undefined) {
        collection = collection.filter(conv => 
          conv.metadata && conv.metadata.archived === filters.archived
        );
      }
      
      // Get total count
      const total = await collection.count();
      
      // Apply sorting and pagination
      const conversations = await collection
        .sortBy(pagination.sortBy)
        .then(sorted => {
          if (pagination.sortOrder === 'desc') {
            sorted.reverse();
          }
          const offset = (pagination.page - 1) * pagination.limit;
          return sorted.slice(offset, offset + pagination.limit);
        });
      
      // Ensure no duplicates at the result level
      const uniqueConversations = this.deduplicateConversations(conversations);
      const hasMore = (pagination.page * pagination.limit) < total;
      
      console.log(`✅ Search completed: ${uniqueConversations.length}/${total} results`);
      
      return { conversations: uniqueConversations, total, hasMore };
    } catch (error) {
      console.error('❌ Search error:', error);
      return { conversations: [], total: 0, hasMore: false };
    }
  },

  // Database-level deduplication utility
  deduplicateConversations(conversations: StoredConversation[]): StoredConversation[] {
    const seen = new Set<string>();
    const unique: StoredConversation[] = [];
    
    for (const conv of conversations) {
      if (!seen.has(conv.id)) {
        seen.add(conv.id);
        unique.push(conv);
      }
    }
    
    if (unique.length !== conversations.length) {
      console.warn(`⚠️ Removed ${conversations.length - unique.length} duplicate conversations`);
    }
    
    return unique;
  },

  // Clean database of any existing duplicates
  async cleanupDatabase(): Promise<void> {
    try {
      console.log('🧹 Starting database cleanup...');
      
      const allConversations = await db.conversations.toArray();
      console.log(`📊 Found ${allConversations.length} total conversations`);
      
      // Group by content signature to find duplicates
      const contentGroups = new Map<string, StoredConversation[]>();
      
      allConversations.forEach(conv => {
        // Create content signature: title + first message + message count
        const firstMessage = conv.messages[0]?.content || '';
        const signature = `${conv.title}-${firstMessage.substring(0, 50)}-${conv.messages.length}`;
        
        if (!contentGroups.has(signature)) {
          contentGroups.set(signature, []);
        }
        contentGroups.get(signature)!.push(conv);
      });
      
      // Remove duplicates, keeping the most recent one
      let duplicatesRemoved = 0;
      
      // Convert Map entries to array for iteration (ES5 compatibility)
      const contentGroupsArray = Array.from(contentGroups.entries());
      
      for (const [signature, group] of contentGroupsArray) {
        if (group.length > 1) {
          console.log(`🔍 Found ${group.length} duplicates for signature: ${signature}`);
          
          // Sort by updatedAt, keep the newest
          group.sort((a: StoredConversation, b: StoredConversation) => 
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          );
          const toKeep = group[0];
          const toDelete = group.slice(1);
          
          // Delete the older duplicates
          for (const duplicate of toDelete) {
            await db.conversations.delete(duplicate.id);
            duplicatesRemoved++;
          }
          
          console.log(`✅ Kept conversation ${toKeep.id}, deleted ${toDelete.length} duplicates`);
        }
      }
      
      console.log(`✅ Database cleanup completed. Removed ${duplicatesRemoved} duplicates.`);
    } catch (error) {
      console.error('❌ Database cleanup failed:', error);
    }
  },

  // Basic operations
  async toggleFavorite(id: string): Promise<void> {
    try {
      const conv = await db.conversations.get(id);
      if (conv && conv.metadata) {
        conv.metadata.isFavorite = !conv.metadata.isFavorite;
        await db.conversations.put(conv);
      }
    } catch (error) {
      console.error('❌ Error toggling favorite:', error);
    }
  },

  async deleteConversation(id: string): Promise<void> {
    try {
      await db.conversations.delete(id);
      console.log('🗑️ Deleted conversation:', id);
    } catch (error) {
      console.error('❌ Error deleting conversation:', error);
    }
  },

  async clearAllConversations(): Promise<void> {
    try {
      await db.conversations.clear();
      localStorage.removeItem('chat_conversations');
      console.log('🗑️ All conversations cleared');
    } catch (error) {
      console.error('❌ Error clearing conversations:', error);
    }
  },

  // Export functionality
  async exportConversations(
    format: 'json' | 'markdown' | 'csv' | 'backup',
    filters?: SearchFilters
  ): Promise<{ data: string; filename: string; mimeType: string }> {
    console.log(`📦 Exporting conversations in ${format} format`);
    
    const result = await this.searchConversations(filters || {}, {
      page: 1,
      limit: 1000,
      sortBy: 'createdAt',
      sortOrder: 'asc'
    });
    
    const conversations = result.conversations;
    const timestamp = new Date().toISOString().split('T')[0];
    
    switch (format) {
      case 'json':
        return {
          data: JSON.stringify({ conversations, exportedAt: new Date().toISOString() }, null, 2),
          filename: `oraicle-conversations-${timestamp}.json`,
          mimeType: 'application/json'
        };
        
      case 'markdown':
        const markdown = this.convertToMarkdown(conversations);
        return {
          data: markdown,
          filename: `oraicle-conversations-${timestamp}.md`,
          mimeType: 'text/markdown'
        };
        
      case 'csv':
        const csv = this.convertToCSV(conversations);
        return {
          data: csv,
          filename: `oraicle-conversations-${timestamp}.csv`,
          mimeType: 'text/csv'
        };
        
      case 'backup':
        const backup = {
          version: '2.0',
          exportedAt: new Date().toISOString(),
          conversations
        };
        return {
          data: JSON.stringify(backup, null, 2),
          filename: `oraicle-backup-${timestamp}.json`,
          mimeType: 'application/json'
        };
        
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  },

  // Statistics
  async getStats(): Promise<ConversationStats> {
    try {
      const conversations = await db.conversations.toArray();
      
      const stats: ConversationStats = {
        totalConversations: conversations.length,
        totalMessages: 0,
        totalTokens: 0,
        totalCost: 0,
        modelUsage: {},
        tagsUsage: {},
        averageLength: 0,
        oldestDate: '',
        newestDate: ''
      };
      
      if (conversations.length === 0) return stats;
      
      let dates = conversations.map(c => new Date(c.createdAt));
      stats.oldestDate = new Date(Math.min(...dates.map(d => d.getTime()))).toISOString();
      stats.newestDate = new Date(Math.max(...dates.map(d => d.getTime()))).toISOString();
      
      conversations.forEach(conv => {
        const messageCount = conv.metadata?.totalMessages || conv.messages.length;
        stats.totalMessages += messageCount;
        stats.totalTokens += conv.metadata?.totalTokens || 0;
        stats.totalCost += conv.metadata?.totalCost || 0;
        
        // Model usage
        const model = conv.metadata?.lastModel || conv.model || 'unknown';
        stats.modelUsage[model] = (stats.modelUsage[model] || 0) + 1;
        
        // Tags usage
        if (conv.metadata?.tags) {
          conv.metadata.tags.forEach(tag => {
            stats.tagsUsage[tag] = (stats.tagsUsage[tag] || 0) + 1;
          });
        }
      });
      
      stats.averageLength = stats.totalMessages / stats.totalConversations;
      
      return stats;
    } catch (error) {
      console.error('❌ Error calculating stats:', error);
      return {
        totalConversations: 0,
        totalMessages: 0,
        totalTokens: 0,
        totalCost: 0,
        modelUsage: {},
        tagsUsage: {},
        averageLength: 0,
        oldestDate: '',
        newestDate: ''
      };
    }
  },

  // Get single conversation
  async getConversation(id: string): Promise<StoredConversation | null> {
    try {
      return await db.conversations.get(id) || null;
    } catch (error) {
      console.error('❌ Error getting conversation:', error);
      return null;
    }
  },

  // Helper methods
  calculateMetadata(conversation: StoredConversation): ConversationMetadata {
    const messages = conversation.messages || [];
    
    // Extract oracle usage
    const oracleServices = new Set<string>();
    let oracleUsageCount = 0;
    
    messages.forEach(msg => {
      if (msg.oracles && msg.oracles.length > 0) {
        msg.oracles.forEach(oracle => oracleServices.add(oracle));
        oracleUsageCount++;
      }
    });
    
    return {
      totalMessages: messages.length,
      totalTokens: messages.reduce((sum, msg) => sum + (msg.tokens || 0), 0),
      totalCost: messages.reduce((sum, msg) => sum + (msg.cost || 0), 0),
      lastModel: conversation.model || 'unknown',
      topics: this.extractTopics(messages),
      isFavorite: false,
      tags: [],
      archived: false,
      // Oracle usage tracking
      oraclesUsed: Array.from(oracleServices),
      hasOracleEnrichment: oracleServices.size > 0,
      oracleUsageCount: oracleUsageCount
    };
  },

  generateSummary(conversation: StoredConversation): string {
    const firstUserMessage = conversation.messages.find(m => m.role === 'user');
    if (firstUserMessage) {
      return firstUserMessage.content.slice(0, 100) + (firstUserMessage.content.length > 100 ? '...' : '');
    }
    return 'Empty conversation';
  },

  extractTopics(messages: StoredMessage[]): string[] {
    // Simple keyword extraction
    const text = messages.map(m => m.content).join(' ').toLowerCase();
    const keywords = text.match(/\b[a-z]{4,}\b/g) || [];
    const frequency: Record<string, number> = {};
    
    keywords.forEach(word => {
      frequency[word] = (frequency[word] || 0) + 1;
    });
    
    return Object.entries(frequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([word]) => word);
  },

  convertToMarkdown(conversations: StoredConversation[]): string {
    let markdown = `# Oraicle Chat Export\n\nExported on ${new Date().toLocaleDateString()}\n\n`;
    
    conversations.forEach(conv => {
      markdown += `## ${conv.title}\n`;
      markdown += `- **Created**: ${new Date(conv.createdAt).toLocaleDateString()}\n`;
      markdown += `- **Model**: ${conv.metadata?.lastModel || conv.model || 'Unknown'}\n`;
      markdown += `- **Messages**: ${conv.metadata?.totalMessages || conv.messages.length}\n`;
      markdown += '\n---\n\n';
      
      conv.messages.forEach(msg => {
        const role = msg.role === 'user' ? '**You**' : '**Assistant**';
        markdown += `${role}: ${msg.content}\n\n`;
      });
      
      markdown += '\n---\n\n';
    });
    
    return markdown;
  },

  convertToCSV(conversations: StoredConversation[]): string {
    const headers = ['ID', 'Title', 'Created', 'Model', 'Messages', 'Tokens', 'Cost'];
    const rows = [headers.join(',')];
    
    conversations.forEach(conv => {
      const row = [
        conv.id,
        `"${conv.title.replace(/"/g, '""')}"`,
        conv.createdAt,
        conv.metadata?.lastModel || conv.model || 'Unknown',
        conv.metadata?.totalMessages || conv.messages.length,
        conv.metadata?.totalTokens || 0,
        conv.metadata?.totalCost || 0
      ];
      rows.push(row.join(','));
    });
    
    return rows.join('\n');
  },

  // Fallback methods
  saveToLocalStorageFallback(conversation: StoredConversation): void {
    try {
      const existing = JSON.parse(localStorage.getItem('chat_conversations') || '[]');
      const existingIndex = existing.findIndex((c: StoredConversation) => c.id === conversation.id);
      
      if (existingIndex >= 0) {
        existing[existingIndex] = conversation;
      } else {
        existing.unshift(conversation);
      }
      
      localStorage.setItem('chat_conversations', JSON.stringify(existing));
      console.log('💾 Saved to localStorage as fallback');
    } catch (error) {
      console.error('❌ localStorage fallback failed:', error);
    }
  }
}; 