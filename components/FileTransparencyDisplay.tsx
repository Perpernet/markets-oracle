import React from 'react';
import { FileText, AlertTriangle, CheckCircle, Info, TrendingUp, TrendingDown, File, Image, Code } from 'lucide-react';

interface TransparencyInfo {
  fileName: string;
  originalSize: {
    characters: number;
    words: number;
    pages?: number;
  };
  processedSize: {
    characters: number;
    words: number;
    percentage: number;
  };
  truncationInfo: {
    truncated: boolean;
    reason: string;
    warning?: string;
    modelId?: string;
    modelLimits?: {
      contextWindow: number;
      systemTokenLimit: number;
      userTokenLimit: number;
    };
  };
}

interface FileTransparencyDisplayProps {
  transparencyInfo: TransparencyInfo[];
  className?: string;
  showDetails?: boolean;
}

const FileTransparencyDisplay: React.FC<FileTransparencyDisplayProps> = ({
  transparencyInfo,
  className = '',
  showDetails = true
}) => {
  if (!transparencyInfo || transparencyInfo.length === 0) {
    return null;
  }

  const formatNumber = (num: number): string => {
    return num.toLocaleString();
  };

  const formatPercentage = (percentage: number) => {
    let color = 'text-green-600 dark:text-green-400';
    let icon = <CheckCircle className="w-4 h-4" />;
    let bgColor = 'bg-green-100 dark:bg-green-900/20';
    let borderColor = 'border-green-200 dark:border-green-800';

    if (percentage < 10) {
      color = 'text-red-600 dark:text-red-400';
      icon = <AlertTriangle className="w-4 h-4" />;
      bgColor = 'bg-red-100 dark:bg-red-900/20';
      borderColor = 'border-red-200 dark:border-red-800';
    } else if (percentage < 50) {
      color = 'text-orange-600 dark:text-orange-400';
      icon = <TrendingDown className="w-4 h-4" />;
      bgColor = 'bg-orange-100 dark:bg-orange-900/20';
      borderColor = 'border-orange-200 dark:border-orange-800';
    } else if (percentage < 90) {
      color = 'text-yellow-600 dark:text-yellow-400';
      icon = <Info className="w-4 h-4" />;
      bgColor = 'bg-yellow-100 dark:bg-yellow-900/20';
      borderColor = 'border-yellow-200 dark:border-yellow-800';
    }

    return (
      <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${bgColor} ${borderColor} ${color}`}>
        {icon}
        <span>{percentage}%</span>
      </div>
    );
  };

  const getFileIcon = (fileName: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '')) {
      return <Image className="w-4 h-4 text-blue-500" />;
    }
    
    if (['pdf'].includes(extension || '')) {
      return <FileText className="w-4 h-4 text-red-500" />;
    }
    
    if (['js', 'ts', 'jsx', 'tsx', 'py', 'java', 'cpp', 'c', 'cs', 'php', 'rb', 'go', 'rs', 'swift', 'kt'].includes(extension || '')) {
      return <Code className="w-4 h-4 text-green-500" />;
    }
    
    return <File className="w-4 h-4 text-gray-500" />;
  };

  const getTruncationSeverity = (percentage: number) => {
    if (percentage < 10) return 'severe';
    if (percentage < 50) return 'significant';
    if (percentage < 90) return 'moderate';
    return 'none';
  };

  const getRecommendations = (info: TransparencyInfo) => {
    const severity = getTruncationSeverity(info.processedSize.percentage);
    const recommendations = [];

    if (severity === 'severe') {
      recommendations.push(
        'Use a larger context model for full document analysis',
        'Split large documents into smaller sections',
        'Ask specific questions about particular sections'
      );
    } else if (severity === 'significant') {
      recommendations.push(
        'Consider using a model with larger context window',
        'Focus on specific sections of the document',
        'Break down complex questions into smaller parts'
      );
    } else if (severity === 'moderate') {
      recommendations.push(
        'Most content was processed successfully',
        'Consider chunking for very large documents'
      );
    }

    return recommendations;
  };

  return (
    <div className={`bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 mb-4 ${className}`}>
      <div className="flex items-center mb-3">
        <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mr-2">
          <span className="text-blue-600 dark:text-blue-400 text-sm font-semibold">📊</span>
        </div>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          File Processing Transparency
        </h3>
      </div>
      
      <div className="space-y-3">
        {transparencyInfo.map((info, index) => {
          const severity = getTruncationSeverity(info.processedSize.percentage);
          const recommendations = getRecommendations(info);
          
          return (
            <div key={index} className="bg-white dark:bg-gray-700 rounded-md p-3 border border-gray-200 dark:border-gray-600">
              {/* File Name */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  {getFileIcon(info.fileName)}
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {info.fileName}
                  </span>
                </div>
                {formatPercentage(info.processedSize.percentage)}
              </div>
              
              {/* Original vs Processed */}
              <div className="grid grid-cols-2 gap-4 mb-3">
                <div className="bg-gray-50 dark:bg-gray-800 rounded p-2">
                  <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Original</div>
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {formatNumber(info.originalSize.characters)} chars
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {formatNumber(info.originalSize.words)} words
                    {info.originalSize.pages && ` • ${info.originalSize.pages} pages`}
                  </div>
                </div>
                
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded p-2">
                  <div className="text-xs text-blue-600 dark:text-blue-400 mb-1">Processed</div>
                  <div className="text-sm font-medium text-blue-900 dark:text-blue-100">
                    {formatNumber(info.processedSize.characters)} chars
                  </div>
                  <div className="text-xs text-blue-600 dark:text-blue-400">
                    {formatNumber(info.processedSize.words)} words • {info.processedSize.percentage}%
                  </div>
                </div>
              </div>
              
              {/* Truncation Warning */}
              {info.truncationInfo.truncated && (
                <div className={`p-2 rounded text-sm ${
                  severity === 'severe' ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300' :
                  severity === 'significant' ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300' :
                  'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300'
                }`}>
                  <div className="flex items-start space-x-2">
                    <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="font-medium">
                        {severity === 'severe' ? 'Severe truncation' :
                         severity === 'significant' ? 'Significant truncation' :
                         'Moderate truncation'}
                      </div>
                      <div className="text-xs mt-1">
                        {info.truncationInfo.warning || info.truncationInfo.reason}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Model Information */}
              {showDetails && info.truncationInfo.modelId && (
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  Model: {info.truncationInfo.modelId}
                  {info.truncationInfo.modelLimits && (
                    <span> • Context: {formatNumber(info.truncationInfo.modelLimits.contextWindow)} tokens</span>
                  )}
                </div>
              )}
              
              {/* Recommendations */}
              {recommendations.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                  <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                    💡 Recommendations:
                  </div>
                  <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                    {recommendations.map((rec, recIndex) => (
                      <li key={recIndex} className="flex items-start space-x-2">
                        <span className="text-gray-400">•</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      {/* Summary */}
      {transparencyInfo.length > 1 && (
        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
          <div className="text-xs text-gray-500 dark:text-gray-400">
            Processed {transparencyInfo.length} file{transparencyInfo.length > 1 ? 's' : ''} with transparency reporting
          </div>
        </div>
      )}
    </div>
  );
};

export default FileTransparencyDisplay; 