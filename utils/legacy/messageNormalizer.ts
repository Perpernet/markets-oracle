import { v4 as uuidv4 } from 'uuid';

export interface NormalizedMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  metadata?: any;
}

export function normalizeMessage(message: any): NormalizedMessage {
  const id = message.id || uuidv4();
  const role = message.role || 'assistant';
  const content = message.content || '';
  const timestamp = message.timestamp || new Date().toISOString();
  
  return {
    id,
    role,
    content,
    timestamp,
    metadata: message.metadata || {}
  };
} 