export interface ConversationSession {
  id: string;
  title: string;
  messages: any[];
  createdAt: string;
  updatedAt: string;
  metadata?: {
    model?: string;
    [key: string]: any;
  };
}

class ChatMemory {
  private static instance: ChatMemory;
  private conversations: Map<string, ConversationSession>;
  private activeConversationId: string | null;

  private constructor() {
    this.conversations = new Map();
    this.activeConversationId = null;
  }

  public static getInstance(): ChatMemory {
    if (!ChatMemory.instance) {
      ChatMemory.instance = new ChatMemory();
    }
    return ChatMemory.instance;
  }

  public getAllConversations(): ConversationSession[] {
    return Array.from(this.conversations.values());
  }

  public getConversation(id: string): ConversationSession | undefined {
    return this.conversations.get(id);
  }

  public getActiveConversationId(): string | null {
    return this.activeConversationId;
  }

  public setActiveConversation(id: string): void {
    this.activeConversationId = id;
  }

  public addConversation(conversation: ConversationSession): void {
    this.conversations.set(conversation.id, conversation);
  }

  public updateConversation(id: string, updates: Partial<ConversationSession>): void {
    const conversation = this.conversations.get(id);
    if (conversation) {
      this.conversations.set(id, { ...conversation, ...updates });
    }
  }

  public deleteConversation(id: string): void {
    this.conversations.delete(id);
    if (this.activeConversationId === id) {
      this.activeConversationId = null;
    }
  }

  public clearConversations(): void {
    this.conversations.clear();
    this.activeConversationId = null;
  }
}

export default ChatMemory; 