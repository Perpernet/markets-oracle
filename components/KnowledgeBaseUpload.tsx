// 📤 Knowledge Base Upload Component
// Platform AI Agents - Document Upload Interface

import React, { useState, useCallback } from 'react';
import { Upload, FileText, X, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { DocumentUploadResponse, DocumentStatus } from '../types/knowledgeBase';

interface KnowledgeBaseUploadProps {
  onUploadComplete?: (documentId: string) => void;
  onUploadError?: (error: string) => void;
  className?: string;
}

interface UploadedFile {
  id: string;
  file: File;
  status: DocumentStatus;
  progress: number;
  message?: string;
  error?: string;
  documentId?: string;
}

/**
 * Knowledge Base Upload Component
 * Platform AI Agents - Drag & Drop File Upload
 */
export default function KnowledgeBaseUpload({
  onUploadComplete,
  onUploadError,
  className = ''
}: KnowledgeBaseUploadProps) {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  /**
   * Handle file selection
   */
  const handleFileSelect = useCallback((files: FileList | null) => {
    if (!files) return;
    
    const newFiles: UploadedFile[] = Array.from(files).map(file => ({
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      file,
      status: 'uploading' as DocumentStatus,
      progress: 0
    }));

    setUploadedFiles(prev => [...prev, ...newFiles]);
    uploadFiles(newFiles);
  }, []);

  /**
   * Handle drag and drop events
   */
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  }, [handleFileSelect]);

  /**
   * Upload files to knowledge base
   */
  const uploadFiles = async (files: UploadedFile[]) => {
    setIsUploading(true);

    for (const fileInfo of files) {
      try {
        // Update status to uploading
        updateFileStatus(fileInfo.id, 'uploading', 0, 'Uploading file...');

        // Upload file
        const response = await uploadFile(fileInfo.file);

        if (response.success) {
          // Update status to processing
          updateFileStatus(
            fileInfo.id, 
            'processing', 
            100, 
            'File uploaded, processing...',
            undefined,
            response.documentId
          );

          // Notify parent component
          if (onUploadComplete && response.documentId) {
            onUploadComplete(response.documentId);
          }
        } else {
          // Handle upload error
          updateFileStatus(
            fileInfo.id, 
            'error', 
            0, 
            'Upload failed',
            response.error || 'Unknown error'
          );

          if (onUploadError) {
            onUploadError(response.error || 'Upload failed');
          }
        }
      } catch (error) {
        console.error('Upload error:', error);
        
        updateFileStatus(
          fileInfo.id, 
          'error', 
          0, 
          'Upload failed',
          error instanceof Error ? error.message : 'Unknown error'
        );

        if (onUploadError) {
          onUploadError(error instanceof Error ? error.message : 'Upload failed');
        }
      }
    }

    setIsUploading(false);
  };

  /**
   * Upload single file using localStorage
   */
  const uploadFile = async (file: File): Promise<DocumentUploadResponse> => {
    try {
      // Import localStorage manager
      const { localStorageManager } = await import('../utils/knowledgeBase/localStorageManager');
      
      // Validate file
      const validation = localStorageManager.validateFile(file, 'demo-user');
      if (!validation.isValid) {
        return {
          success: false,
          status: 'error',
          message: 'File validation failed',
          error: validation.errors.join(', ')
        };
      }

      // Extract content based on file type
      let content = '';
      
      if (file.type === 'text/plain' || file.type === 'text/markdown') {
        content = await file.text();
      } else if (file.type === 'application/pdf') {
        // For PDF, we'll need to process it
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        
        // Import PDF processor
        const { enhancedPDFProcessor } = await import('../utils/enhancedPDFProcessor');
        const result = await enhancedPDFProcessor.processPDF(buffer);
        content = result.text || '';
      } else {
        throw new Error(`Unsupported file type: ${file.type}`);
      }

      // Create document in localStorage
      const document = await localStorageManager.createDocument(
        'demo-user',
        file.name,
        file.type,
        file.size,
        content
      );

      // Process chunks asynchronously
      processDocumentChunks(document.id, content).catch(error => {
        console.error(`❌ Error processing chunks for document ${document.id}:`, error);
        localStorageManager.updateDocumentStatus(document.id, 'demo-user', 'error', error.message);
      });

      return {
        success: true,
        documentId: document.id,
        status: 'processing',
        message: 'Document uploaded successfully and is being processed'
      };

    } catch (error) {
      console.error('Upload error:', error);
      return {
        success: false,
        status: 'error',
        message: 'Upload failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  };

  /**
   * Process document chunks asynchronously
   */
  const processDocumentChunks = async (documentId: string, content: string): Promise<void> => {
    try {
      const { localStorageManager } = await import('../utils/knowledgeBase/localStorageManager');
      const { createDocumentChunks } = await import('../utils/knowledgeBase/chunkingStrategy');
      
      // Create chunks
      const chunks = await createDocumentChunks(content, documentId);
      
      // Add chunks to document
      await localStorageManager.addDocumentChunks(documentId, 'demo-user', chunks);
      
      console.log(`✅ Document chunks processed: ${documentId} (${chunks.length} chunks)`);
    } catch (error) {
      console.error(`❌ Chunk processing error for ${documentId}:`, error);
      throw error;
    }
  };

  /**
   * Update file status
   */
  const updateFileStatus = (
    fileId: string, 
    status: DocumentStatus, 
    progress: number, 
    message?: string, 
    error?: string,
    documentId?: string
  ) => {
    setUploadedFiles(prev => 
      prev.map(file => 
        file.id === fileId 
          ? { ...file, status, progress, message, error, documentId }
          : file
      )
    );
  };

  /**
   * Remove file from list
   */
  const removeFile = (fileId: string) => {
    setUploadedFiles(prev => prev.filter(file => file.id !== fileId));
  };

  /**
   * Get status icon
   */
  const getStatusIcon = (status: DocumentStatus) => {
    switch (status) {
      case 'uploading':
      case 'processing':
        return <Loader2 className="w-4 h-4 animate-spin text-blue-500" />;
      case 'indexed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <FileText className="w-4 h-4 text-gray-500" />;
    }
  };

  /**
   * Get status color
   */
  const getStatusColor = (status: DocumentStatus) => {
    switch (status) {
      case 'uploading':
      case 'processing':
        return 'text-blue-600';
      case 'indexed':
        return 'text-green-600';
      case 'error':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Upload Area */}
      <div
        className={`
          border-2 border-dashed rounded-lg p-6 text-center transition-colors
          ${isDragOver 
            ? 'border-purple-400 bg-purple-50 dark:bg-purple-900/20' 
            : 'border-gray-300 dark:border-gray-600 hover:border-purple-400 dark:hover:border-purple-400'
          }
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
          Drop files here or click to upload
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-500 mb-4">
          PDF, TXT, DOCX files supported (max 50MB)
        </p>
        
        <input
          type="file"
          multiple
          accept=".pdf,.txt,.md,.docx"
          onChange={(e) => handleFileSelect(e.target.files)}
          className="hidden"
          id="knowledge-base-upload"
          disabled={isUploading}
        />
        
        <label
          htmlFor="knowledge-base-upload"
          className={`
            inline-flex items-center px-4 py-2 rounded-md text-sm font-medium cursor-pointer
            ${isUploading
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-purple-600 text-white hover:bg-purple-700'
            }
          `}
        >
          {isUploading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Uploading...
            </>
          ) : (
            'Choose Files'
          )}
        </label>
      </div>

      {/* Uploaded Files List */}
      {uploadedFiles.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Uploaded Files ({uploadedFiles.length})
          </h4>
          
          {uploadedFiles.map((fileInfo) => (
            <div
              key={fileInfo.id}
              className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600"
            >
              <div className="flex items-center space-x-3 flex-1 min-w-0">
                {getStatusIcon(fileInfo.status)}
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {fileInfo.file.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {(fileInfo.file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                  {fileInfo.message && (
                    <p className={`text-xs ${getStatusColor(fileInfo.status)}`}>
                      {fileInfo.message}
                    </p>
                  )}
                  {fileInfo.error && (
                    <p className="text-xs text-red-600">
                      {fileInfo.error}
                    </p>
                  )}
                </div>
              </div>

              {/* Progress Bar */}
              {(fileInfo.status === 'uploading' || fileInfo.status === 'processing') && (
                <div className="w-20 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${fileInfo.progress}%` }}
                  />
                </div>
              )}

              {/* Remove Button */}
              <button
                onClick={() => removeFile(fileInfo.id)}
                className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors"
                disabled={fileInfo.status === 'uploading' || fileInfo.status === 'processing'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Info Text */}
      <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
        <p className="text-xs text-blue-700 dark:text-blue-300">
          💡 Platform AI Agents will automatically use your uploaded documents to provide more relevant and informed responses.
        </p>
      </div>
    </div>
  );
} 