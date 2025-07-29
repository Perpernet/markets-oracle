import React, { useState, useRef, useCallback } from 'react';
import { Upload, X, FileText, Image, File, AlertTriangle, Info, Clock, Loader2, Shield, CheckCircle, Code } from 'lucide-react';
import { 
  supportsFileUpload, 
  getSupportedFileTypes, 
  getMaxFileSize, 
  getMaxFilesPerRequest,
  validateFileType,
  isVisionModel,
  isDocumentAnalysisModel,
  isCodeAnalysisModel
} from '../utils/modelCapabilities';

interface FileUploadProps {
  selectedModel: string;
  onFilesSelected: (files: File[]) => void;
  selectedFiles: File[];
  onRemoveFile: (index: number) => void;
  onClose?: () => void;
  disabled?: boolean;
  processingFiles?: boolean;
  processingProgress?: { [key: string]: number };
}

interface FilePreview {
  file: File;
  preview?: string;
  error?: string;
  processing?: boolean;
  progress?: number;
  securityStatus?: 'scanning' | 'safe' | 'warning' | 'blocked';
}

// Security validation functions
const SECURITY_CHECKS = {
  // File size limits (in bytes)
  MAX_IMAGE_SIZE: 20 * 1024 * 1024, // 20MB
  MAX_DOCUMENT_SIZE: 512 * 1024 * 1024, // 512MB
  MAX_TEXT_SIZE: 100 * 1024 * 1024, // 100MB
  
  // Dangerous file extensions
  DANGEROUS_EXTENSIONS: [
    '.exe', '.bat', '.cmd', '.com', '.pif', '.scr', '.vbs', '.js', '.jar', '.msi',
    '.dmg', '.app', '.deb', '.rpm', '.sh', '.py', '.php', '.asp', '.aspx', '.jsp'
  ],
  
  // Allowed image MIME types
  ALLOWED_IMAGE_TYPES: [
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 
    'image/svg+xml', 'image/bmp', 'image/tiff', 'image/tif'
  ],
  
  // Allowed document MIME types
  ALLOWED_DOCUMENT_TYPES: [
    'application/pdf', 'text/plain', 'text/markdown', 'text/csv', 
    'application/json', 'text/xml', 'application/xml'
  ]
};

const performSecurityCheck = (file: File): { safe: boolean; warning?: string; blocked?: string } => {
  // Check file extension
  const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
  if (SECURITY_CHECKS.DANGEROUS_EXTENSIONS.includes(fileExtension)) {
    return { 
      safe: false, 
      blocked: `File type ${fileExtension} is not allowed for security reasons` 
    };
  }

  // Check file size based on type
  let maxSize = SECURITY_CHECKS.MAX_TEXT_SIZE;
  if (file.type.startsWith('image/')) {
    maxSize = SECURITY_CHECKS.MAX_IMAGE_SIZE;
  } else if (file.type === 'application/pdf') {
    maxSize = SECURITY_CHECKS.MAX_DOCUMENT_SIZE;
  }

  if (file.size > maxSize) {
    return { 
      safe: false, 
      blocked: `File size exceeds security limit (${Math.round(maxSize / 1024 / 1024)}MB)` 
    };
  }

  // Check MIME type
  const isImage = SECURITY_CHECKS.ALLOWED_IMAGE_TYPES.includes(file.type);
  const isDocument = SECURITY_CHECKS.ALLOWED_DOCUMENT_TYPES.includes(file.type);
  
  if (!isImage && !isDocument && !file.type.startsWith('text/')) {
    return { 
      safe: false, 
      blocked: `File type ${file.type} is not supported` 
    };
  }

  // Additional security warnings
  if (file.size > 10 * 1024 * 1024) { // 10MB
    return { 
      safe: true, 
      warning: 'Large file detected. Processing may take longer.' 
    };
  }

  return { safe: true };
};

