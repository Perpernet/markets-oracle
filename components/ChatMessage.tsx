import React, { useState, useRef, useEffect } from 'react';
import { Button } from './ui/button';
import { User, Bot, Copy, Check, Zap, Shield, Search, Code, BarChart2, Cloud, ChevronDown, ChevronRight, FileText, MessageSquare, Cpu, DollarSign, ExternalLink, Download, Share2, MoreHorizontal, Hash, Clock, Bookmark, Paperclip, Image, File, Database } from 'lucide-react';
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
                <div className="w-2 h-2 bg-blue-500 rounded-full thinking-dot" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full thinking-dot" style={{ animationDelay: '0.4s' }}></div>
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
                  
                  {/* Oracle services */}
                  {message.metadata?.oracleServices && message.metadata.oracleServices.length > 0 && (
                    <div className="flex items-center space-x-2 text-purple-600 dark:text-purple-400">
                      <Search className="w-3 h-3" />
                      <span>Services: {message.metadata.oracleServices.join(', ')}</span>
                    </div>
                  )}
                  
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
                    {message.metadata.oracleServices.map((oracle: string) => (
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
                    {message.metadata?.oracleData && (
                      <button
                        onClick={() => downloadAllOracleData(message.metadata.oracleData)}
                        className="flex items-center gap-1 px-2 py-1 text-xs bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40 text-green-700 dark:text-green-300 rounded border border-green-200 dark:border-green-800 transition-colors"
                        title="Download all oracle data as JSON"
                      >
                        <Download className="w-3 h-3" />
                        All Data
                      </button>
                    )}
                  </div>
                </div>
              )}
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