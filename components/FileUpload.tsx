import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Upload, X, FileText, Image, File, AlertTriangle, CheckCircle, Info, Clock, Loader2 } from 'lucide-react';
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
}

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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isFilePickerOpen, setIsFilePickerOpen] = useState(false);
  const autoCloseTimeoutRef = useRef<NodeJS.Timeout | null>(null);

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

  const processFiles = useCallback((files: File[]) => {
    console.log('🔍 FileUpload: processFiles called with', files.length, 'files');
    console.log('🔍 Files:', files.map(f => ({ name: f.name, type: f.type, size: f.size })));
    
    const validFiles: File[] = [];
    const previews: FilePreview[] = [];

    files.forEach(file => {
      console.log('🔍 Validating file:', file.name, file.type, file.size);
      
      // Special debugging for PDF files
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        console.log('🔍 PDF file detected:', {
          name: file.name,
          type: file.type,
          size: file.size,
          sizeMB: (file.size / (1024 * 1024)).toFixed(2),
          maxSizeMB: maxFileSize,
          isUnderLimit: file.size <= maxFileSize * 1024 * 1024
        });
      }
      
      const validation = validateFileType(file, selectedModel);
      console.log('🔍 Validation result:', validation);
      
      if (validation.valid) {
        validFiles.push(file);
        console.log('✅ File validated successfully:', file.name);
        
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
        
        previews.push({ file, processing: true, progress: 0 });
      } else {
        console.log('❌ File validation failed:', file.name, validation.error);
        previews.push({ file, error: validation.error });
      }
    });

    console.log('🔍 Valid files found:', validFiles.length);
    console.log('🔍 Current selected files:', selectedFiles.length);
    console.log('🔍 Max files allowed:', maxFiles);

    if (validFiles.length > 0) {
      const currentCount = selectedFiles.length;
      const remainingSlots = maxFiles - currentCount;
      const filesToAdd = validFiles.slice(0, remainingSlots);
      
      console.log('🔍 Adding files:', filesToAdd.length, 'files');
      console.log('🔍 Files to add:', filesToAdd.map(f => f.name));
      
      onFilesSelected(filesToAdd);
      setFilePreviews(prev => [...prev, ...previews.filter(p => filesToAdd.includes(p.file))]);
    } else {
      console.log('❌ No valid files to add');
    }
  }, [selectedModel, selectedFiles.length, maxFiles, onFilesSelected, maxFileSize]);

  // Auto-close file picker if no files selected
  const handleFilePickerAutoClose = useCallback(() => {
    if (autoCloseTimeoutRef.current) {
      clearTimeout(autoCloseTimeoutRef.current);
    }
    
    // Set a timeout to auto-close if no files are selected
    autoCloseTimeoutRef.current = setTimeout(() => {
      setIsFilePickerOpen(false);
      console.log('🔍 FileUpload: Auto-closing file picker - no files selected');
      // Call parent's onClose callback if provided
      if (onClose) {
        onClose();
      }
    }, 100); // Short delay to allow file selection to complete
  }, [onClose]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (autoCloseTimeoutRef.current) {
        clearTimeout(autoCloseTimeoutRef.current);
      }
    };
  }, []);

  // Handle click outside and keyboard events to close file picker
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isFilePickerOpen && fileInputRef.current && !fileInputRef.current.contains(event.target as Node)) {
        console.log('🔍 FileUpload: Click outside detected - closing file picker');
        setIsFilePickerOpen(false);
        if (autoCloseTimeoutRef.current) {
          clearTimeout(autoCloseTimeoutRef.current);
          autoCloseTimeoutRef.current = null;
        }
        // Call parent's onClose callback if provided
        if (onClose) {
          onClose();
        }
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isFilePickerOpen && event.key === 'Escape') {
        console.log('🔍 FileUpload: Escape key pressed - closing file picker');
        setIsFilePickerOpen(false);
        if (autoCloseTimeoutRef.current) {
          clearTimeout(autoCloseTimeoutRef.current);
          autoCloseTimeoutRef.current = null;
        }
        // Call parent's onClose callback if provided
        if (onClose) {
          onClose();
        }
      }
    };

    if (isFilePickerOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isFilePickerOpen]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    console.log('🔍 FileUpload: handleFileSelect called');
    console.log('🔍 Event target files:', e.target.files);
    console.log('🔍 Disabled:', disabled);
    console.log('🔍 Model supports files:', modelSupportsFiles);
    
    if (disabled || !modelSupportsFiles) {
      console.log('❌ File selection blocked - disabled or model not supported');
      return;
    }

    const files = Array.from(e.target.files || []);
    console.log('🔍 Files from input:', files.length);
    
    // Clear auto-close timeout since files were selected
    if (autoCloseTimeoutRef.current) {
      clearTimeout(autoCloseTimeoutRef.current);
      autoCloseTimeoutRef.current = null;
    }
    
    // Specific debugging for PDF files
    files.forEach(file => {
      console.log('🔍 File details:', {
        name: file.name,
        type: file.type,
        size: file.size,
        isPDF: file.type === 'application/pdf',
        extension: file.name.split('.').pop()?.toLowerCase()
      });
    });
    
    processFiles(files);
    
    // Clear the input value to allow selecting the same file again
    if (e.target) {
      e.target.value = '';
    }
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
    console.log('🔍 FileUpload: Model does not support files');
    return (
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4 mb-4">
        <div className="flex items-center space-x-2">
          <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
          <span className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
            File upload not supported
          </span>
        </div>
        <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
          The selected model doesn't support file uploads. Switch to a compatible model to upload files.
        </p>
      </div>
    );
  }

  console.log('🔍 FileUpload: Component rendering with model:', selectedModel);
  console.log('🔍 FileUpload: Supported types:', supportedTypes);
  console.log('🔍 FileUpload: Max file size:', maxFileSize);
  console.log('🔍 FileUpload: Max files:', maxFiles);
  console.log('🔍 FileUpload: Disabled:', disabled);
  console.log('🔍 FileUpload: Model supports documents:', isDocument);
  console.log('🔍 FileUpload: Model supports PDFs:', supportedTypes.includes('application/pdf'));

  return (
    <div className="space-y-4 mb-4">
      {/* File Upload Area */}
      <div
        className={`relative border-2 border-dashed rounded-xl p-6 transition-all ${
          dragActive 
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
            : isFilePickerOpen
            ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20'
            : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => {
          console.log('🔍 FileUpload: Upload area clicked');
          console.log('🔍 FileUpload: Disabled state:', disabled);
          console.log('🔍 FileUpload: File input ref:', fileInputRef.current);
          if (!disabled && fileInputRef.current) {
            console.log('🔍 FileUpload: Triggering file input click');
            setIsFilePickerOpen(true);
            fileInputRef.current.click();
            // Start auto-close timer
            handleFilePickerAutoClose();
          } else {
            console.log('🔍 FileUpload: Cannot trigger file input - disabled or no ref');
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={supportedTypes.join(',')}
          onChange={handleFileSelect}
          onBlur={() => {
            // File picker lost focus - user likely cancelled
            if (isFilePickerOpen) {
              console.log('🔍 FileUpload: File picker lost focus - likely cancelled');
              setTimeout(() => {
                setIsFilePickerOpen(false);
                if (autoCloseTimeoutRef.current) {
                  clearTimeout(autoCloseTimeoutRef.current);
                  autoCloseTimeoutRef.current = null;
                }
                // Call parent's onClose callback if provided
                if (onClose) {
                  onClose();
                }
              }, 150); // Small delay to allow file selection to complete
            }
          }}
          className="hidden"
          disabled={disabled}
        />
        
        <div className="text-center">
          <Upload className="w-8 h-8 mx-auto mb-3 text-gray-400" />
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Drop files here or click to upload
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {isVision && 'Images (JPEG, PNG, GIF, WebP, SVG, BMP, TIFF)'}
            {isDocument && 'Documents (PDF, TXT, MD, CSV, JSON, XML)'}
            {isCode && 'Code files and documents'}
          </p>
          {(isVision || isDocument) && (
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
              💡 Tip: You can also paste images directly into the chat input
            </p>
          )}
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Up to {maxFileSize}MB per file • Max {maxFiles} files
          </p>
          
          {/* File Picker Status Indicator */}
          {isFilePickerOpen && (
            <div className="mt-3 p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg border border-orange-200 dark:border-orange-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-orange-700 dark:text-orange-300 font-medium">
                    File picker open
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    console.log('🔍 FileUpload: Manual close button clicked');
                    setIsFilePickerOpen(false);
                    if (autoCloseTimeoutRef.current) {
                      clearTimeout(autoCloseTimeoutRef.current);
                      autoCloseTimeoutRef.current = null;
                    }
                    if (onClose) {
                      onClose();
                    }
                  }}
                  className="text-xs text-orange-600 dark:text-orange-400 hover:text-orange-800 dark:hover:text-orange-200 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* File Compatibility Info */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
        <div className="flex items-start space-x-2">
          <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
          <div className="text-sm">
            <p className="text-blue-800 dark:text-blue-200 font-medium">
              Processing Info
            </p>
            <p className="text-blue-700 dark:text-blue-300 text-xs mt-1">
              • 30 second timeout per file
              • Large files may take longer to process
            </p>
          </div>
        </div>
      </div>

      {/* Selected Files */}
      {selectedFiles.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Selected Files ({selectedFiles.length}/{maxFiles})
          </h4>
          {selectedFiles.map((file, index) => {
            const { processing, progress } = getProcessingStatus(file);
            const preview = filePreviews.find(p => p.file === file);
            const error = preview?.error;
            
            return (
              <div
                key={`${file.name}-${index}`}
                className={`flex items-center justify-between p-3 rounded-lg border ${
                  error 
                    ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' 
                    : processing
                    ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
                    : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                }`}
              >
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <div className="flex-shrink-0">
                    {processing ? (
                      <Loader2 className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-spin" />
                    ) : error ? (
                      <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />
                    ) : (
                      getFileIcon(file)
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                      {file.name}
                    </p>
                    <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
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
                      <div className="mt-2">
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                          <div 
                            className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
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
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                        {error}
                      </p>
                    )}
                  </div>
                </div>
                
                <button
                  onClick={() => removeFile(index)}
                  className="flex-shrink-0 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  disabled={processing}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FileUpload; 