import React, { useEffect, useState } from 'react';
import { useChat } from '../contexts/ChatContext';

interface DocumentSession {
  sessionId: string;
  documentId: string;
  filename: string;
  totalChunks: number;
  lastAccessed: Date;
}

interface DocumentSessionHandlerProps {
  onSessionCreated?: (sessionId: string, filename: string) => void;
  onSessionSearch?: (sessionId: string, query: string) => void;
}

export const DocumentSessionHandler: React.FC<DocumentSessionHandlerProps> = ({
  onSessionCreated,
  onSessionSearch
}) => {
  const { messages } = useChat();
  const [activeSessions, setActiveSessions] = useState<DocumentSession[]>([]);
  const [sessionStats, setSessionStats] = useState<any>(null);

  // Extract document sessions from messages
  useEffect(() => {
    const sessions = new Map<string, DocumentSession>();
    
    messages.forEach(message => {
      if (message.metadata?.documentSessionId) {
        const sessionId = message.metadata.documentSessionId;
        const filename = message.metadata.documentFilename;
        
        if (!sessions.has(sessionId)) {
          sessions.set(sessionId, {
            sessionId,
            documentId: sessionId.split('_')[1] || 'unknown',
            filename,
            totalChunks: 0, // This would come from the actual session data
            lastAccessed: new Date()
          });
        }
      }
    });
    
    setActiveSessions(Array.from(sessions.values()));
  }, [messages]);

  // Get session statistics
  useEffect(() => {
    const fetchSessionStats = async () => {
      try {
        const response = await fetch('/api/document-sessions/stats');
        if (response.ok) {
          const stats = await response.json();
          setSessionStats(stats);
        }
      } catch (error) {
        console.error('Failed to fetch session stats:', error);
      }
    };

    if (activeSessions.length > 0) {
      fetchSessionStats();
    }
  }, [activeSessions]);

  const handleSessionSearch = async (sessionId: string, query: string) => {
    try {
      const response = await fetch('/api/document-sessions/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sessionId, query })
      });

      if (response.ok) {
        const results = await response.json();
        console.log('Search results:', results);
        
        if (onSessionSearch) {
          onSessionSearch(sessionId, query);
        }
      }
    } catch (error) {
      console.error('Failed to search session:', error);
    }
  };

  if (activeSessions.length === 0) {
    return null;
  }

  return (
    <div className="document-sessions-panel bg-gray-50 border-l border-gray-200 p-4 w-80">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">
          📁 Active Document Sessions
        </h3>
        {sessionStats && (
          <div className="text-sm text-gray-600 mb-3">
            <div>📊 Sessions: {sessionStats.totalSessions}</div>
            <div>📄 Documents: {sessionStats.totalDocuments}</div>
            <div>🔪 Chunks: {sessionStats.totalChunks}</div>
            <div>💾 Memory: {sessionStats.memoryUsage}MB</div>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {activeSessions.map((session) => (
          <div
            key={session.sessionId}
            className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-medium text-gray-900 truncate">
                  📄 {session.filename}
                </h4>
                <p className="text-xs text-gray-500">
                  Session: {session.sessionId.substring(0, 8)}...
                </p>
              </div>
              <button
                onClick={() => handleSessionSearch(session.sessionId, 'summary')}
                className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200 transition-colors"
              >
                🔍 Search
              </button>
            </div>
            
            <div className="text-xs text-gray-600 space-y-1">
              <div>📅 Last accessed: {session.lastAccessed.toLocaleTimeString()}</div>
              <div>🔪 Chunks: {session.totalChunks}</div>
            </div>

            <div className="mt-2 flex space-x-1">
              <button
                onClick={() => handleSessionSearch(session.sessionId, 'products')}
                className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded hover:bg-green-200 transition-colors"
              >
                🛒 Products
              </button>
              <button
                onClick={() => handleSessionSearch(session.sessionId, 'pricing')}
                className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded hover:bg-yellow-200 transition-colors"
              >
                💰 Pricing
              </button>
              <button
                onClick={() => handleSessionSearch(session.sessionId, 'tables')}
                className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded hover:bg-purple-200 transition-colors"
              >
                📊 Tables
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 p-3 bg-blue-50 rounded-lg">
        <h4 className="text-sm font-medium text-blue-800 mb-2">
          💡 Progressive Loading Tips
        </h4>
        <ul className="text-xs text-blue-700 space-y-1">
          <li>• Ask specific questions to retrieve relevant chunks</li>
          <li>• Use keywords from the document for better results</li>
          <li>• Sessions are automatically managed for memory efficiency</li>
          <li>• Only relevant content is loaded into the model</li>
        </ul>
      </div>
    </div>
  );
}; 