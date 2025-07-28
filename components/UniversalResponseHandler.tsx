// Universal Response Handler for Industry-Standard File Processing
import React, { useState, useEffect } from 'react';
import { Download, Copy, Check, ExternalLink, Table, FileText, Code } from 'lucide-react';

export interface ResponseData {
  content: string;
  type?: 'streaming' | 'json' | 'table' | 'text' | 'code' | 'mixed';
  metadata?: {
    model?: string;
    usage?: any;
    timestamp?: string;
    downloadData?: {
      json?: any;
      csv?: string;
      markdown?: string;
    };
    outputType?: string;
  };
  error?: boolean;
}

interface UniversalResponseHandlerProps {
  response: ResponseData;
  onCopy?: (content: string, format: string) => void;
  className?: string;
}

export const UniversalResponseHandler: React.FC<UniversalResponseHandlerProps> = ({
  response,
  onCopy,
  className = ''
}) => {
  const [copied, setCopied] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'content' | 'json' | 'csv'>('content');

  const handleCopy = async (content: string, format: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(format);
      setTimeout(() => setCopied(null), 2000);
      onCopy?.(content, format);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleDownload = (data: any, filename: string, type: string) => {
    const blob = new Blob([data], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getOutputTypeIcon = (type?: string) => {
    switch (type) {
      case 'table':
        return <Table className="w-4 h-4" />;
          case 'json':
      return <FileText className="w-4 h-4" />;
      case 'code':
        return <Code className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getOutputTypeLabel = (type?: string) => {
    switch (type) {
      case 'table':
        return 'Table View';
      case 'json':
        return 'JSON Data';
      case 'code':
        return 'Code Analysis';
      case 'mixed':
        return 'Document Analysis';
      default:
        return 'Text Content';
    }
  };

  const renderContent = () => {
    if (response.error) {
      return (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-800 dark:text-red-200">{response.content}</p>
        </div>
      );
    }

    // Check if content contains markdown tables
    if (response.content.includes('|') && response.content.includes('---')) {
      return (
        <div className="prose dark:prose-invert max-w-none">
          <div 
            className="markdown-content"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(response.content) }}
          />
        </div>
      );
    }

    // Check if content contains code blocks
    if (response.content.includes('```')) {
      return (
        <div className="prose dark:prose-invert max-w-none">
          <div 
            className="markdown-content"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(response.content) }}
          />
        </div>
      );
    }

    // Plain text
    return (
      <div className="whitespace-pre-wrap text-gray-900 dark:text-gray-100">
        {response.content}
      </div>
    );
  };

  const renderMarkdown = (content: string): string => {
    // Simple markdown to HTML conversion for tables and code blocks
    let html = content;
    
    // Convert markdown tables to HTML
    html = html.replace(/\|(.+)\|/g, (match, content) => {
      const cells = content.split('|').map((cell: string) => cell.trim());
      return `<tr>${cells.map((cell: string) => `<td>${cell}</td>`).join('')}</tr>`;
    });
    
    // Convert table headers
    html = html.replace(/\|(.+)\|\n\|(.+)\|/g, (match, headers, separators) => {
      const headerCells = headers.split('|').map((cell: string) => cell.trim());
      const tableHeaders = `<tr>${headerCells.map((cell: string) => `<th>${cell}</th>`).join('')}</tr>`;
      return `<table class="min-w-full border-collapse border border-gray-300 dark:border-gray-600">${tableHeaders}`;
    });
    
    // Close tables
    html = html.replace(/\n\n/g, '</table>\n\n');
    
    // Convert code blocks
    html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, language, code) => {
      return `<pre class="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg overflow-x-auto"><code class="language-${language || 'text'}">${code}</code></pre>`;
    });
    
    // Convert headers
    html = html.replace(/^### (.+)$/gm, '<h3 class="text-lg font-semibold mt-4 mb-2">$1</h3>');
    html = html.replace(/^## (.+)$/gm, '<h2 class="text-xl font-semibold mt-6 mb-3">$1</h2>');
    html = html.replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold mt-8 mb-4">$1</h1>');
    
    return html;
  };

  const hasDownloadData = response.metadata?.downloadData && (
    response.metadata.downloadData.json || 
    response.metadata.downloadData.csv || 
    response.metadata.downloadData.markdown
  );

  return (
    <div className={`bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          {getOutputTypeIcon(response.metadata?.outputType)}
          <span className="font-medium text-gray-900 dark:text-gray-100">
            {getOutputTypeLabel(response.metadata?.outputType)}
          </span>
        </div>
        
        <div className="flex items-center space-x-2">
          {/* Copy button */}
          <button
            onClick={() => handleCopy(response.content, 'content')}
            className="flex items-center space-x-1 px-2 py-1 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
          >
            {copied === 'content' ? (
              <Check className="w-4 h-4" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>{copied === 'content' ? 'Copied!' : 'Copy'}</span>
          </button>
          
          {/* Download buttons */}
          {hasDownloadData && (
            <div className="flex items-center space-x-1">
              {response.metadata?.downloadData?.json && (
                <button
                  onClick={() => handleDownload(
                    JSON.stringify(response.metadata?.downloadData?.json, null, 2),
                    'data.json',
                    'application/json'
                  )}
                  className="flex items-center space-x-1 px-2 py-1 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>JSON</span>
                </button>
              )}
              
              {response.metadata?.downloadData?.csv && (
                <button
                  onClick={() => handleDownload(
                    response.metadata?.downloadData?.csv,
                    'data.csv',
                    'text/csv'
                  )}
                  className="flex items-center space-x-1 px-2 py-1 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>CSV</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      
      {/* Content */}
      <div className="p-4">
        {hasDownloadData ? (
          <div>
            {/* Tabs */}
            <div className="flex space-x-1 mb-4">
              <button
                onClick={() => setActiveTab('content')}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  activeTab === 'content'
                    ? 'bg-blue-100 dark:bg-blue-900 text-blue-900 dark:text-blue-100'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                }`}
              >
                Content
              </button>
              {response.metadata?.downloadData?.json && (
                <button
                  onClick={() => setActiveTab('json')}
                  className={`px-3 py-1 text-sm rounded-md transition-colors ${
                    activeTab === 'json'
                      ? 'bg-blue-100 dark:bg-blue-900 text-blue-900 dark:text-blue-100'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                  }`}
                >
                  JSON
                </button>
              )}
              {response.metadata?.downloadData?.csv && (
                <button
                  onClick={() => setActiveTab('csv')}
                  className={`px-3 py-1 text-sm rounded-md transition-colors ${
                    activeTab === 'csv'
                      ? 'bg-blue-100 dark:bg-blue-900 text-blue-900 dark:text-blue-100'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                  }`}
                >
                  CSV
                </button>
              )}
            </div>
            
            {/* Tab content */}
            {activeTab === 'content' && renderContent()}
            {activeTab === 'json' && response.metadata?.downloadData?.json && (
              <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg overflow-x-auto text-sm">
                <code>{JSON.stringify(response.metadata.downloadData.json, null, 2)}</code>
              </pre>
            )}
            {activeTab === 'csv' && response.metadata?.downloadData?.csv && (
              <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg overflow-x-auto text-sm">
                <code>{response.metadata.downloadData.csv}</code>
              </pre>
            )}
          </div>
        ) : (
          renderContent()
        )}
      </div>
      
      {/* Footer with metadata */}
      {response.metadata && (
        <div className="px-4 py-2 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center space-x-4">
              {response.metadata.model && (
                <span>Model: {response.metadata.model}</span>
              )}
              {response.metadata.timestamp && (
                <span>Time: {new Date(response.metadata.timestamp).toLocaleTimeString()}</span>
              )}
            </div>
            {response.metadata.usage && (
              <span>
                Tokens: {response.metadata.usage.total_tokens || 'N/A'}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}; 