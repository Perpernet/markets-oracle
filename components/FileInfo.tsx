import React from 'react';
import { FileText, Image, Code, File, Download, X, Eye, FileImage, FileCode, FileArchive } from 'lucide-react';

interface FileInfoProps {
  file: File;
  onRemove?: () => void;
  onPreview?: () => void;
  showActions?: boolean;
  compact?: boolean;
}

const FileInfo: React.FC<FileInfoProps> = ({ 
  file, 
  onRemove, 
  onPreview, 
  showActions = true, 
  compact = false 
}) => {
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <FileImage className="w-4 h-4" />;
    if (type.includes('code') || type.includes('script') || type.includes('json') || type.includes('xml')) return <FileCode className="w-4 h-4" />;
    if (type.includes('zip') || type.includes('rar') || type.includes('tar')) return <FileArchive className="w-4 h-4" />;
    if (type === 'application/pdf') return <FileText className="w-4 h-4" />;
    return <File className="w-4 h-4" />;
  };

  const getFileTypeLabel = (type: string): string => {
    if (type.startsWith('image/')) return 'Image';
    if (type === 'application/pdf') return 'PDF Document';
    if (type.startsWith('text/')) return 'Text Document';
    if (type.includes('code') || type.includes('script')) return 'Code File';
    if (type.includes('json') || type.includes('xml')) return 'Data File';
    if (type.includes('zip') || type.includes('rar') || type.includes('tar')) return 'Archive';
    return 'File';
  };

  const getFileColor = (type: string): string => {
    if (type.startsWith('image/')) return 'text-purple-600 bg-purple-50 dark:text-purple-400 dark:bg-purple-900/20';
    if (type === 'application/pdf') return 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/20';
    if (type.startsWith('text/')) return 'text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-900/20';
    if (type.includes('code') || type.includes('script')) return 'text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-900/20';
    return 'text-gray-600 bg-gray-50 dark:text-gray-400 dark:bg-gray-900/20';
  };

  if (compact) {
    return (
      <div className="flex items-center space-x-2 p-2 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className={`p-1.5 rounded ${getFileColor(file.type)}`}>
          {getFileIcon(file.type)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
            {file.name}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {getFileTypeLabel(file.type)} • {formatFileSize(file.size)}
          </p>
        </div>
        {showActions && onRemove && (
          <button
            onClick={onRemove}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 shadow-sm">
      <div className="flex items-start space-x-3">
        {/* File Icon */}
        <div className={`p-2 rounded-lg ${getFileColor(file.type)}`}>
          {getFileIcon(file.type)}
        </div>

        {/* File Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <h4 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
              {file.name}
            </h4>
            {showActions && (
              <div className="flex items-center space-x-1">
                {onPreview && (
                  <button
                    onClick={onPreview}
                    className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                    title="Preview file"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                )}
                {onRemove && (
                  <button
                    onClick={onRemove}
                    className="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    title="Remove file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* File Metadata */}
          <div className="space-y-1">
            <div className="flex items-center space-x-4 text-xs text-gray-500 dark:text-gray-400">
              <span className="flex items-center space-x-1">
                <span className="w-2 h-2 bg-gray-300 dark:bg-gray-600 rounded-full"></span>
                <span>{getFileTypeLabel(file.type)}</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2 h-2 bg-gray-300 dark:bg-gray-600 rounded-full"></span>
                <span>{formatFileSize(file.size)}</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2 h-2 bg-gray-300 dark:bg-gray-600 rounded-full"></span>
                <span>{file.type}</span>
              </span>
            </div>

            {/* Upload Status */}
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                Ready for analysis
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FileInfo; 