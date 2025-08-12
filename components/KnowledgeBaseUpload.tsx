// 📤 Knowledge Base Upload Component
// Platform AI Agents - Document Upload Interface

import React, { useState, useCallback } from 'react';
import { Upload, FileText, X, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { DocumentUploadResponse, DocumentStatus } from '../types/knowledgeBase';
// Using Tailwind-styled progress via Tailwind plugin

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
    
    const newFiles: UploadedFile[] = Array.from(files).map(file => {
      console.log('📁 File selected:', file.name, 'Size:', file.size, 'Type:', file.type);
      return {
        id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        file,
        status: 'uploading' as DocumentStatus,
        progress: 0,
        message: 'Starting upload...'
      };
    });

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
        console.log('🔄 Processing file:', fileInfo.id, fileInfo.file.name);
        
        // Update status to uploading
        updateFileStatus(fileInfo.id, 'uploading', 0, 'Uploading file...');
        console.log('📤 Status updated to uploading');

        // Upload file
        const response = await uploadFile(fileInfo.file);
        console.log('📥 Upload response received:', response);

        if (response.success) {
          console.log('✅ Upload successful, updating status to:', response.status);
          
          // Update status based on API response
          updateFileStatus(
            fileInfo.id, 
            response.status, // Use the status from API response
            100, // Always set to 100 when complete
            response.message || 'File processed successfully',
            undefined,
            response.documentId
          );

          // Notify parent component
          if (onUploadComplete && response.documentId) {
            onUploadComplete(response.documentId);
          }
        } else {
          console.log('❌ Upload failed, updating status to error');
          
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
        console.error('❌ Upload error:', error);
        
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
   * Upload single file
   */
  const uploadFile = async (file: File): Promise<DocumentUploadResponse> => {
    try {
      console.log('🚀 Starting file upload:', file.name, file.type, file.size);
      
      // Read file content
      let fileContent = '';
      if (file.type === 'text/plain' || file.type === 'text/markdown') {
        fileContent = await file.text();
      } else if (file.type === 'application/pdf') {
        // For PDF, convert to base64
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        fileContent = buffer.toString('base64');
      } else if (file.type === 'application/json' || file.name.endsWith('.json')) {
        // For JSON vector embedding files
        fileContent = await file.text();
      } else if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
        // For CSV vector embedding files
        fileContent = await file.text();
      } else {
        throw new Error(`Unsupported file type: ${file.type}`);
      }

      console.log('📄 File content read, length:', fileContent.length);

      // Prepare request body
      const requestBody = {
        file: {
          name: file.name,
          type: file.type,
          size: file.size,
          content: fileContent
        },
        metadata: JSON.stringify({
          title: file.name,
          description: `Uploaded ${file.name}`
        })
      };

      console.log('📤 Making API call to upload endpoint...');

      // Make API call to upload endpoint
      const response = await fetch('/api/knowledge-base/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-service-mode': 'custom-agents',
          'x-user-id': 'demo-user'
        },
        body: JSON.stringify(requestBody)
      });

      console.log('📥 API response status:', response.status, response.statusText);

      if (!response.ok) {
        const errorData = await response.json();
        console.error('❌ API error response:', errorData);
        throw new Error(errorData.message || `Upload failed: ${response.status}`);
      }

      const result = await response.json();
      console.log('✅ API success response:', result);
      
      return {
        success: result.success,
        documentId: result.documentId,
        status: result.status,
        message: result.message,
        error: result.error
      };

    } catch (error) {
      console.error('❌ Upload error:', error);
      return {
        success: false,
        status: 'error',
        message: 'Upload failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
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
    console.log(`🔄 Updating file ${fileId}: status=${status}, progress=${progress}, message="${message}"`);
    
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
        return <Loader2 className="w-4 h-4 animate-spin text-blue-500" />;
      case 'processing':
        return <Loader2 className="w-4 h-4 animate-spin text-yellow-500" />;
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
        return 'text-blue-600';
      case 'processing':
        return 'text-yellow-600';
      case 'indexed':
        return 'text-green-600';
      case 'error':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  /**
   * Get display message based on status
   */
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getDisplayMessage = (fileInfo: UploadedFile) => {
    if (fileInfo.error) {
      return fileInfo.error;
    }
    
    switch (fileInfo.status) {
      case 'uploading':
        return 'Uploading file...';
      case 'processing':
        return 'File uploaded, processing...';
      case 'indexed':
        return 'File uploaded and processed successfully';
      case 'error':
        return 'Upload failed';
      default:
        return fileInfo.message || 'Unknown status';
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
          PDF, TXT, DOCX, JSON (vector embeddings), CSV files supported (max 50MB)
        </p>
        
        <input
          type="file"
          multiple
          accept=".pdf,.txt,.md,.docx,.json,.csv"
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
                    {formatFileSize(fileInfo.file.size)}
                  </p>
                  <p className={`text-xs ${getStatusColor(fileInfo.status)}`}>
                    {getDisplayMessage(fileInfo)}
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              {(fileInfo.status === 'uploading' || fileInfo.status === 'processing') && (
                <div className="w-20">
                  <progress
                    className="tw-progress h-2 w-full"
                    value={fileInfo.progress}
                    max={100}
                    aria-label={`Upload progress for ${fileInfo.file.name}`}
                  />
                </div>
              )}

              {/* Remove Button */}
              <button
                onClick={() => removeFile(fileInfo.id)}
                className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors"
                disabled={fileInfo.status === 'uploading' || fileInfo.status === 'processing'}
                aria-label={`Remove ${fileInfo.file.name}`}
                title={`Remove ${fileInfo.file.name}`}
              >
                <X className="w-4 h-4" aria-hidden="true" />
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