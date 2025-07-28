import React, { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import { Copy, Check, Terminal, ChevronDown, ChevronUp } from 'lucide-react';

const CodeBlock = ({ language, code }) => {
  const [copied, setCopied] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  
  const copyToClipboard = () => {
    navigator.clipboard.writeText(code).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      (err) => console.error('Could not copy text: ', err)
    );
  };
  
  // Detect if code is too long and should be collapsible
  const isLongCode = code.split('\n').length > 15;
  const displayedCode = isCollapsed && isLongCode 
    ? code.split('\n').slice(0, 10).join('\n') + '\n// ... (collapsed, click to expand)'
    : code;
  
  // Format language display
  const displayLanguage = language ? language.charAt(0).toUpperCase() + language.slice(1) : 'Code';
  
  return (
    <div className="relative group my-4 rounded-md overflow-hidden border border-gray-200 dark:border-gray-700">
      {/* Header with language and actions */}
      <div className="flex justify-between items-center px-4 py-2 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center text-xs text-gray-600 dark:text-gray-300">
          <Terminal size={14} className="mr-2" />
          <span>{displayLanguage}</span>
        </div>
        
        <div className="flex space-x-2">
          {isLongCode && (
            <button 
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              {isCollapsed ? 
                <ChevronDown size={16} className="transition-transform" /> : 
                <ChevronUp size={16} className="transition-transform" />
              }
            </button>
          )}
          
          <button 
            onClick={copyToClipboard}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            {copied ? 
              <Check size={16} className="text-green-500" /> : 
              <Copy size={16} />
            }
          </button>
        </div>
      </div>
      
      {/* Code content with syntax highlighting */}
      <SyntaxHighlighter
        language={language || 'javascript'}
        style={vscDarkPlus}
        customStyle={{
          margin: 0,
          borderRadius: 0,
          fontSize: '0.9rem',
          lineHeight: 1.5,
        }}
        showLineNumbers={!isCollapsed && code.split('\n').length > 3}
        wrapLongLines={false}
      >
        {displayedCode}
      </SyntaxHighlighter>
    </div>
  );
};

export default CodeBlock; 