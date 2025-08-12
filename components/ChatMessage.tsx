import React, { useState, useRef, useEffect } from 'react';
import { Button } from './ui/button';
import { User, Bot, Copy, Check, Zap, Shield, Search, Code, BarChart2, Cloud, ChevronDown, ChevronRight, FileText, MessageSquare, Cpu, DollarSign, ExternalLink, Download, Share2, MoreHorizontal, Hash, Clock, Bookmark, Paperclip, Image, File, Database, Table } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import { toast } from 'react-hot-toast';
import FileInfo from './FileInfo';
import FileTransparencyDisplay from './FileTransparencyDisplay';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  pending?: boolean;
  error?: boolean;
  metadata?: {
    model?: string;
    fallbackUsed?: boolean;
    oracleEnrichment?: string;
    oracleServices?: string[];
    tokens?: any;
    cost?: number;
    files?: File[];
    pdfParsing?: { cost: number };
    visionUsage?: { cost: number };
    totalSessionCost?: number;
    [key: string]: any;
  };
  cost?: number;
  servicesUsed?: string[];
  timestamp?: Date | string | number;
}

// Industry Standard: Advanced Copy Functionality
const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch (err) {
    console.error('Copy failed:', err);
    return false;
  }
};

// Professional Copy Button with Multiple Formats
const AdvancedCopyButton: React.FC<{
  content: string;
  metadata?: any;
  type?: 'message' | 'code';
  language?: string;
  size?: 'sm' | 'md';
}> = ({ content, metadata, type = 'message', language, size = 'md' }) => {
  const [copied, setCopied] = useState(false);
  const [showFormats, setShowFormats] = useState(false);

  const handleCopy = async (format: 'plain' | 'markdown' | 'rich' | 'code') => {
    let textToCopy = content;
    
    switch (format) {
      case 'plain':
        // Remove all markdown formatting
        textToCopy = content
          .replace(/\*\*(.*?)\*\*/g, '$1')  // Bold
          .replace(/\*(.*?)\*/g, '$1')      // Italic
          .replace(/`(.*?)`/g, '$1')       // Inline code
          .replace(/#{1,6}\s*(.*)/g, '$1') // Headers
          .replace(/\[(.*?)\]\(.*?\)/g, '$1') // Links
          .replace(/^\s*[-*+]\s+/gm, '• '); // Lists
        break;
      case 'markdown':
        textToCopy = content;
        break;
      case 'rich':
        if (metadata) {
          const timestamp = metadata.timestamp ? new Date(metadata.timestamp).toLocaleString() : new Date().toLocaleString();
          textToCopy = `**${metadata.model || 'AI Assistant'}** (${timestamp})\n\n${content}\n\n---\n*Generated via Oraicle.me*`;
        }
        break;
      case 'code':
        textToCopy = content;
        break;
    }

    const success = await copyToClipboard(textToCopy);
    if (success) {
      setCopied(true);
      const formatName = format === 'plain' ? 'Text' : format === 'markdown' ? 'Markdown' : format === 'rich' ? 'Rich Format' : 'Code';
      toast.success(`📋 ${formatName} copied!`, { 
        duration: 2000,
        icon: '✂️'
      });
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('❌ Copy failed');
    }
    setShowFormats(false);
  };

  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-4 h-4';
  const buttonSize = size === 'sm' ? 'p-1' : 'p-1.5';

  return (
    <div className="relative">
      <button
        onClick={() => type === 'code' ? handleCopy('code') : setShowFormats(!showFormats)}
        className={`${buttonSize} rounded text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all`}
        title={type === 'code' ? 'Copy code' : 'Copy options'}
      >
        {copied ? <Check className={`${iconSize} text-green-500`} /> : <Copy className={iconSize} />}
      </button>

      {/* Copy format menu for messages */}
      {showFormats && type === 'message' && (
        <div className="absolute right-0 top-8 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1 z-50 min-w-[160px]">
          <button
            onClick={() => handleCopy('plain')}
            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center space-x-2"
          >
            <FileText className="w-3 h-3" />
            <span>Plain text</span>
          </button>
          <button
            onClick={() => handleCopy('markdown')}
            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center space-x-2"
          >
            <Code className="w-3 h-3" />
            <span>Markdown</span>
          </button>
          <button
            onClick={() => handleCopy('rich')}
            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center space-x-2"
          >
            <MessageSquare className="w-3 h-3" />
            <span>Rich format</span>
          </button>
        </div>
      )}
    </div>
  );
};

// Enhanced Code Block Component
const EnhancedCodeBlock: React.FC<{ 
  code: string; 
  language?: string; 
  filename?: string;
}> = ({ code, language = 'text', filename }) => {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    // Detect if we're in dark mode
    const isDarkMode = document.documentElement.classList.contains('dark') || 
                      window.matchMedia('(prefers-color-scheme: dark)').matches;
    setIsDark(isDarkMode);
  }, []);

  return (
    <div className="relative group my-4">
      {/* Code block header */}
      <div className="flex items-center justify-between bg-gray-800 dark:bg-gray-900 text-gray-300 px-4 py-2 text-sm rounded-t-lg">
        <div className="flex items-center space-x-2">
          <Code className="w-4 h-4" />
          <span className="font-medium">{filename || language || 'Code'}</span>
          {language && language !== 'text' && (
            <span className="px-2 py-0.5 bg-gray-700 rounded text-xs">{language}</span>
          )}
        </div>
        <AdvancedCopyButton 
          content={code} 
          type="code" 
          language={language}
          size="sm"
        />
      </div>
      {/* Code content */}
      <div className="relative">
        <pre className="bg-gray-900 dark:bg-gray-800 text-gray-100 p-4 rounded-b-lg overflow-x-auto text-sm leading-relaxed">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};