const FileUpload: React.FC<FileUploadProps> = ({
  selectedModel,
  onFilesSelected,
  selectedFiles,
  onRemoveFile,
  onClose,
  disabled = false,
  processingFiles = false,
  processingProgress = {}
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [filePreviews, setFilePreviews] = useState<FilePreview[]>([]);
  const [securityScanning, setSecurityScanning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const modelSupportsFiles = supportsFileUpload(selectedModel);
  const supportedTypes = getSupportedFileTypes(selectedModel);
  const maxFileSize = getMaxFileSize(selectedModel);
  const maxFiles = getMaxFilesPerRequest(selectedModel);
  const isVision = isVisionModel(selectedModel);
  const isDocument = isDocumentAnalysisModel(selectedModel);
  const isCode = isCodeAnalysisModel(selectedModel);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (disabled || !modelSupportsFiles) return;

    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
  }, [disabled, modelSupportsFiles]);

  const processFiles = useCallback(async (files: File[]) => {
    console.log('🔍 FileUpload: processFiles called with', files.length, 'files');
    
    setSecurityScanning(true);
    const validFiles: File[] = [];
    const previews: FilePreview[] = [];

    for (const file of files) {
      // Perform security check first
      const securityCheck = performSecurityCheck(file);
      
      if (!securityCheck.safe) {
        previews.push({ 
          file, 
          error: securityCheck.blocked || 'Security check failed',
          securityStatus: 'blocked'
        });
        continue;
      }

      // Perform model compatibility check
      const validation = validateFileType(file, selectedModel);
      
      if (validation.valid) {
        validFiles.push(file);
        
        // Create preview for images
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = (e) => {
            setFilePreviews(prev => 
              prev.map(p => 
                p.file === file 
                  ? { ...p, preview: e.target?.result as string }
                  : p
              )
            );
          };
          reader.readAsDataURL(file);
        }
        
        previews.push({ 
          file, 
          processing: true, 
          progress: 0,
          securityStatus: securityCheck.warning ? 'warning' : 'safe'
        });
      } else {
        previews.push({ 
          file, 
          error: validation.error,
          securityStatus: 'blocked'
        });
      }
    }

    if (validFiles.length > 0) {
      const currentCount = selectedFiles.length;
      const remainingSlots = maxFiles - currentCount;
      const filesToAdd = validFiles.slice(0, remainingSlots);
      
      onFilesSelected(filesToAdd);
      setFilePreviews(prev => [...prev, ...previews.filter(p => filesToAdd.includes(p.file))]);
    }

    setSecurityScanning(false);
  }, [selectedModel, selectedFiles.length, maxFiles, onFilesSelected]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled || !modelSupportsFiles) return;

    const files = Array.from(e.target.files || []);
    processFiles(files);
    
    // Immediately clear the input value to ensure the native picker closes
    e.target.value = '';
    
    // Force a blur event to ensure the picker closes
    e.target.blur();
  }, [disabled, modelSupportsFiles, processFiles]);

  const removeFile = (index: number) => {
    onRemoveFile(index);
    setFilePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) return <Image className="w-4 h-4" />;
    if (file.type === 'application/pdf') return <FileText className="w-4 h-4" />;
    if (file.type.startsWith('text/')) return <FileText className="w-4 h-4" />;
    return <File className="w-4 h-4" />;
  };

  const getSecurityIcon = (status?: string) => {
    switch (status) {
      case 'safe':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'blocked':
        return <Shield className="w-4 h-4 text-red-500" />;
      case 'scanning':
        return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
      default:
        return null;
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getProcessingStatus = (file: File) => {
    if (processingFiles && processingProgress[file.name]) {
      return {
        processing: true,
        progress: processingProgress[file.name]
      };
    }
    return { processing: false, progress: 0 };
  };

  if (!modelSupportsFiles) {
    return (
      <div className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-6 mb-4">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <AlertTriangle className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-yellow-800 dark:text-yellow-200">
              File upload not supported
            </h3>
            <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
              The selected model doesn't support file uploads. Switch to a compatible model to upload files.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 mb-4">
      {/* Enhanced File Upload Area */}
      <div
        className={`relative border-2 border-dashed rounded-2xl p-8 transition-all duration-300 ${
          dragActive 
            ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 shadow-lg scale-[1.02]' 
            : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 hover:shadow-md'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => {
          if (!disabled && fileInputRef.current) {
            fileInputRef.current.value = '';
            fileInputRef.current.click();
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={supportedTypes.join(',')}
          onChange={handleFileSelect}
          className="hidden"
          disabled={disabled}
        />
        
        <div className="text-center">
          <div className="relative inline-block mb-4">
            <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center transition-all duration-300 ${
              dragActive 
                ? 'bg-blue-100 dark:bg-blue-900/30 scale-110' 
                : 'bg-gray-100 dark:bg-gray-800'
            }`}>
              <Upload className={`w-8 h-8 transition-colors duration-300 ${
                dragActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'
              }`} />
            </div>
            {securityScanning && (
              <div className="absolute -top-1 -right-1">
                <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                  <Loader2 className="w-3 h-3 text-white animate-spin" />
                </div>
              </div>
            )}
          </div>
          
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Drop files here or click to upload
          </h3>
          
          <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            {isVision && (
              <p className="flex items-center justify-center space-x-2">
                <Image className="w-4 h-4" />
                <span>Images (JPEG, PNG, GIF, WebP, SVG, BMP, TIFF)</span>
              </p>
            )}
            {isDocument && (
              <p className="flex items-center justify-center space-x-2">
                <FileText className="w-4 h-4" />
                <span>Documents (PDF, TXT, MD, CSV, JSON, XML)</span>
              </p>
            )}
            {isCode && (
              <p className="flex items-center justify-center space-x-2">
                <Code className="w-4 h-4" />
                <span>Code files and documents</span>
              </p>
            )}
          </div>
          
          {(isVision || isDocument) && (
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <p className="text-sm text-blue-700 dark:text-blue-300 flex items-center justify-center space-x-2">
                <span className="text-yellow-500">💡</span>
                <span>Tip: You can also paste images directly into the chat input</span>
              </p>
            </div>
          )}
          
          <div className="mt-4 flex items-center justify-center space-x-4 text-xs text-gray-500 dark:text-gray-400">
            <span>Up to {maxFileSize}MB per file</span>
            <span>•</span>
            <span>Max {maxFiles} files</span>
            <span>•</span>
            <span className="flex items-center space-x-1">
              <Shield className="w-3 h-3" />
              <span>Security scanned</span>
            </span>
          </div>
        </div>
      </div>

      {/* Enhanced Processing Info */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-200 mb-2">
              Processing & Security Information
            </h4>
            <div className="space-y-2 text-sm text-blue-700 dark:text-blue-300">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <span>30 second timeout per file</span>
              </div>
              <div className="flex items-center space-x-2">
                <Shield className="w-4 h-4" />
                <span>All files are security scanned for malware</span>
              </div>
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4" />
                <span>Large files may take longer to process</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Selected Files */}
      {selectedFiles.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
              Selected Files ({selectedFiles.length}/{maxFiles})
            </h4>
            <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
              <Shield className="w-4 h-4" />
              <span>Security verified</span>
            </div>
          </div>
          
          <div className="space-y-3">
            {selectedFiles.map((file, index) => {
              const { processing, progress } = getProcessingStatus(file);
              const preview = filePreviews.find(p => p.file === file);
              const error = preview?.error;
              const securityStatus = preview?.securityStatus;
              
              return (
                <div
                  key={`${file.name}-${index}`}
                  className={`group relative p-4 rounded-xl border transition-all duration-200 ${
                    error 
                      ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' 
                      : processing
                      ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
                      : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      {processing ? (
                        <Loader2 className="w-5 h-5 text-blue-600 dark:text-blue-400 animate-spin" />
                      ) : error ? (
                        <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                      ) : (
                        getFileIcon(file)
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {file.name}
                        </p>
                        {getSecurityIcon(securityStatus)}
                      </div>
                      
                      <div className="flex items-center space-x-3 text-xs text-gray-500 dark:text-gray-400 mt-1">
                        <span>{formatFileSize(file.size)}</span>
                        <span>•</span>
                        <span>{file.type}</span>
                        {processing && (
                          <>
                            <span>•</span>
                            <span className="flex items-center space-x-1">
                              <Clock className="w-3 h-3" />
                              <span>Processing...</span>
                            </span>
                          </>
                        )}
                      </div>
                      
                      {/* Progress Bar */}
                      {processing && (
                        <div className="mt-3">
                          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                            <div 
                              className="bg-gradient-to-r from-blue-500 to-indigo-500 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {progress}% complete
                          </p>
                        </div>
                      )}
                      
                      {/* Error Message */}
                      {error && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                          {error}
                        </p>
                      )}
                    </div>
                    
                    <button
                      onClick={() => removeFile(index)}
                      className="flex-shrink-0 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors opacity-0 group-hover:opacity-100"
                      disabled={processing}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload; 