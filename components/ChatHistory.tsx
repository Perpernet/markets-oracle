import React, { useState, useEffect, useCallback } from 'react';
import { X, Search, Trash2, History, MessageSquare, Calendar, Star, RefreshCw, AlertTriangle, Zap, Globe, Database } from 'lucide-react';
import { chatDB, StoredConversation } from '../utils/chatStorage';
import { toast } from 'react-hot-toast';

interface ChatHistoryProps {
  onClose: () => void;
  onLoadConversation: (conversation: StoredConversation) => void;
  currentConversationId?: string;
}

const ChatHistory: React.FC<ChatHistoryProps> = ({ 
  onClose, 
  onLoadConversation,
  currentConversationId 
}) => {
  // Simple state management
  const [conversations, setConversations] = useState<StoredConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [totalCost, setTotalCost] = useState(0);
  const [filterByOracle, setFilterByOracle] = useState<string>('all');

  // ESC key handling
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    // Add event listener
    document.addEventListener('keydown', handleKeyDown);

    // Cleanup
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  // Load conversations with automatic cleanup
  const loadConversations = useCallback(async () => {
    try {
      setLoading(true);
      console.log('🔄 Loading conversations...');
      
      // FIRST: Clean up any existing duplicates
      await chatDB.cleanupDatabase();
      
      // THEN: Load conversations
      const allConversations = await chatDB.getAllConversations();
      
      // Filter by search query and oracle usage
      let filteredConversations = allConversations;
      
      if (searchQuery) {
        filteredConversations = filteredConversations.filter(conv => 
          conv.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          conv.summary?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          conv.messages.some(msg => msg.content.toLowerCase().includes(searchQuery.toLowerCase()))
        );
      }
      
      if (filterByOracle !== 'all') {
        filteredConversations = filteredConversations.filter(conv => {
          if (filterByOracle === 'oracle-enriched') {
            return conv.metadata?.hasOracleEnrichment || getOracleUsage(conv).hasEnrichment;
          } else if (filterByOracle === 'no-oracle') {
            return !conv.metadata?.hasOracleEnrichment && !getOracleUsage(conv).hasEnrichment;
          } else {
            // Specific oracle service
            const oracleUsage = getOracleUsage(conv);
            return oracleUsage.services.includes(filterByOracle) || 
                   conv.metadata?.oraclesUsed?.includes(filterByOracle);
          }
        });
      }
      
      setConversations(filteredConversations);
      
      // Calculate total cost
      const cost = allConversations.reduce((sum, conv) => 
        sum + (conv.metadata?.totalCost || 0), 0
      );
      setTotalCost(cost);
      
      console.log(`✅ Loaded ${filteredConversations.length} conversations (filtered from ${allConversations.length})`);
    } catch (error) {
      console.error('❌ Error loading conversations:', error);
      toast.error('Failed to load chat history');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, filterByOracle]);

  // Initial load
  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Debounced search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadConversations();
    }, 300);
    
    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Conversation operations
  const handleSelectConversation = (conversation: StoredConversation) => {
    console.log('📖 Loading conversation:', conversation.title);
    onLoadConversation(conversation);
    onClose();
  };

  const handleToggleFavorite = async (conversationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await chatDB.toggleFavorite(conversationId);
      // Update local state
      setConversations(prev => prev.map(conv => 
        conv.id === conversationId 
          ? { ...conv, metadata: { ...conv.metadata, isFavorite: !conv.metadata.isFavorite } }
          : conv
      ));
      toast.success('Updated favorite status');
    } catch (error) {
      toast.error('Failed to update favorite');
    }
  };

  const handleDeleteConversation = async (conversationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!confirm('Are you sure you want to delete this conversation?')) {
      return;
    }

    try {
      await chatDB.deleteConversation(conversationId);
      setConversations(prev => prev.filter(c => c.id !== conversationId));
      toast.success('Conversation deleted');
    } catch (error) {
      toast.error('Failed to delete conversation');
    }
  };

  const handleClearAllHistory = async () => {
    const confirmed = confirm(
      `⚠️ DANGER: This will permanently delete ALL ${conversations.length} conversations.\n\nThis action cannot be undone. Are you absolutely sure?`
    );
    
    if (!confirmed) return;
    
    // Double confirmation for safety
    const doubleConfirmed = confirm(
      '🚨 FINAL CONFIRMATION: Delete all chat history permanently?'
    );
    
    if (!doubleConfirmed) return;

    try {
      setLoading(true);
      await chatDB.clearAllConversations();
      setConversations([]);
      setTotalCost(0);
      toast.success('All conversations cleared');
    } catch (error) {
      toast.error('Failed to clear conversations');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`;
    if (diffInHours < 168) return date.toLocaleDateString([], { weekday: 'short' });
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  // Helper function to extract oracle usage from conversation
  const getOracleUsage = (conversation: StoredConversation) => {
    const oracleServices = new Set<string>();
    let hasEnrichment = false;
    
    conversation.messages.forEach(msg => {
      if (msg.oracles && msg.oracles.length > 0) {
        msg.oracles.forEach(oracle => oracleServices.add(oracle));
        hasEnrichment = true;
      }
    });
    
    return {
      services: Array.from(oracleServices),
      hasEnrichment,
      count: oracleServices.size
    };
  };

  // Helper function to get oracle icon
  const getOracleIcon = (service: string) => {
    switch (service) {
      case 'web-oracle':
      case 'brave-search':
      case 'web-search':
        return Globe;
      case 'data-oracle':
        return Database;
      default:
        return Zap;
    }
  };

  // Helper function to format oracle service name
  const formatOracleName = (service: string) => {
    switch (service) {
      case 'web-oracle':
        return 'Web Search';
      case 'brave-search':
        return 'Brave Search';
      case 'web-search':
        return 'Web Search';
      case 'data-oracle':
        return 'Data Oracle';
      default:
        return service.replace(/[-_]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
                <History className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold dark:text-white">Chat History</h2>
                <p className="text-sm text-gray-500">
                  {conversations.length} conversations • ${totalCost.toFixed(4)} total cost
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              {/* Clear History Button */}
              <button
                onClick={handleClearAllHistory}
                className="px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 text-sm flex items-center space-x-2"
                title="Clear all history"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Clear All</span>
              </button>
              
              {/* Refresh Button */}
              <button
                onClick={loadConversations}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                title="Refresh"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
              
              {/* Close Button */}
              <button
                onClick={onClose}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          {/* Oracle Filter */}
          <div className="flex items-center space-x-4 mt-3">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Filter by Oracle:
            </label>
            <select
              value={filterByOracle}
              onChange={(e) => setFilterByOracle(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            >
              <option value="all">All Conversations</option>
              <option value="oracle-enriched">Oracle Enriched</option>
              <option value="no-oracle">No Oracle Usage</option>
              <option value="web-oracle">Web Search Oracle</option>
              <option value="brave-search">Brave Search</option>
            </select>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-gray-500">Loading conversations...</p>
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center">
              <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-2">
                {searchQuery ? 'No conversations match your search' : 'No saved conversations yet'}
              </p>
              <p className="text-sm text-gray-400">
                Start a conversation and it will be automatically saved here
              </p>
            </div>
          ) : (
            <div className="divide-y dark:divide-gray-700">
              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  onClick={() => handleSelectConversation(conversation)}
                  className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors ${
                    currentConversationId === conversation.id ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500' : ''
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 dark:text-white truncate flex items-center space-x-2">
                        <span>{conversation.title}</span>
                        {conversation.metadata?.isFavorite && (
                          <Star className="w-4 h-4 text-yellow-500 fill-current" />
                        )}
                      </h3>
                      
                      <div className="flex items-center space-x-4 mt-1 text-xs text-gray-500">
                        <div className="flex items-center space-x-1">
                          <Calendar className="w-3 h-3" />
                          <span>{formatDate(conversation.updatedAt)}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <MessageSquare className="w-3 h-3" />
                          <span>{conversation.metadata?.totalMessages || conversation.messages.length} messages</span>
                        </div>
                        {conversation.metadata?.totalCost > 0 && (
                          <span className="text-green-600">
                            ${conversation.metadata.totalCost.toFixed(4)}
                          </span>
                        )}
                        {conversation.metadata?.lastModel && (
                          <span className="text-blue-600 dark:text-blue-400">
                            {conversation.metadata.lastModel.split('/').pop()}
                          </span>
                        )}
                        
                        {/* Oracle Usage Indicators */}
                        {(() => {
                          const oracleUsage = getOracleUsage(conversation);
                          if (oracleUsage.hasEnrichment) {
                            return (
                              <div className="flex items-center space-x-1">
                                {oracleUsage.services.slice(0, 2).map((service, index) => {
                                  const OracleIcon = getOracleIcon(service);
                                  return (
                                    <div 
                                      key={service}
                                      className="flex items-center space-x-1 px-1.5 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded text-xs"
                                      title={`Oracle: ${formatOracleName(service)}`}
                                    >
                                      <OracleIcon className="w-2.5 h-2.5" />
                                      <span className="hidden sm:inline">{formatOracleName(service)}</span>
                                    </div>
                                  );
                                })}
                                {oracleUsage.services.length > 2 && (
                                  <span 
                                    className="text-purple-600 dark:text-purple-400 text-xs"
                                    title={`+${oracleUsage.services.length - 2} more oracles`}
                                  >
                                    +{oracleUsage.services.length - 2}
                                  </span>
                                )}
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </div>
                      
                      {/* Summary/Preview */}
                      {conversation.summary && (
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 truncate">
                          {conversation.summary}
                        </p>
                      )}
                    </div>
                    
                    {/* Actions */}
                    <div className="flex items-center space-x-1 ml-4">
                      <button
                        onClick={(e) => handleToggleFavorite(conversation.id, e)}
                        className={`p-1 rounded transition-colors ${
                          conversation.metadata?.isFavorite 
                            ? 'text-yellow-500 hover:text-yellow-600' 
                            : 'text-gray-400 hover:text-yellow-500'
                        }`}
                        title={conversation.metadata?.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                      >
                        <Star className={`w-4 h-4 ${conversation.metadata?.isFavorite ? 'fill-current' : ''}`} />
                      </button>
                      
                      <button
                        onClick={(e) => handleDeleteConversation(conversation.id, e)}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                        title="Delete conversation"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
          <div className="flex items-center justify-between">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {conversations.length > 0 && (
                <>
                  Showing {conversations.length} conversation{conversations.length !== 1 ? 's' : ''} • 
                  Total cost: ${totalCost.toFixed(4)}
                  {(() => {
                    const oracleEnriched = conversations.filter(conv => 
                      conv.metadata?.hasOracleEnrichment || getOracleUsage(conv).hasEnrichment
                    ).length;
                    if (oracleEnriched > 0) {
                      return (
                        <>
                          {' '}• <Zap className="w-3 h-3 inline text-purple-500" /> {oracleEnriched} oracle-enriched
                        </>
                      );
                    }
                    return null;
                  })()}
                </>
              )}
            </div>
            
            <div className="text-xs text-gray-400">
              Press ESC to close
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatHistory; 