// Professional Message Actions Menu
const MessageActionsMenu: React.FC<{ 
  message: Message;
  onCopy: () => void;
}> = ({ message, onCopy }) => {
  const [showMenu, setShowMenu] = useState(false);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'AI Chat Message',
          text: message.content,
          url: window.location.href
        });
      } catch (err) {
        // Fallback to copy
        onCopy();
      }
    } else {
      onCopy();
    }
    setShowMenu(false);
  };

  const handleBookmark = () => {
    // Could integrate with browser bookmarks API or local storage
    toast.success('Message bookmarked!', { icon: '🔖' });
    setShowMenu(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="p-1 rounded text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all opacity-0 group-hover:opacity-100"
        title="More actions"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>

      {showMenu && (
        <div className="absolute right-0 top-8 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1 z-50 min-w-[140px]">
          <button
            onClick={handleShare}
            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center space-x-2"
          >
            <Share2 className="w-3 h-3" />
            <span>Share</span>
          </button>
          <button
            onClick={handleBookmark}
            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center space-x-2"
          >
            <Bookmark className="w-3 h-3" />
            <span>Bookmark</span>
          </button>
          <hr className="my-1 border-gray-200 dark:border-gray-600" />
          <button
            onClick={onCopy}
            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center space-x-2"
          >
            <Copy className="w-3 h-3" />
            <span>Copy</span>
          </button>
        </div>
      )}
    </div>
  );
};

// Professional Markdown Components
const MarkdownComponents = {
  // Enhanced code blocks
  code({ node, inline, className, children, ...props }: any) {
    const match = /language-(\w+)/.exec(className || '');
    const language = match ? match[1] : '';
    
    if (!inline && language) {
      return (
        <EnhancedCodeBlock 
          code={String(children).replace(/\n$/, '')} 
          language={language}
        />
      );
    }
    
    return (
      <code 
        className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-red-600 dark:text-red-400 rounded text-sm font-mono" 
        {...props}
      >
        {children}
      </code>
    );
  },
  
  // Enhanced links
  a({ href, children }: any) {
    return (
      <a 
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 underline decoration-1 underline-offset-2 inline-flex items-center gap-1"
      >
        {children}
        <ExternalLink className="w-3 h-3 opacity-70" />
      </a>
    );
  },
  
  // Enhanced headers
  h1: ({ children }: any) => <h1 className="text-2xl font-bold mt-6 mb-4 text-gray-900 dark:text-white">{children}</h1>,
  h2: ({ children }: any) => <h2 className="text-xl font-bold mt-5 mb-3 text-gray-900 dark:text-white">{children}</h2>,
  h3: ({ children }: any) => <h3 className="text-lg font-semibold mt-4 mb-2 text-gray-900 dark:text-white">{children}</h3>,
  
  // Enhanced lists
  ul: ({ children }: any) => <ul className="list-disc list-inside space-y-1 my-3 ml-4">{children}</ul>,
  ol: ({ children }: any) => <ol className="list-decimal list-inside space-y-1 my-3 ml-4">{children}</ol>,
  li: ({ children }: any) => <li className="text-gray-700 dark:text-gray-300">{children}</li>,
  
  // Enhanced paragraphs
  p: ({ children }: any) => <p className="mb-3 leading-relaxed text-gray-800 dark:text-gray-200">{children}</p>,
  
  // Enhanced blockquotes
  blockquote: ({ children }: any) => (
    <blockquote className="border-l-4 border-blue-500 pl-4 py-2 my-4 bg-blue-50 dark:bg-blue-900/20 italic text-gray-700 dark:text-gray-300">
      {children}
    </blockquote>
  ),
  
  // Enhanced tables
  table: ({ children }: any) => (
    <div className="overflow-x-auto my-4">
      <table className="min-w-full border border-gray-200 dark:border-gray-700 rounded-lg">
        {children}
      </table>
    </div>
  ),
  th: ({ children }: any) => (
    <th className="px-4 py-2 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 font-semibold text-left">
      {children}
    </th>
  ),
  td: ({ children }: any) => (
    <td className="px-4 py-2 border-b border-gray-200 dark:border-gray-700">
      {children}
    </td>
  ),
};

