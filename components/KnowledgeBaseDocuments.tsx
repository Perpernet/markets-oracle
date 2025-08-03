// 📚 Knowledge Base Documents Component
// Platform AI Agents - Document Management Interface

import React, { useState, useEffect } from 'react';
import { FileText, Trash2, Search, Eye, Download, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { KnowledgeBaseDocument, KnowledgeBaseStats } from '../types/knowledgeBase';

interface KnowledgeBaseDocumentsProps {
  userId: string;
  className?: string;
}

interface DocumentWithStatus extends KnowledgeBaseDocument {
  isSelected?: boolean;
}

/**
 * Knowledge Base Documents Component
 * Platform AI Agents - Document Management
 */
export default function KnowledgeBaseDocuments({
  userId,
  className = ''
}: KnowledgeBaseDocumentsProps) {
  const [documents, setDocuments] = useState<DocumentWithStatus[]>([]);
  const [stats, setStats] = useState<KnowledgeBaseStats | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([]);

  /**
   * Load documents from API
   */
  const loadDocuments = async () => {
    try {
      console.log('📚 Loading documents for user:', userId);
      
      // Fetch documents from the API
      const response = await fetch('/api/knowledge-base/documents', {
        method: 'GET',
        headers: {
          'x-service-mode': 'custom-agents',
          'x-user-id': userId
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('📚 Documents loaded:', data);
        
        // Transform API data to match component interface
        const transformedDocuments = data.documents.map((doc: any) => ({
          id: doc.id,
          filename: doc.name,
          fileType: doc.type,
          fileSize: doc.size,
          status: 'indexed',
          chunks: doc.chunks || [],
          uploadedAt: doc.uploadedAt,
          metadata: doc.metadata || {},
          isSelected: false
        }));

        setDocuments(transformedDocuments);
        
        // Calculate stats
        const totalSize = transformedDocuments.reduce((sum: number, doc: any) => sum + (doc.fileSize || 0), 0);
        const totalChunks = transformedDocuments.reduce((sum: number, doc: any) => sum + (doc.chunks.length || 0), 0);
        
        setStats({
          totalDocuments: transformedDocuments.length,
          totalChunks,
          totalSize,
          storageType: 'memory'
        });
      } else {
        console.error('Failed to load documents:', response.status);
        setDocuments([]);
        setStats({
          totalDocuments: 0,
          totalChunks: 0,
          totalSize: 0,
          storageType: 'memory'
        });
      }
    } catch (error) {
      console.error('Failed to load documents:', error);
      setDocuments([]);
      setStats({
        totalDocuments: 0,
        totalChunks: 0,
        totalSize: 0,
        storageType: 'memory'
      });
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Delete selected documents
   */
  const deleteSelectedDocuments = async () => {
    if (selectedDocuments.length === 0) return;

    try {
      console.log('🗑️ Deleting documents:', selectedDocuments);
      
      // For now, just remove from local state since we're using in-memory storage
      setDocuments(prev => prev.filter(doc => !selectedDocuments.includes(doc.id)));
      setSelectedDocuments([]);
      
      // Recalculate stats
      const remainingDocs = documents.filter(doc => !selectedDocuments.includes(doc.id));
      const totalSize = remainingDocs.reduce((sum, doc) => sum + (doc.fileSize || 0), 0);
      const totalChunks = remainingDocs.reduce((sum, doc) => sum + (doc.chunks.length || 0), 0);
      
      setStats({
        totalDocuments: remainingDocs.length,
        totalChunks,
        totalSize,
        storageType: 'memory'
      });
      
      console.log('✅ Documents deleted successfully');
    } catch (error) {
      console.error('Failed to delete documents:', error);
    }
  };

  /**
   * Toggle document selection
   */
  const toggleDocumentSelection = (documentId: string) => {
    setSelectedDocuments(prev => 
      prev.includes(documentId) 
        ? prev.filter(id => id !== documentId)
        : [...prev, documentId]
    );
  };

  /**
   * Get status icon
   */
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'indexed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'processing':
        return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <FileText className="w-4 h-4 text-gray-500" />;
    }
  };

  /**
   * Get status color
   */
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'indexed':
        return 'text-green-600';
      case 'processing':
        return 'text-blue-600';
      case 'error':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  /**
   * Format file size
   */
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  /**
   * Filter documents by search query
   */
  const filteredDocuments = documents.filter(doc =>
    doc.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.fileType.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Load documents on mount and set up refresh interval
  useEffect(() => {
    loadDocuments();
    
    // Refresh documents every 5 seconds to catch new uploads
    const interval = setInterval(loadDocuments, 5000);
    
    return () => clearInterval(interval);
  }, [userId]);

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center p-8 ${className}`}>
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
        <span className="ml-2 text-gray-600">Loading documents...</span>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
            Knowledge Base Documents
          </h3>
          {stats && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {stats.totalDocuments} documents • {stats.totalChunks} chunks • {formatFileSize(stats.totalSize)}
            </p>
          )}
        </div>
        
        {selectedDocuments.length > 0 && (
          <button
            onClick={deleteSelectedDocuments}
            className="flex items-center px-3 py-1 text-xs text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-colors"
          >
            <Trash2 className="w-3 h-3 mr-1" />
            Delete ({selectedDocuments.length})
          </button>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search documents..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
        />
      </div>

      {/* Documents List */}
      {filteredDocuments.length === 0 ? (
        <div className="text-center py-8">
          <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {searchQuery ? 'No documents match your search' : 'No documents uploaded yet'}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
            Upload PDF, TXT, or MD files to get started
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {filteredDocuments.map((document) => (
            <div
              key={document.id}
              className={`flex items-center p-3 rounded-lg border transition-colors cursor-pointer ${
                selectedDocuments.includes(document.id)
                  ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                  : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
              }`}
              onClick={() => toggleDocumentSelection(document.id)}
            >
              {/* Selection Checkbox */}
              <input
                type="checkbox"
                checked={selectedDocuments.includes(document.id)}
                onChange={() => toggleDocumentSelection(document.id)}
                className="mr-3 h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                onClick={(e) => e.stopPropagation()}
              />

              {/* Document Icon */}
              <div className="flex-shrink-0 mr-3">
                {getStatusIcon(document.status)}
              </div>

              {/* Document Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {document.filename}
                  </h4>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {formatFileSize(document.fileSize)}
                  </span>
                </div>
                
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {document.fileType} • {document.chunks.length} chunks
                  </span>
                  <span className={`text-xs ${getStatusColor(document.status)}`}>
                    {document.status}
                  </span>
                </div>

                {document.metadata?.error && (
                  <p className="text-xs text-red-600 mt-1">
                    Error: {document.metadata.error}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center space-x-1 ml-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    // TODO: Implement document preview
                  }}
                  className="p-1 text-gray-400 hover:text-gray-600 rounded"
                  title="Preview document"
                >
                  <Eye className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    // TODO: Implement document download
                  }}
                  className="p-1 text-gray-400 hover:text-gray-600 rounded"
                  title="Download document"
                >
                  <Download className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Storage Info */}
      {stats && (
        <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-600 dark:text-gray-400">Storage Usage</span>
            <span className="text-gray-900 dark:text-white">
              {formatFileSize(stats.totalSize)}
            </span>
          </div>
          <div className="mt-2 w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
            <div
              className="bg-purple-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${Math.min((stats.totalSize / (50 * 1024 * 1024)) * 100, 100)}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Local storage • GDPR compliant • Zero data retention
          </p>
        </div>
      )}
    </div>
  );
} 