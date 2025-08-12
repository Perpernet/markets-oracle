// 📚 Knowledge Base Documents Component
// Platform AI Agents - Document Management Interface

import React, { useState, useEffect } from 'react';
import { dynamicConfig } from '../utils/config/dynamicConfig';
import { FileText, Trash2, Search, Eye, Download, AlertCircle, CheckCircle, Loader2, Trash } from 'lucide-react';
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
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Storage cap controls need to be declared before any conditional returns to keep hooks stable
  const [kbMaxBytes, setKbMaxBytes] = useState<number>(50 * 1024 * 1024);
  const [defaultKbMaxBytes, setDefaultKbMaxBytes] = useState<number>(50 * 1024 * 1024);
  const [kbMaxMbInput, setKbMaxMbInput] = useState<string>('50');

  // Load default storage cap from dynamic config/localStorage
  useEffect(() => {
    let mounted = true;
    dynamicConfig
      .getConfiguration()
      .then(cfg => {
        if (!mounted) return;
        const envOverride = process.env.NEXT_PUBLIC_KB_MAX_BYTES ? Number(process.env.NEXT_PUBLIC_KB_MAX_BYTES) : NaN;
        const fromConfig = cfg.system.storage?.knowledgeBaseMaxBytes;
        const baseVal = (Number.isFinite(envOverride) && envOverride > 0)
          ? envOverride
          : (typeof fromConfig === 'number' && fromConfig > 0 ? fromConfig : 50 * 1024 * 1024);

        setDefaultKbMaxBytes(baseVal);

        let chosen = baseVal;
        if (typeof window !== 'undefined') {
          const stored = localStorage.getItem('oraicle-kb-max-bytes');
          const parsedStored = stored ? Number(stored) : NaN;
          if (Number.isFinite(parsedStored) && parsedStored > 0) {
            chosen = parsedStored;
          }
        }

        setKbMaxBytes(chosen);
        setKbMaxMbInput(String(Math.max(1, Math.round(chosen / (1024 * 1024)))));
      })
      .catch(() => {
        // keep fallback
      });
    return () => {
      mounted = false;
    };
  }, []);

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
      
      // Call the delete API
      const response = await fetch('/api/knowledge-base/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-service-mode': 'custom-agents',
          'x-user-id': userId
        },
        body: JSON.stringify({
          documentIds: selectedDocuments
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Documents deleted successfully:', result);
        
        // Reload documents to get updated state
        await loadDocuments();
        setSelectedDocuments([]);
        setShowDeleteConfirm(false);
      } else {
        console.error('❌ Failed to delete documents:', response.status);
      }
    } catch (error) {
      console.error('Failed to delete documents:', error);
    }
  };

  /**
   * Delete all documents
   */
  const deleteAllDocuments = async () => {
    try {
      console.log('🗑️ Deleting all documents');
      
      // Call the delete API
      const response = await fetch('/api/knowledge-base/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-service-mode': 'custom-agents',
          'x-user-id': userId
        },
        body: JSON.stringify({
          deleteAll: true
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('✅ All documents deleted successfully:', result);
        
        // Reload documents to get updated state
        await loadDocuments();
        setSelectedDocuments([]);
        setShowDeleteConfirm(false);
      } else {
        console.error('❌ Failed to delete all documents:', response.status);
      }
    } catch (error) {
      console.error('Failed to delete all documents:', error);
    }
  };

  /**
   * Select all documents
   */
  const selectAllDocuments = () => {
    const allDocumentIds = filteredDocuments.map(doc => doc.id);
    setSelectedDocuments(allDocumentIds);
  };

  /**
   * Deselect all documents
   */
  const deselectAllDocuments = () => {
    setSelectedDocuments([]);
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

  // moved to top to preserve hook order

  const applyKbMaxFromInput = () => {
    const valueMb = Number(kbMaxMbInput);
    if (!Number.isFinite(valueMb) || valueMb <= 0) return;
    const bytes = Math.round(valueMb * 1024 * 1024);
    setKbMaxBytes(bytes);
    if (typeof window !== 'undefined') {
      localStorage.setItem('oraicle-kb-max-bytes', String(bytes));
    }
  };

  const resetKbMaxToDefault = () => {
    setKbMaxBytes(defaultKbMaxBytes);
    setKbMaxMbInput(String(Math.max(1, Math.round(defaultKbMaxBytes / (1024 * 1024)))));
    if (typeof window !== 'undefined') {
      localStorage.removeItem('oraicle-kb-max-bytes');
    }
  };

  const storageUsedPercent = stats
    ? Math.min((stats.totalSize / kbMaxBytes) * 100, 100)
    : 0;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header */}
      <div className="flex flex-col space-y-3">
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
        </div>

        {/* Action Buttons - Industry Standard Layout */}
        {documents.length > 0 && (
          <div className="flex flex-col space-y-2 bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
            {/* Top Row: Selection Controls */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {/* Select All / Deselect All */}
                {filteredDocuments.length > 0 && (
                  <button
                    onClick={selectedDocuments.length === filteredDocuments.length ? deselectAllDocuments : selectAllDocuments}
                    className="text-xs text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                  >
                    {selectedDocuments.length === filteredDocuments.length ? 'Deselect All' : `Select All (${filteredDocuments.length})`}
                  </button>
                )}

                {/* Selection Info - Only show when documents are selected */}
                {selectedDocuments.length > 0 && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {selectedDocuments.length} of {filteredDocuments.length} selected
                  </span>
                )}
              </div>

              {/* Delete All - Only show when no documents are selected AND there are many documents */}
              {selectedDocuments.length === 0 && documents.length > 5 && (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="flex items-center px-2 py-1 text-xs font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 dark:text-red-400 dark:hover:text-red-300 rounded transition-all duration-200 border border-red-200 dark:border-red-800 hover:border-red-300 dark:hover:border-red-700"
                >
                  <Trash className="w-3 h-3 mr-1" />
                  Delete All
                </button>
              )}
            </div>

            {/* Bottom Row: Delete Selected - Only show when documents are selected */}
            {selectedDocuments.length > 0 && (
              <div className="flex justify-end pt-2 border-t border-gray-200 dark:border-gray-600">
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="flex items-center px-3 py-1.5 text-xs font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 dark:text-red-400 dark:hover:text-red-300 rounded-md transition-all duration-200 border border-red-200 dark:border-red-800 hover:border-red-300 dark:hover:border-red-700"
                >
                  <Trash2 className="w-3 h-3 mr-1.5" />
                  {selectedDocuments.length === 1 ? 'Delete Document' : `Delete Selected (${selectedDocuments.length})`}
                </button>
              </div>
            )}
          </div>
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

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 border border-gray-200 dark:border-gray-600">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0">
                <AlertCircle className="w-6 h-6 text-red-500" />
              </div>
              <div className="ml-3">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                  {selectedDocuments.length > 0 ? 'Confirm Document Deletion' : 'Confirm Bulk Deletion'}
                </h3>
              </div>
            </div>
            
            <div className="mb-6">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {selectedDocuments.length > 0 
                  ? selectedDocuments.length === 1
                    ? 'Are you sure you want to delete this document? This action cannot be undone.'
                    : `Are you sure you want to delete ${selectedDocuments.length} selected documents? This action cannot be undone.`
                  : `Are you sure you want to delete all ${documents.length} documents? This action cannot be undone.`
                }
              </p>
            </div>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-md transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={selectedDocuments.length > 0 ? deleteSelectedDocuments : deleteAllDocuments}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors"
              >
                {selectedDocuments.length > 0 ? 'Delete' : 'Delete All'}
              </button>
            </div>
          </div>
        </div>
      )}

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
                title={`Select document ${document.filename}`}
                aria-label={`Select document ${document.filename}`}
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
              {formatFileSize(stats.totalSize)} / {formatFileSize(kbMaxBytes)}
            </span>
          </div>
          <div className="mt-2 w-full">
            <progress
              className="kb-storage-progress"
              value={storageUsedPercent}
              max={100}
              aria-label="Storage usage"
            />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <label htmlFor="kb-max-mb" className="text-xs text-gray-600 dark:text-gray-400">Cap (MB)</label>
            <input
              id="kb-max-mb"
              type="number"
              min={1}
              step={1}
              value={kbMaxMbInput}
              onChange={(e) => setKbMaxMbInput(e.target.value)}
              className="w-20 px-2 py-1 text-xs border border-gray-200 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
            <button
              onClick={applyKbMaxFromInput}
              className="px-2 py-1 text-xs font-medium bg-purple-600 hover:bg-purple-700 text-white rounded"
            >
              Save
            </button>
            <button
              onClick={resetKbMaxToDefault}
              className="px-2 py-1 text-xs font-medium bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded"
            >
              Reset
            </button>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Local storage • GDPR compliant • Zero data retention
          </p>
        </div>
      )}
    </div>
  );
} 