// Oracle data download functions
const downloadOracleData = (oracleName: string, oracleData: any) => {
  if (!oracleData) {
    toast.error(`No data available for ${oracleName}`);
    return;
  }
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `${oracleName}_${timestamp}.json`;
  
  const dataToDownload = {
    oracle: oracleName,
    timestamp: new Date().toISOString(),
    data: oracleData.data || oracleData,
    testing_info: oracleData.testing_info,
    billing: oracleData.billing,
    metadata: {
      download_timestamp: new Date().toISOString(),
      source: 'Oraicle.me AI Testing Platform'
    }
  };
  
  const blob = new Blob([JSON.stringify(dataToDownload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  toast.success(`📥 ${oracleName} data downloaded!`);
};

const downloadAllOracleData = (oracleData: any) => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `all_oracles_${timestamp}.json`;
  
  const dataToDownload = {
    timestamp: new Date().toISOString(),
    oracles: oracleData,
    metadata: {
      download_timestamp: new Date().toISOString(),
      source: 'Oraicle.me AI Testing Platform',
      total_oracles: Object.keys(oracleData).length
    }
  };
  
  const blob = new Blob([JSON.stringify(dataToDownload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  toast.success(`📥 All oracle data downloaded!`);
};

const ChatMessage: React.FC<{ message: Message }> = ({ message }) => {
  const { t } = useTranslation();
  const isUser = message.role === 'user';
  const [showMetadata, setShowMetadata] = useState(false);
  
  const handleCopyMessage = async () => {
    const success = await copyToClipboard(message.content);
    if (success) {
      toast.success('📋 Message copied!', { duration: 2000 });
    }
  };

  const formatTimestamp = (timestamp?: Date | string | number) => {
    if (!timestamp) return '';
    
    // Convert to Date object if it's not already
    let dateObj: Date;
    if (timestamp instanceof Date) {
      dateObj = timestamp;
    } else if (typeof timestamp === 'string') {
      dateObj = new Date(timestamp);
    } else if (typeof timestamp === 'number') {
      dateObj = new Date(timestamp);
    } else {
      return '';
    }
    
    // Check if the date is valid
    if (isNaN(dateObj.getTime())) {
      return '';
    }
    
    const now = new Date();
    const diff = now.getTime() - dateObj.getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
    return dateObj.toLocaleDateString();
  };

  // Render loading state
  if (message.pending) {
    return (
      <div className="flex justify-start mb-6 chat-message">
        <div className="flex items-start space-x-3 max-w-4xl">
          <div className="flex-shrink-0 w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center interactive-hover">
            <img 
              src="/tru_avatar3.png" 
              alt="Oraicle AI Assistant"
              className="w-8 h-8 rounded-full object-cover"
              onError={(e) => {
                // Fallback to Bot icon if image fails to load
                e.currentTarget.style.display = 'none';
                e.currentTarget.parentElement!.innerHTML = '<svg class="w-5 h-5 text-gray-600 dark:text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2" ry="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>';
              }}
            />
          </div>
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl px-4 py-3 shadow-sm interactive-hover">
            <div className="flex items-center space-x-2">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-blue-500 rounded-full thinking-dot"></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full thinking-dot thinking-dot-delay-200"></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full thinking-dot thinking-dot-delay-400"></div>
              </div>
              <span className="text-sm text-gray-600 dark:text-gray-400">AI is thinking...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render error state
  if (message.error) {
    return (
      <div className="flex justify-start mb-6">
        <div className="flex items-start space-x-3 max-w-4xl">
          <div className="flex-shrink-0 w-8 h-8 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
            <img 
              src="/tru_avatar3.png" 
              alt="Oraicle AI Assistant"
              className="w-8 h-8 rounded-full object-cover"
              onError={(e) => {
                // Fallback to Bot icon if image fails to load
                e.currentTarget.style.display = 'none';
                e.currentTarget.parentElement!.innerHTML = '<svg class="w-5 h-5 text-red-600 dark:text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2" ry="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>';
              }}
            />
          </div>
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl px-4 py-3">
            <p className="text-red-700 dark:text-red-300">
              I apologize, but I encountered an error while processing your request. Please try again.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-6 group chat-message`}>
      <div className={`flex items-start space-x-3 max-w-4xl ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
        {/* Avatar */}
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center interactive-hover ${
          isUser 
            ? 'bg-blue-500 text-white' 
            : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
        }`}>
          {isUser ? (
            <User className="w-5 h-5" />
          ) : (
            <img 
              src="/tru_avatar3.png" 
              alt="Oraicle AI Assistant"
              className="w-8 h-8 rounded-full object-cover"
              onError={(e) => {
                // Fallback to Bot icon if image fails to load
                e.currentTarget.style.display = 'none';
                e.currentTarget.parentElement!.innerHTML = '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2" ry="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>';
              }}
            />
          )}
        </div>

        {/* Message content */}
        <div className={`relative interactive-hover ${isUser ? 'bg-blue-500 text-white' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'} rounded-2xl px-4 py-3 shadow-sm max-w-none`}>
          {/* Message actions (appears on hover) */}
          {!isUser && (
            <div className="absolute -right-2 top-2 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity action-menu">
              <AdvancedCopyButton 
                content={message.content} 
                metadata={message.metadata}
                type="message"
              />
              <MessageActionsMenu 
                message={message}
                onCopy={handleCopyMessage}
              />
            </div>
          )}
          
          {/* Message content with rich formatting */}
          <div className={`prose prose-sm max-w-none ${isUser ? 'prose-invert' : 'dark:prose-invert'} markdown-content`}>
            {isUser ? (
              // User messages: simple text
              <div className="space-y-3">
                <p className="mb-0 whitespace-pre-wrap">{message.content}</p>
                
                {/* File Attachments */}
                {message.metadata?.files && message.metadata.files.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                    <div className="flex items-center space-x-2 mb-2">
                      <Paperclip className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        Attached Files ({message.metadata.files.length})
                      </span>
                    </div>
                    <div className="space-y-2">
                      {message.metadata.files.map((file: File, index: number) => (
                        <FileInfo
                          key={`${file.name}-${index}`}
                          file={file}
                          showActions={false}
                          compact={true}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              // Assistant messages: rich markdown
              <div className="space-y-3">
                <ReactMarkdown 
                  components={MarkdownComponents}
                  className="markdown-content"
                >
                  {message.content}
                </ReactMarkdown>
                {(() => {
                  try {
                    const pdfData = message.metadata?.oracleData?.['pdf-parser'];
                    const resultsArr = pdfData?.data?.results || [];
                    let tables = resultsArr.flatMap((r: any) => Array.isArray(r?.tables) ? r.tables : []);
                    const mdTables = extractMarkdownTables(String(message.content || ''));
                    const hasOracleTables = Array.isArray(tables) && tables.length > 0;
                    const hasMdTables = Array.isArray(mdTables) && mdTables.length > 0;
                    const isPlatformAgents = Array.isArray(message.metadata?.oracleServices) && message.metadata.oracleServices.includes('platform-agents');
                    const isPdfParserActive = Array.isArray(message.metadata?.oracleServices) && message.metadata.oracleServices.includes('pdf-parser');
                    // Do not show Excel on Platform AI Agents unless pdf-parser is active
                    if (!isPdfParserActive) return null;
                    const onServerExport = async () => {
                      try {
                        let columnSynonyms: any = undefined;
                        try { const override = localStorage.getItem('table_column_synonyms'); if (override) columnSynonyms = JSON.parse(override); } catch {}
                        const payload: any = { filename: 'items', columnSynonyms, markdown: String(message.content || '') };
                        if (hasOracleTables) payload.tables = tables;
                        else if (hasMdTables) payload.tables = mdTables;
                        const resp = await fetch('/api/export/xlsx', {
                          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
                        });
                        if (!resp.ok) throw new Error('Export failed');
                        const data = await resp.json();
                        const url = data?.url; if (url) { window.open(url, '_blank'); toast.success('Download starting...'); } else { throw new Error('No URL'); }
                      } catch {
                        toast.error('Export failed');
                      }
                    };
                    return (
                      <div className="mt-2">
                        <button
                          onClick={onServerExport}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/20 dark:hover:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded border border-indigo-200 dark:border-indigo-800 transition-colors"
                          title="Download Excel"
                        >
                          <Download className="w-3 h-3" /> Download Excel
                        </button>
                      </div>
                    );
                  } catch { return null; }
                })()}
                
                {/* File Transparency Information */}
                {message.metadata?.fileTransparency && (
                  <FileTransparencyDisplay 
                    transparencyInfo={message.metadata.fileTransparency}
                    className="mt-3"
                  />
                )}
              </div>
            )}
          </div>

          {/* Message metadata for assistant messages */}
          {!isUser && (message.metadata || message.servicesUsed || message.cost || message.timestamp) && (
            <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
              <button
                onClick={() => setShowMetadata(!showMetadata)}
                className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors metadata-toggle focus-enhanced"
              >
                <ChevronRight className={`w-3 h-3 transform transition-transform ${showMetadata ? 'rotate-90' : ''}`} />
                <span>Message details</span>
              </button>
              
              {showMetadata && (
                <div className="mt-2 space-y-2 text-xs text-gray-500 dark:text-gray-400 action-menu">
                  {/* Model info */}
                  {message.metadata?.model && (
                    <div className="flex items-center space-x-2">
                      <Cpu className="w-3 h-3" />
                      <span>Model: {message.metadata.model}</span>
                    </div>
                  )}
                  
                  {/* Oracle enrichment */}
                  {message.metadata?.oracleEnrichment && message.metadata.oracleEnrichment !== 'none' && (
                    <div className="flex items-center space-x-2 text-blue-600 dark:text-blue-400">
                      <Zap className="w-3 h-3" />
                      <span>
                        Oracle: {message.metadata.oracleEnrichment === 'enriched' ? 'Enriched ✨' : 'Attempted ⚠️'}
                      </span>
                    </div>
                  )}
                  
                  {/* Oracle services (with fallbacks) */}
                  {(Array.isArray(message.metadata?.oracleServices) && message.metadata!.oracleServices!.length > 0) ||
                   (Array.isArray(message.servicesUsed) && message.servicesUsed!.length > 0) ||
                   (!!message.metadata?.oracleData && Object.keys(message.metadata.oracleData).length > 0) ? (
                    <div className="flex items-center space-x-2 text-purple-600 dark:text-purple-400">
                      <Search className="w-3 h-3" />
                      <span>
                        Services: {(
                          (Array.isArray(message.metadata?.oracleServices) && message.metadata!.oracleServices!.length > 0)
                            ? message.metadata!.oracleServices!
                            : ((Array.isArray(message.servicesUsed) && message.servicesUsed!.length > 0)
                                ? message.servicesUsed!
                                : Object.keys(message.metadata?.oracleData || {}))
                        ).join(', ')}
                      </span>
                    </div>
                  ) : null}
                  
                  {/* Legacy services support */}
                  {message.servicesUsed && message.servicesUsed.length > 0 && (
                    <div className="flex items-center space-x-2 text-blue-600 dark:text-blue-400">
                      <Zap className="w-3 h-3" />
                      <span>Oracles: {message.servicesUsed.join(', ')}</span>
                    </div>
                  )}
                  
                  {/* Cost info */}
                  {(message.cost || message.metadata?.cost) && (
                    <div className="flex items-center space-x-2">
                      <DollarSign className="w-3 h-3" />
                      <span>Cost: ${(message.cost || message.metadata?.cost || 0).toFixed(6)}</span>
                    </div>
                  )}
                  
                  {/* PDF Parsing Cost */}
                  {message.metadata?.pdfParsing && (
                    <div className="flex items-center space-x-2 text-orange-600 dark:text-orange-400">
                      <FileText className="w-3 h-3" />
                      <span>PDF Parsing: ${message.metadata.pdfParsing.cost.toFixed(3)}</span>
                    </div>
                  )}

                  {/* PDF Parser Path / Health (badge) */}
                  {message.metadata?.oracleData?.['pdf-parser'] && (
                    <div className="flex items-center space-x-2 text-xs">
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800">
                        Parser: FastAPI
                      </span>
                      {(() => {
                        try {
                          const r = message.metadata?.oracleData?.['pdf-parser']?.data?.results?.[0];
                          const conf = r?.metadata?.confidence;
                          if (typeof conf === 'number') {
                            return (
                              <span className="inline-flex items-center px-2 py-0.5 rounded bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300 border border-yellow-200 dark:border-yellow-800">
                                Confidence: {(conf * 100).toFixed(0)}%
                              </span>
                            );
                          }
                        } catch {}
                        return null;
                      })()}
                    </div>
                  )}
                  
                  {/* Vision Usage Cost */}
                  {message.metadata?.visionUsage && message.metadata.visionUsage.cost > 0 && (
                    <div className="flex items-center space-x-2 text-purple-600 dark:text-purple-400">
                      <Image className="w-3 h-3" />
                      <span>Vision: ${message.metadata.visionUsage.cost.toFixed(6)}</span>
                    </div>
                  )}
                  
                  {/* Total Session Cost */}
                  {message.metadata?.totalSessionCost && message.metadata.totalSessionCost !== (message.cost || message.metadata?.cost || 0) && (
                    <div className="flex items-center space-x-2 text-green-600 dark:text-green-400">
                      <DollarSign className="w-3 h-3" />
                      <span>Total: ${message.metadata.totalSessionCost.toFixed(6)}</span>
                    </div>
                  )}

                  {/* Oracle Billing (from per-oracle services) */}
                  {message.metadata?.oracleBilling && ((message.metadata.oracleBilling.total_usd || 0) > 0 || Object.keys(message.metadata.oracleBilling.by_service || {}).length > 0) && (
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2 text-amber-600 dark:text-amber-400">
                        <DollarSign className="w-3 h-3" />
                        <span>Oracles: ${((message.metadata.oracleBilling.total_usd || 0) as number).toFixed(3)}</span>
                      </div>
                      {Object.entries(message.metadata.oracleBilling.by_service || {}).map(([svc, amt]: any) => (
                        <div key={svc} className="pl-5 flex items-center space-x-2 text-amber-600 dark:text-amber-400">
                          <span className="text-[11px]">{svc}: ${(amt as number).toFixed(3)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Knowledge Base (RAG) Billing - testing epoch notice */}
                  {message.metadata?.kbBilling && (
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2 text-indigo-600 dark:text-indigo-400">
                        <Database className="w-3 h-3" />
                        <span>
                          KB (RAG): ${Number(message.metadata.kbBilling.total_cost_usd || 0).toFixed(6)}
                          {message.metadata.kbBilling.testing_mode ? ' • testing epoch – not charged' : ''}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Hosting Cost (estimate) - testing epoch notice */}
                  {message.metadata?.hostingCost && (
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2 text-teal-600 dark:text-teal-400">
                        <Cloud className="w-3 h-3" />
                        <span>
                          Hosting: ${Number(message.metadata.hostingCost.total_hosting_cost_usd || 0).toFixed(6)}
                          {message.metadata.hostingCost.testing_mode ? ' • testing epoch – not charged' : ' (estimate)'}
                        </span>
                      </div>
                    </div>
                  )}
                  
                  {/* Token usage */}
                  {message.metadata?.tokens && (
                    <div className="flex items-center space-x-2">
                      <BarChart2 className="w-3 h-3" />
                      <span>Tokens: {message.metadata.tokens.total || 'N/A'}</span>
                    </div>
                  )}
                  
                  {/* Timestamp */}
                  {message.timestamp && (
                    <div className="flex items-center space-x-2">
                      <Clock className="w-3 h-3" />
                      <span>{formatTimestamp(message.timestamp)}</span>
                    </div>
                  )}
                </div>
              )}
              
              {/* Oracle Data Downloads - Only show when oracle data is actually available */}
              {message.metadata?.oracleServices && 
               message.metadata.oracleServices.length > 0 && 
               message.metadata?.oracleData && 
               Object.keys(message.metadata.oracleData).length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                  <div className="flex items-center gap-2 mb-2">
                    <Database className="w-3 h-3 text-blue-500" />
                    <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                      Oracle Data Downloads
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(message.metadata?.oracleServices || Object.keys(message.metadata?.oracleData || {})).map((oracle: string) => (
                      <button
                        key={oracle}
                        onClick={() => downloadOracleData(oracle, message.metadata?.oracleData?.[oracle])}
                        className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded border border-blue-200 dark:border-blue-800 transition-colors"
                        title={`Download ${oracle} data as JSON`}
                      >
                        <Download className="w-3 h-3" />
                        {oracle.replace('-oracle', '')}
                      </button>
                    ))}
                    {message.metadata?.oracleData ? (
                      <button
                        onClick={() => downloadAllOracleData(message.metadata!.oracleData)}
                        className="flex items-center gap-1 px-2 py-1 text-xs bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40 text-green-700 dark:text-green-300 rounded border border-green-200 dark:border-green-800 transition-colors"
                        title="Download all oracle data as JSON"
                      >
                        <Download className="w-3 h-3" />
                        All Data
                      </button>
                    ) : null}
                    {/* One-click XLSX when pdf-parser tables available */}
                    {(() => {
                      try {
                        const pdfData = message.metadata?.oracleData?.['pdf-parser'];
                        const resultsArr = pdfData?.data?.results || [];
                        let tables = resultsArr.flatMap((r: any) => Array.isArray(r?.tables) ? r.tables : []);
                        // Fallback: parse markdown tables from assistant content when no tables detected by oracle
                        if (!Array.isArray(tables) || tables.length === 0) {
                          try {
                            const md = String((message as any)?.content || '');
                            const mdTables = extractMarkdownTables(md);
                            if (mdTables.length > 0) tables = mdTables;
                          } catch {}
                        }
                        if (!Array.isArray(tables) || tables.length === 0) return null;
                        const onServerExport = async () => {
                          try {
                            let columnSynonyms: any = undefined;
                            try {
                              const override = localStorage.getItem('table_column_synonyms');
                              if (override) columnSynonyms = JSON.parse(override);
                            } catch {}
                            const resp = await fetch('/api/export/xlsx', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ tables, columnSynonyms, filename: 'items' })
                            });
                            if (!resp.ok) throw new Error('Export failed');
                            const data = await resp.json();
                            const url = data?.url;
                            if (url) {
                              window.open(url, '_blank');
                              toast.success('Download starting...');
                            } else {
                              throw new Error('No URL returned');
                            }
                          } catch (e) {
                            toast.error('Export failed');
                          }
                        };
                        const downloadCombined = async () => {
                          try {
                            const XLSX: any = await import('xlsx');
                            let synonyms = {
                              product: ['product','item','name','description'],
                              quantity: ['qty','quantity','amount','count'],
                              unitPrice: ['unit price','price'],
                              totalPrice: ['total','line total','sum']
                            } as any;
                            try { const override = localStorage.getItem('table_column_synonyms'); if (override) synonyms = JSON.parse(override); } catch {}

                            const normalizeHeader = (h: string) => String(h || '').trim().toLowerCase();
                            const matchIndex = (headers: string[], keys: string[]) => {
                              const set = new Set(keys.map(k => k.toLowerCase()));
                              for (let i = 0; i < headers.length; i++) if (set.has(normalizeHeader(headers[i]))) return i;
                              for (let i = 0; i < headers.length; i++) {
                                const h = normalizeHeader(headers[i]);
                                const keysArr = Array.from(set);
                                for (let j = 0; j < keysArr.length; j++) if (h.includes(keysArr[j])) return i;
                              }
                              return -1;
                            };
                            const sanitize = (v: any): string => String(v ?? '').trim();
                            const normalizeNumber = (raw: any, fractionDigits = 2): number => {
                              let s = sanitize(raw).replace(/\s+/g,'').replace(/[^0-9,.-]/g,'');
                              const lastComma = s.lastIndexOf(',');
                              const lastDot = s.lastIndexOf('.');
                              if (lastComma !== -1 && lastDot !== -1) { if (lastComma > lastDot) { s = s.replace(/\./g,'').replace(/,/g,'.'); } else { s = s.replace(/,/g,''); } }
                              else if (lastComma !== -1) { s = s.replace(/,/g,'.'); }
                              const n = parseFloat(s); return Number.isFinite(n) ? parseFloat(n.toFixed(fractionDigits)) : 0;
                            };
                            const normalizeQty = (raw: any): number => {
                              let s = sanitize(raw).replace(/\s+/g,'').replace(/[^0-9,.-]/g,'');
                              const lastComma = s.lastIndexOf(','); const lastDot = s.lastIndexOf('.');
                              if (lastComma !== -1 && lastDot !== -1) { if (lastComma > lastDot) { s = s.replace(/\./g,'').replace(/,/g,'.'); } else { s = s.replace(/,/g,''); } }
                              else if (lastComma !== -1) { s = s.replace(/,/g,'.'); }
                              const n = parseFloat(s); if (!Number.isFinite(n)) return 0; return Math.abs(n - Math.round(n)) < 1e-6 ? Math.round(n) : parseFloat(n.toFixed(3));
                            };

                            type Row = { product: string; qty: number; unit: number; total: number };
                            const combined: Record<string, Row> = {};
                            tables.forEach((t: any[][]) => {
                              const aoa = Array.isArray(t) ? t : [];
                              if (aoa.length === 0) return;
                              const headers = (aoa[0] || []).map((h: any) => String(h ?? ''));
                              const productIdx = matchIndex(headers, synonyms.product);
                              const qtyIdx = matchIndex(headers, synonyms.quantity);
                              const unitIdx = matchIndex(headers, synonyms.unitPrice);
                              const totalIdx = matchIndex(headers, synonyms.totalPrice);
                              for (let r = 1; r < aoa.length; r++) {
                                const row = aoa[r] || [];
                                const product = String(productIdx >= 0 ? row[productIdx] ?? '' : '').trim();
                                if (!product) continue;
                                const qty = normalizeQty(qtyIdx >= 0 ? row[qtyIdx] : '');
                                const unit = normalizeNumber(unitIdx >= 0 ? row[unitIdx] : '');
                                const total = normalizeNumber(totalIdx >= 0 ? row[totalIdx] : (unit * qty));
                                const key = product.toLowerCase();
                                if (!combined[key]) combined[key] = { product, qty: 0, unit, total: 0 };
                                combined[key].qty += qty;
                                // Prefer unit if present; recompute total from unit*qty; else sum totals
                                if (unit > 0) combined[key].total = parseFloat((combined[key].qty * unit).toFixed(2));
                                else combined[key].total += total;
                                if (unit > 0) combined[key].unit = unit; // keep last seen unit
                              }
                            });

                            const out: any[][] = [['Product','Quantity','Unit Price','Total']];
                            Object.values(combined).forEach((r) => {
                              out.push([r.product, r.qty, r.unit.toFixed(2), r.total.toFixed(2)]);
                            });
                            const wb = XLSX.utils.book_new();
                            const ws = XLSX.utils.aoa_to_sheet(out);
                            XLSX.utils.book_append_sheet(wb, ws, 'Items_Combined');
                            const filename = `items_combined_${new Date().toISOString().replace(/[:.]/g,'-')}.xlsx`;
                            XLSX.writeFile(wb, filename);
                          } catch (e) {
                            console.error('XLSX combined export failed:', e);
                          }
                        };

                        // Bind to avoid scope issues
                        // Use a function reference so it's in scope for both buttons
                        const handleDownloadCombined = async () => { try { await downloadCombined(); } catch {} };
                        return (
                          <button
                            onClick={onServerExport}
                            className="flex items-center gap-1 px-2 py-1 text-xs bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/20 dark:hover:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded border border-indigo-200 dark:border-indigo-800 transition-colors"
                            title="Download Excel"
                          >
                            <Download className="w-3 h-3" /> Download Excel
                          </button>
                        );
                      } catch {
                        return null;
                      }
                    })()}
                    
                  </div>
                </div>
              )}
              {/* PDF Parser detailed UI: Tabs for Text, Tables, Summary */}
              {message.metadata?.oracleData?.['pdf-parser']?.data?.results && (() => {
                try {
                  const results = message.metadata.oracleData['pdf-parser'].data.results;
                  const first = Array.isArray(results) && results[0];
                  const tables = first?.tables || [];
                  const pagesText: string[] = first?.pages_text || [];

                  // Local tab state via closure-friendly id
                  const tabId = `pdf-ui-${message.id}`;
                  const ensureState = () => {
                    const el = document.getElementById(tabId);
                    if (!el) return;
                    if (!el.dataset.activeTab) el.dataset.activeTab = 'text';
                    if (!el.dataset.page) el.dataset.page = '1';
                    if (!el.dataset.tableIndex) el.dataset.tableIndex = '0';
                    if (!el.dataset.tablePage) el.dataset.tablePage = '1';
                  };

                  const setActive = (t: 'text' | 'tables' | 'summary') => {
                    const el = document.getElementById(tabId);
                    if (el) el.dataset.activeTab = t;
                  };
                  const setPage = (p: number) => {
                    const el = document.getElementById(tabId);
                    if (el) el.dataset.page = String(p);
                  };

                  const setTableIndex = (i: number) => {
                    const el = document.getElementById(tabId);
                    if (el) {
                      const max = Math.max(1, tables.length) - 1;
                      el.dataset.tableIndex = String(Math.max(0, Math.min(max, i)));
                      el.dataset.tablePage = '1';
                    }
                  };
                  const setTablePage = (p: number) => {
                    const el = document.getElementById(tabId);
                    if (!el) return;
                    const idx = Number(el.dataset.tableIndex || '0');
                    const rows = (tables[idx] || []).length - 1; // minus header
                    const per = 20;
                    const maxPage = Math.max(1, Math.ceil(Math.max(0, rows) / per));
                    el.dataset.tablePage = String(Math.max(1, Math.min(maxPage, p)));
                  };

                  // Render helpers
                  const renderText = () => {
                    const el = document.getElementById(tabId);
                    const page = Math.max(1, Math.min((pagesText?.length || 1), Number(el?.dataset.page || '1')));
                    const text = pagesText && pagesText.length > 0 ? pagesText[page - 1] : (first?.content || '');
                    return (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <div className="text-xs text-gray-500 dark:text-gray-400">Page {page}{pagesText?.length ? ` / ${pagesText.length}` : ''}</div>
                          {pagesText?.length > 1 && (
                            <div className="flex items-center gap-2">
                              <button className="px-2 py-0.5 text-xs border rounded" onClick={() => setPage(Math.max(1, page - 1))}>Prev</button>
                              <button className="px-2 py-0.5 text-xs border rounded" onClick={() => setPage(Math.min((pagesText?.length || 1), page + 1))}>Next</button>
                            </div>
                          )}
                        </div>
                        <pre className="whitespace-pre-wrap text-xs bg-gray-50 dark:bg-gray-900 p-3 rounded border border-gray-200 dark:border-gray-700 max-h-80 overflow-auto">{text}</pre>
                      </div>
                    );
                  };

                  const renderTables = () => {
                    if (!tables || tables.length === 0) {
                      return <div className="text-xs text-gray-500 dark:text-gray-400">No tables detected.</div>;
                    }
                    const el = document.getElementById(tabId);
                    const idx = Math.max(0, Math.min(tables.length - 1, Number(el?.dataset.tableIndex || '0')));
                    const per = 20;
                    const hdr = (tables[idx] && tables[idx][0]) || [];
                    const startRow = ((Number(el?.dataset.tablePage || '1') - 1) * per) + 1; // skip header
                    const body = (tables[idx] || []).slice(startRow, startRow + per);
                    const totalRows = (tables[idx] || []).length - 1;
                    const maxPage = Math.max(1, Math.ceil(Math.max(0, totalRows) / per));

                    const downloadJson = () => {
                      try {
                        const data = { tables };
                        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `pdf_tables_${new Date().toISOString().replace(/[:.]/g,'-')}.json`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                      } catch {}
                    };
                    const toCsv = (rows: any[][]) => {
                      return rows.map(r => (r || []).map(c => {
                        const s = String(c ?? '');
                        if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
                        return s;
                      }).join(',')).join('\n');
                    };
                    const downloadCsvCurrent = () => {
                      try {
                        const rows = tables[idx] || [];
                        const csv = toCsv(rows);
                        const blob = new Blob([csv], { type: 'text/csv' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `table_${idx + 1}.csv`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                      } catch {}
                    };
                    const downloadCsvAll = () => {
                      try {
                        const parts: string[] = [];
                        tables.forEach((t: any[][], i: number) => {
                          parts.push(`# Table ${i + 1}`);
                          parts.push(toCsv(t || []));
                          parts.push('');
                        });
                        const blob = new Blob([parts.join('\n')], { type: 'text/csv' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `tables_all.csv`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                      } catch {}
                    };
                    const downloadXlsxAll = async () => {
                      try {
                        const XLSX: any = await import('xlsx');
                        const wb = XLSX.utils.book_new();
                        tables.forEach((t: any[][], i: number) => {
                          const aoa = Array.isArray(t) ? t : [];
                          const ws = XLSX.utils.aoa_to_sheet(aoa);
                          const name = `Table_${i + 1}`.slice(0, 31);
                          XLSX.utils.book_append_sheet(wb, ws, name);
                        });
                        const filename = `tables_${new Date().toISOString().replace(/[:.]/g,'-')}.xlsx`;
                        XLSX.writeFile(wb, filename);
                      } catch (e) {
                        console.error('XLSX export failed:', e);
                      }
                    };
                    return (
                      <div>
                        <div className="flex items-center gap-3 mb-2 flex-wrap">
                          <div className="inline-flex items-center gap-2 text-xs">
                            <button onClick={() => setTableIndex(idx - 1)} className="px-2 py-0.5 border rounded" disabled={idx === 0}>Prev table</button>
                            <span>Table {idx + 1} / {tables.length}</span>
                            <button onClick={() => setTableIndex(idx + 1)} className="px-2 py-0.5 border rounded" disabled={idx >= tables.length - 1}>Next table</button>
                          </div>
                          <div className="inline-flex items-center gap-2 text-xs">
                            <button onClick={() => setTablePage((Number(el?.dataset.tablePage || '1') - 1))} className="px-2 py-0.5 border rounded" disabled={Number(el?.dataset.tablePage || '1') <= 1}>Prev rows</button>
                            <span>Page {Number(el?.dataset.tablePage || '1')} / {maxPage}</span>
                            <button onClick={() => setTablePage((Number(el?.dataset.tablePage || '1') + 1))} className="px-2 py-0.5 border rounded" disabled={Number(el?.dataset.tablePage || '1') >= maxPage}>Next rows</button>
                          </div>
                          <div className="inline-flex items-center gap-2 text-xs">
                            <button onClick={downloadJson} className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded border border-blue-200 dark:border-blue-800"><Download className="w-3 h-3" /> JSON</button>
                            <button onClick={downloadCsvCurrent} className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded border border-emerald-200 dark:border-emerald-800"><Download className="w-3 h-3" /> CSV (table)</button>
                            <button onClick={downloadCsvAll} className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded border border-emerald-200 dark:border-emerald-800"><Download className="w-3 h-3" /> CSV (all)</button>
                            <button onClick={downloadXlsxAll} className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/20 dark:hover:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded border border-indigo-200 dark:border-indigo-800"><Download className="w-3 h-3" /> XLSX (all sheets)</button>
                          </div>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="min-w-full border border-gray-200 dark:border-gray-700 rounded-lg text-xs">
                            <thead>
                              <tr>
                                {hdr.map((h: any, hidx: number) => (
                                  <th key={hidx} className="px-2 py-1 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 text-left">{String(h)}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {body.map((r: any[], ridx: number) => (
                                <tr key={ridx}>
                                  {r.map((c: any, cidx: number) => (
                                    <td key={cidx} className="px-2 py-1 border-b border-gray-200 dark:border-gray-700">{String(c)}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  };

                  const renderSummary = () => {
                    const conf = typeof first?.metadata?.confidence === 'number' ? `${(first.metadata.confidence * 100).toFixed(0)}% extraction confidence` : 'confidence n/a';
                    const pages = Number(first?.metadata?.pages) || undefined;
                    return (
                      <div className="text-xs text-gray-700 dark:text-gray-200">
                        <div className="mb-2">{pages ? `${pages} page(s)` : ''} • {conf}</div>
                        <div className="text-gray-600 dark:text-gray-300">Ask a question about the document to get a grounded model answer. The model is constrained to the parsed text/tables.</div>
                      </div>
                    );
                  };

                  // Container with data-* to track tab/page state without React state
                  setTimeout(ensureState, 0);
                  return (
                    <div id={tabId} className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700" data-active-tab="text" data-page="1">
                      <div className="flex items-center gap-2 mb-3">
                        <button onClick={() => setActive('text')} className="px-2 py-1 text-xs border rounded">Text</button>
                        <button onClick={() => setActive('tables')} className="px-2 py-1 text-xs border rounded inline-flex items-center gap-1"><Table className="w-3 h-3" /> Tables</button>
                        <button onClick={() => setActive('summary')} className="px-2 py-1 text-xs border rounded">Summary</button>
                      </div>
                      {(() => {
                        const el = document.getElementById(tabId);
                        const active = (el?.dataset.activeTab as any) || 'text';
                        if (active === 'tables') return renderTables();
                        if (active === 'summary') return renderSummary();
                        return renderText();
                      })()}
                    </div>
                  );
                } catch {
                  return null;
                }
              })()}
            </div>
          )}
          
          {/* Simple timestamp for user messages */}
          {isUser && message.timestamp && (
            <div className="mt-2 text-xs text-blue-200 opacity-70 timestamp-reveal">
              {formatTimestamp(message.timestamp)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatMessage; 

// --- Local helpers ---
function extractMarkdownTables(md: string): any[][][] {
  try {
    const tables: any[][][] = [];
    const lines = md.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (/^\|.*\|$/.test(lines[i]) && i + 1 < lines.length && /^\|\s*-+/.test(lines[i + 1])) {
        const header = splitMdRow(lines[i]);
        const rows: any[][] = [header];
        i += 2; // skip separator
        while (i < lines.length && /^\|.*\|$/.test(lines[i])) {
          rows.push(splitMdRow(lines[i]));
          i++;
        }
        tables.push(rows);
      }
    }
    return tables;
  } catch {
    return [];
  }
}

function splitMdRow(row: string): string[] {
  return row.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}