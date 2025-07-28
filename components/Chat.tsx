import React, { useState, useRef, useEffect, FormEvent } from 'react';
import ChatMessage from './ChatMessage';
import { DocumentSessionHandler } from './DocumentSessionHandler';
import { UniversalResponseHandler, ResponseData } from './UniversalResponseHandler';

// Define types for our message objects
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  pending?: boolean;
  error?: boolean;
  metadata?: {
    model?: string;
    fallbackUsed?: boolean;
    documentSessionId?: string;
    documentFilename?: string;
    [key: string]: any;
  };
  cost?: number;
  servicesUsed?: string[];
  timestamp?: Date;
}

interface ChatProps {
  selectedModel: string;
  selectedServices: string[];
}

export default function Chat({ selectedModel, selectedServices }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [hasDocumentSessions, setHasDocumentSessions] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Make sure we scroll to the bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Check if we have document sessions
  useEffect(() => {
    const hasSessions = messages.some(msg => msg.metadata?.documentSessionId);
    setHasDocumentSessions(hasSessions);
  }, [messages]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    // Add pending message
    const pendingMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '',
      pending: true,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, pendingMessage]);

    try {
      // Prepare messages array for the API
      const apiMessages = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      // Add the current user message
      apiMessages.push({
        role: 'user',
        content: input.trim()
      });

      const response = await fetch('/api/chat/completion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          model: selectedModel,
          services: selectedServices
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get response');
      }

      // Check if response is streaming or JSON
      const contentType = response.headers.get('content-type');
      
      if (contentType?.includes('text/plain')) {
        // Handle streaming response
        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('No response body available');
        }

        const decoder = new TextDecoder();
        let assistantContent = '';

        // Create the assistant message
        const assistantMessage: Message = {
          id: (Date.now() + 2).toString(),
          role: 'assistant',
          content: '',
          metadata: {
            model: selectedModel,
            timestamp: new Date().toISOString()
          },
          timestamp: new Date()
        };

        // Remove pending message and add the streaming assistant message
        setMessages(prev => prev.slice(0, -1).concat([assistantMessage]));

        try {
          while (true) {
            const { done, value } = await reader.read();
            
            if (done) break;
            
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');
            
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                
                if (data === '[DONE]') {
                  break;
                }

                try {
                  const parsed = JSON.parse(data);
                  if (parsed.content) {
                    assistantContent += parsed.content;
                    
                    // Update the assistant message with new content
                    setMessages(prev => prev.map(msg => 
                      msg.id === assistantMessage.id 
                        ? { ...msg, content: assistantContent }
                        : msg
                    ));
                  }
                } catch (parseError) {
                  console.warn('Failed to parse streaming data:', parseError);
                }
              }
            }
          }
        } finally {
          reader.releaseLock();
        }
      } else {
        // Handle JSON response (non-streaming)
        const responseData: ResponseData = await response.json();
        
        const assistantMessage: Message = {
          id: (Date.now() + 2).toString(),
          role: 'assistant',
          content: responseData.content,
          metadata: {
            model: selectedModel,
            timestamp: new Date().toISOString(),
            ...responseData.metadata
          },
          timestamp: new Date()
        };

        // Remove pending message and add the complete assistant message
        setMessages(prev => prev.slice(0, -1).concat([assistantMessage]));
      }

    } catch (error) {
      console.error('❌ Error:', error);
      // Remove pending message and add error message
      setMessages(prev => prev.slice(0, -1).concat([{
        id: (Date.now() + 3).toString(),
        role: 'assistant',
        content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error: true,
        timestamp: new Date()
      }]));
    } finally {
      setLoading(false);
    }
  };

  const handleSessionSearch = (sessionId: string, query: string) => {
    console.log(`🔍 Session search: ${sessionId} for "${query}"`);
    // This could trigger a new message or update the current input
    setInput(`Search in document: ${query}`);
  };

  console.log("🔍 Using model:", selectedModel); // Debug line

  return (
    <div className="flex h-full">
      <div className="flex-1 flex flex-col">
        <div className="flex-1 overflow-y-auto">
          {messages.map((message) => (
            <div key={message.id} className="mb-4">
              {message.role === 'assistant' && message.metadata?.outputType ? (
                <UniversalResponseHandler
                  response={{
                    content: message.content,
                    type: message.metadata.outputType as any,
                    metadata: message.metadata
                  }}
                  onCopy={(content, format) => {
                    console.log(`Copied ${format} content`);
                  }}
                />
              ) : (
                <ChatMessage message={message} />
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
        
        <form onSubmit={handleSubmit} className="p-4 border-t">
          <div className="flex">
            <input
              type="text"
              value={input}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInput(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 p-2 border rounded-l"
              disabled={loading}
            />
            <button 
              type="submit" 
              className="bg-blue-500 text-white p-2 rounded-r"
              disabled={loading}
            >
              {loading ? 'Sending...' : 'Send'}
            </button>
          </div>
        </form>
      </div>

      {/* Document Sessions Panel */}
      {hasDocumentSessions && (
        <DocumentSessionHandler
          onSessionSearch={handleSessionSearch}
        />
      )}
    </div>
  );
} 