import React, { useState, useRef, useEffect, FormEvent, useMemo } from 'react';
import { useChat } from '../contexts/ChatContext';
import ChatMessage from './ChatMessage';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { 
  Send, 
  Plus, 
  Settings, 
  User, 
  Bot, 
  MessageSquare, 
  Copy, 
  RefreshCw, 
  Terminal, 
  PlusCircle, 
  Menu, 
  X, 
  History, 
  Code, 
  DollarSign, 
  Sun, 
  Moon, 
  Search, 
  Shield,
  Cpu,
  Loader2,
  Check,
  FileText,
  Download,
  Calendar,
  Clock,
  Zap,
  AlertTriangle,
  TrendingUp,
  Globe,
  Cloud,
  Database,
  ExternalLink,
  Maximize2,
  Minimize2,
  Play,
  Target,
  Trash2,
  ChevronDown,
  ChevronUp,
  BarChart2,
  Info,
  Hash,
  Paperclip,
  ArrowLeft,
  Square,
  Square as StopIcon,
  Upload
} from 'lucide-react';
import FileUpload from './FileUpload';
import { supportsFileUpload, getMaxFilesPerRequest } from '../utils/modelCapabilities';
import FileInfo from './FileInfo';
import FilePreview from './FilePreview';
import ModelSelector from './ModelSelector';
import OracleSelector from './OracleSelector';
import TokenUsageDisplay from './TokenUsageDisplay';
import ChatHistory from './ChatHistory';
import { chatDB, StoredConversation } from '../utils/chatStorage';
import { useDarkMode } from '../utils/darkMode';
import UserBalanceDisplay from './UserBalanceDisplay';
import { useTranslation } from 'react-i18next';
import LanguageSelector from './LanguageSelector';
import { debugIndexedDB } from '../utils/dbDebugging';
import { v4 as uuidv4 } from 'uuid';
import { models } from '../models/models';
import { toast } from 'react-hot-toast';
import OraicleServicesSelector from './OraicleServicesSelector';
import { OraicleServicesPricing, ORAICLE_SERVICES } from '../utils/pricing/OraicleServicesPricing';
import TestingPanel from './TestingPanel';
import { resolveTickersFromEntities } from '../utils/oracleTracker';
import TemperatureControl from './TemperatureControl';
import SessionDashboard from './SessionDashboard';
import { formatModelName, formatOracleName, getCategoryColor, getCategoryTextColor } from '../utils/modelFormatter';
import FileTransparencyDisplay from './FileTransparencyDisplay';
import { DocumentSessionHandler } from './DocumentSessionHandler';
import KnowledgeBaseUpload from './KnowledgeBaseUpload';
import KnowledgeBaseDocuments from './KnowledgeBaseDocuments';
import WebsiteRestrictionSelector from './WebsiteRestrictionSelector';
import LocationRestrictionSelector from './LocationRestrictionSelector';
import WebOracleTriggerSelector from './WebOracleTriggerSelector';
import OraicleSearchConfigSelector from './OraicleSearchConfigSelector';
import WeatherTriggerSelector from './WeatherTriggerSelector';

// Custom Dark Mode SVG Icon
const DarkModeIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg 
    className={className} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
    <path d="M19 3v4"/>
    <path d="M21 5h-4"/>
    <path d="M5 3v4"/>
    <path d="M7 5H3"/>
    <path d="M19 17v4"/>
    <path d="M21 19h-4"/>
    <path d="M5 17v4"/>
    <path d="M7 19H3"/>
  </svg>
);

// Oraicle Logo Component - Uses PNG file with proper formatting
const OraicleLogo: React.FC<{ className?: string; isDarkMode?: boolean }> = ({ className = "h-9 w-auto", isDarkMode = false }) => (
  <div className="flex items-center">
    <img 
      src={isDarkMode ? "/Oraicledark.png" : "/Oraicle3.png"} 
      alt="Oraicle" 
      className={`${className} object-contain hover:scale-105 transition-transform duration-200`}
    />
  </div>
);

// Service Modes - Industry-leading AI platform options
type ServiceMode = 'models-only' | 'custom-agents';

interface ServiceModeConfig {
  id: ServiceMode;
  name: string;
  description: string;
  icon: React.ComponentType<any>;
  color: string;
  pricing: string;
  features: string[];
  example: string;
}

const SERVICE_MODES: Record<ServiceMode, ServiceModeConfig> = {
  'models-only': {
    id: 'models-only',
    name: 'RAW Response AI Models & Oracles',
    description: 'Unprocessed raw data from both AI models and oracles for experienced coders',
    icon: Database,
    color: 'blue',
    pricing: 'Lowest prices - Raw model + oracle data',
    features: [
      'Raw AI model responses (no formatting)',
      'Raw oracle data (unprocessed search results)',
      'Industry-lowest pricing for experienced coders',
      'Direct access to all data without processing overhead'
    ],
    example: 'Raw AI responses + raw oracle data for expert developers'
  },
  'custom-agents': {
    id: 'custom-agents',
    name: 'Platform AI Agents',
    description: 'Full platform service with custom prompts and formatted JSON output',
    icon: Shield,
    color: 'purple',
    pricing: 'Premium - Full platform features',
    features: [
      'Custom system prompts for specialized behavior',
      'Full AI model + oracle processing on our platform',
      'Nicely formatted JSON output',
      'Complete AI agent solution'
    ],
    example: 'Full-service AI agents with custom prompts and JSON output'
  }
};

interface ModelType {
  id: string;
  name?: string;
  isCaptainAgent?: boolean;
}

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: {
    model?: string;
    tokens?: any;
    cost?: number;
    oracles?: string[];
    error?: boolean;
    fileTransparency?: any;
    documentSessionId?: string;
    documentFilename?: string;
    oracleData?: {
      [oracleName: string]: {
        data: any;
        testing_info?: any;
        billing?: any;
        timestamp?: string;
      };
    };
    pdfParsing?: {
      cost?: number;
    };
    visionUsage?: {
      cost?: number;
    };
    totalSessionCost?: number;
  };
}

// Enhanced copy utilities with industry standards
const copyToClipboard = async (text: string, format: string = 'text'): Promise<boolean> => {
  try {
    // Modern clipboard API (preferred)
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    
    // Fallback for older browsers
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

// Copy button component with multiple formats
const CopyButton: React.FC<{
  content: string;
  metadata?: any;
  type?: 'message' | 'code' | 'conversation';
  className?: string;
}> = ({ content, metadata, type = 'message', className = '' }) => {
  const [copied, setCopied] = useState(false);
  const [showFormats, setShowFormats] = useState(false);

  const handleCopy = async (format: 'plain' | 'markdown' | 'rich') => {
    let textToCopy = content;
    
    switch (format) {
      case 'plain':
        textToCopy = content.replace(/[*_`~]/g, ''); // Strip markdown
        break;
      case 'markdown':
        textToCopy = content; // Keep as-is
        break;
      case 'rich':
        if (metadata) {
          textToCopy = `**${metadata.model}** (${new Date(metadata.timestamp).toLocaleString()})\n\n${content}\n\n---\n*Generated via Oraicle.me*`;
        }
        break;
    }

    const success = await copyToClipboard(textToCopy);
    if (success) {
      setCopied(true);
      toast.success(`📋 ${format === 'plain' ? 'Text' : format === 'markdown' ? 'Markdown' : 'Rich text'} copied!`, {
        duration: 2000,
        icon: '✂️'
      });
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('❌ Copy failed');
    }
    setShowFormats(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setShowFormats(!showFormats)}
        className={`p-1.5 rounded text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all ${className}`}
        title="Copy options"
      >
        {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
      </button>

      {/* Copy format menu */}
      {showFormats && (
        <div className="absolute right-0 top-8 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1 z-50 min-w-[140px]">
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
            <span>With metadata</span>
          </button>
        </div>
      )}
    </div>
  );
};

// Code block with copy functionality
const CodeBlock: React.FC<{ code: string; language?: string }> = ({ code, language }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    const success = await copyToClipboard(code);
    if (success) {
      setCopied(true);
      toast.success('📋 Code copied!', { duration: 1500 });
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="relative group">
      <div className="flex items-center justify-between bg-gray-800 text-gray-300 px-3 py-1 text-xs rounded-t">
        <span>{language || 'Code'}</span>
        <button
          onClick={handleCopyCode}
          className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-700 rounded"
          title="Copy code"
        >
          {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
        </button>
      </div>
      <pre className="bg-gray-900 text-gray-100 p-3 rounded-b overflow-x-auto">
        <code>{code}</code>
      </pre>
    </div>
  );
};

// Export Button Component
const ExportButton: React.FC = () => {
  const { messages } = useChat();
  
  const exportConversation = (format: 'markdown' | 'json') => {
    if (messages.length === 0) {
      toast.error('No conversation to export');
      return;
    }

    let content = '';
    const timestamp = new Date().toISOString().split('T')[0];
    
    if (format === 'markdown') {
      content = `# Chat Conversation - ${timestamp}\n\n`;
      messages.forEach((msg, index) => {
        const role = msg.role === 'user' ? '**You**' : '**Assistant**';
        content += `${role}: ${msg.content}\n\n---\n\n`;
      });
    } else {
      content = JSON.stringify(messages, null, 2);
    }
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chat-conversation-${timestamp}.${format === 'markdown' ? 'md' : 'json'}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast.success(`Conversation exported as ${format.toUpperCase()}`);
  };

  return (
    <button
      onClick={() => exportConversation('markdown')}
      className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
      title="Export Conversation"
    >
      <Download className="w-5 h-5" />
    </button>
  );
};

// Neutral system prompt - no hardcoded assumptions
const DEFAULT_SYSTEM_PROMPT = `You are an AI assistant. Respond to the user's query using the available tools and data.`;

// Neutral system prompt presets - minimal and objective
const SYSTEM_PROMPTS = {
  default: {
    name: "Generic Assistant",
    description: "Basic AI assistant for testing",
    prompt: DEFAULT_SYSTEM_PROMPT
  }
};

// ✅ NEUTRAL: Removed hardcoded legacy system prompt and ticker mappings
// AI coders should implement their own logic for testing

// Professional Stop Button Component - Industry Standard
const StopButton: React.FC<{
  onClick: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'inline' | 'floating';
  showText?: boolean;
}> = ({ onClick, className = '', size = 'md', variant = 'inline', showText = true }) => {
  const sizeClasses = {
    sm: 'p-1.5 text-xs',
    md: 'p-2 text-sm',
    lg: 'p-2.5 text-base'
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  const baseClasses = `
    group relative inline-flex items-center justify-center
    bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700
    text-white font-medium rounded-xl
    transition-all duration-200 ease-out
    shadow-sm hover:shadow-md active:shadow-lg
    transform hover:scale-105 active:scale-95
    focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:ring-offset-2 dark:focus:ring-offset-gray-800
    disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
    ${sizeClasses[size]}
    ${variant === 'floating' ? 'shadow-lg hover:shadow-xl' : ''}
    ${className}
  `;

  return (
    <button
      onClick={onClick}
      className={baseClasses}
      title="Stop AI response"
      aria-label="Stop AI response generation"
    >
      {/* Ripple effect on click */}
      <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 group-active:opacity-100 transition-opacity duration-150" />
      
      {/* Professional stop icon with subtle animation */}
      <div className="relative flex items-center space-x-1.5">
        <div className="relative">
          <StopIcon className={`${iconSizes[size]} transition-transform duration-200 group-hover:scale-110`} />
          {/* Subtle pulse animation */}
          <div className="absolute inset-0 rounded-full bg-red-400/30 animate-ping opacity-0 group-hover:opacity-100" />
        </div>
        {showText && (
          <span className="font-semibold tracking-wide">
            Stop
          </span>
        )}
      </div>
    </button>
  );
};

// Tool-supported models for Platform AI Agents
const platformToolSupportedModels = [
  {
    id: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
    name: '🚀 Llama 4 Maverick',
    provider: 'Meta',
    description: 'Massive context window model for long document processing'
  },
  {
    id: 'Qwen/Qwen3-235B-A22B-Thinking-2507',
    name: '🧠 Qwen3 235B Thinking',
    provider: 'Qwen',
    description: 'Latest Qwen model with thinking capabilities and advanced reasoning'
  },
  {
    id: 'deepseek-ai/DeepSeek-R1-0528',
    name: '🔍 DeepSeek R1',
    provider: 'DeepSeek',
    description: 'Advanced reasoning model for complex problem solving'
  },
  {
    id: 'deepseek-ai/DeepSeek-R1',
    name: '🔍 DeepSeek R1 Base',
    provider: 'DeepSeek',
    description: 'Base DeepSeek model for general reasoning tasks'
  },
  {
    id: 'mistralai/Mistral-Large-Instruct-2411',
    name: '🌪️ Mistral Large',
    provider: 'Mistral',
    description: 'Large Mistral model for advanced reasoning and analysis'
  },
  {
    id: 'mistralai/Ministral-8B-Instruct-2410',
    name: '🌪️ Mistral Ministral',
    provider: 'Mistral',
    description: 'Efficient Mistral model with tool support'
  },
  {
    id: 'Qwen/Qwen3-235B-A22B-FP8',
    name: '🧠 Qwen3 235B FP8',
    provider: 'Qwen',
    description: 'High-performance Qwen model with FP8 optimization'
  },
  {
    id: 'Intel/Qwen3-Coder-480B-A35B-Instruct-int4-mixed-ar',
    name: '💻 Qwen3 Coder',
    provider: 'Intel',
    description: 'Specialized coding model with advanced tool support'
  },
  {
    id: 'google/gemma-3-27b-it',
    name: '💎 Gemma 3 27B',
    provider: 'Google',
    description: 'Google\'s advanced Gemma model with instruction tuning'
  },
  {
    id: 'bespokelabs/Bespoke-Stratos-32B',
    name: '🎯 Bespoke Stratos',
    provider: 'Bespoke Labs',
    description: 'Specialized model for targeted applications'
  },
  {
    id: 'CohereForAl/aya-expanse-32b',
    name: '🌟 Aya Expanse',
    provider: 'Cohere',
    description: 'Cohere\'s expansive model with broad capabilities'
  }
];

const ChatInterface: React.FC = () => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [showMobileSettings, setShowMobileSettings] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isAPIModalOpen, setIsAPIModalOpen] = useState(false);
  const [isDarkMode, toggleDarkMode] = useDarkMode();
  const [showCode, setShowCode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // File upload state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [showKnowledgeBaseUpload, setShowKnowledgeBaseUpload] = useState(false);
  const [isAttachmentAreaVisible, setIsAttachmentAreaVisible] = useState(false);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [fileTransparency, setFileTransparency] = useState<any[]>([]);
  const [oracleServices, setOracleServices] = useState<string[]>([]);
  const [serviceMode, setServiceMode] = useState<'models-only' | 'custom-agents'>('models-only');
  const [systemPrompt, setSystemPrompt] = useState<string>('');
  const [showSystemPrompt, setShowSystemPrompt] = useState<boolean>(false);
  const [savedPrompts, setSavedPrompts] = useState<Array<{
    id: string;
    name: string;
    description: string;
    prompt: string;
  }>>([]);
  const [showSystemPromptDropdown, setShowSystemPromptDropdown] = useState<boolean>(false);
  const systemPromptDropdownRef = useRef<HTMLDivElement>(null);
  const [showSavePromptModal, setShowSavePromptModal] = useState<boolean>(false);
  const [newPromptName, setNewPromptName] = useState<string>('');
  const [newPromptDescription, setNewPromptDescription] = useState<string>('');
  const [hasDocumentSessions, setHasDocumentSessions] = useState<boolean>(false);
  const [showPlatformModelDropdown, setShowPlatformModelDropdown] = useState<boolean>(false);

  // Advanced Settings State with persistence
  const [temperature, setTemperature] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('oraicle-temperature');
      return saved ? parseFloat(saved) : 0.3;
    }
    return 0.3;
  });





  // Persist temperature to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('oraicle-temperature', temperature.toString());
    }
  }, [temperature]);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Service Mode State - Core platform functionality
  const [savedAgents, setSavedAgents] = useState<Array<{id: string; name: string; prompt: string}>>([]);
  
  // Website restriction state for Platform AI Agents
  const [selectedSites, setSelectedSites] = useState<string[]>([]);
  
  // Location restriction state for Platform AI Agents
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [webTriggerKeywords, setWebTriggerKeywords] = useState<string[]>([]);
  const [weatherTriggerKeywords, setWeatherTriggerKeywords] = useState<string[]>([]);
  const [translatedWebKeywords, setTranslatedWebKeywords] = useState<any>(null);
  const [translatedWeatherKeywords, setTranslatedWeatherKeywords] = useState<any>(null);
  type DetectionConfig = { matchType: 'substring' | 'word' | 'regex'; minMatches: number };
  const [webDetectionConfig, setWebDetectionConfig] = useState<DetectionConfig>({ matchType: 'word', minMatches: 1 });
  const [weatherDetectionConfig, setWeatherDetectionConfig] = useState<DetectionConfig>({ matchType: 'word', minMatches: 1 });
  const [siteLanguageMode, setSiteLanguageMode] = useState<'global' | 'auto' | 'explicit'>('global');
  const [siteLanguageOverride, setSiteLanguageOverride] = useState<string>('');
  interface OraicleSearchConfig { count: number; offset: number; safesearch: 'off' | 'moderate' | 'strict'; search_lang: string; country: string; result_filter: 'web' | 'news' | 'discussions' | 'all'; text_decorations: boolean; spellcheck: boolean; freshness?: string }
  const [oraicleSearchConfig, setOraicleSearchConfig] = useState<OraicleSearchConfig>({
    count: 10,
    offset: 0,
    safesearch: 'moderate',
    search_lang: 'en',
    country: 'us',
    result_filter: 'web',
    text_decorations: true,
    spellcheck: true
  });
  
  // Real-time metrics
  const [currentCost, setCurrentCost] = useState(0);
  const [requestCount, setRequestCount] = useState(0);

  // Promotional card visibility state
  const [showPromotionalCard, setShowPromotionalCard] = useState(true); // Always start with true to match server
  const [isClient, setIsClient] = useState(false); // Track if we're on client side

  // Handle promotional card close
  const handleClosePromotionalCard = () => {
    console.log('🔘 Close button clicked - dismissing promotional card');
    setShowPromotionalCard(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('promotionalCardDismissed', 'true');
      console.log('💾 Promotional card dismissed state saved to localStorage');
    }
  };

  // Save custom system prompt
  const saveCustomPrompt = (name: string, description: string, prompt: string) => {
    const newPrompt = { 
      id: Date.now().toString(), 
      name, 
      description, 
      prompt 
    };
    const updated = [...savedPrompts, newPrompt];
    setSavedPrompts(updated);
    localStorage.setItem('savedSystemPrompts', JSON.stringify(updated));
    toast.success('Custom prompt saved!');
  };

  // Delete saved prompt
  const deleteSavedPrompt = (id: string) => {
    const updated = savedPrompts.filter(p => p.id !== id);
    setSavedPrompts(updated);
    localStorage.setItem('savedSystemPrompts', JSON.stringify(updated));
    toast.success('Prompt deleted!');
  };

  // Handle click outside system prompt dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (systemPromptDropdownRef.current && !systemPromptDropdownRef.current.contains(event.target as Node)) {
        setShowSystemPromptDropdown(false);
      }
    }
    
    if (showSystemPromptDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showSystemPromptDropdown]);

  // Check localStorage after hydration to prevent hydration mismatch
  useEffect(() => {
    setIsClient(true);
    if (typeof window !== 'undefined') {
      const isDismissed = localStorage.getItem('promotionalCardDismissed') === 'true';
      setShowPromotionalCard(!isDismissed);
      
      // Load saved system prompts
      const saved = localStorage.getItem('savedSystemPrompts');
      if (saved) {
        try {
          setSavedPrompts(JSON.parse(saved));
        } catch (error) {
          console.error('Failed to load saved prompts:', error);
        }
      }
    }
  }, []);

  // Use the new context - this provides messages, isLoading, etc.
  const { 
    messages, 
    currentConversationId,
    isNewConversation,
    addMessage,
    updateLastMessage,
    startNewChat,
    loadConversation: contextLoadConversation,
    saveCurrentConversation,
    isLoading,
    setIsLoading,
    stopRequest
  } = useChat();

  // Get the old useChat items that we still need
  const { 
    sendMessage: originalSendMessage,
    selectedModel,
    setSelectedModel,
    availableModels,
    enabledOracles,
    toggleOracle,
    isAuthenticated,
    setIsAuthenticated,
    tokenUsage
  } = useChat();

  const { t } = useTranslation();

  // Use oracle services from ChatContext (sidebar oracle selector)
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  
  // Sync selected services with enabled oracles from context
  useEffect(() => {
    setSelectedServices(enabledOracles);
  }, [enabledOracles]);

  // Debug: Log selected services changes
  useEffect(() => {
    console.log('🔮 DEBUG: Selected services changed:', selectedServices);
    console.log('🔮 DEBUG: Enabled oracles from context:', enabledOracles);
  }, [selectedServices, enabledOracles]);

  // Session stats are now computed from messages (see useMemo below)

  // Request debouncing
  const debounceTimeoutRef = useRef<NodeJS.Timeout>();

  // Stop functionality state
  const [canStop, setCanStop] = useState(false);

  // Add model isolation state
  const [isolatedTesting, setIsolatedTesting] = useState(true); // Industry standard: isolated by default
  const [lastSelectedModel, setLastSelectedModel] = useState<string | ModelType>('');

  // Industry Standard: Use stopRequest from context
  const handleStopRequest = () => {
    console.log('🛑 User requested to stop the request');
    stopRequest(); // Use the context's stopRequest function
    setCanStop(false);
    toast.success('Request stopped successfully', { icon: '⏹️' });
  };

  // Debug initial state
  useEffect(() => {
    console.log('🔧 ChatInterface initialized with:', {
      isolatedTesting,
      selectedModel: typeof selectedModel === 'string' ? selectedModel : selectedModel?.id,
      messagesCount: messages?.length || 0
    });
  }, []);

  // Debug state changes
  useEffect(() => {
    console.log('🔧 State change detected:', {
      isolatedTesting,
      isLoading,
      messagesCount: messages?.length || 0,
      selectedModel: typeof selectedModel === 'string' ? selectedModel : selectedModel?.id
    });
  }, [isolatedTesting, isLoading, messages, selectedModel]);

  // Clear conversation when model changes (industry standard for testing)
  useEffect(() => {
    const currentModelId = typeof selectedModel === 'string' ? selectedModel : selectedModel?.id;
    const lastModelId = typeof lastSelectedModel === 'string' ? lastSelectedModel : lastSelectedModel?.id;
    
    if (isolatedTesting && currentModelId && lastModelId && currentModelId !== lastModelId) {
      console.log('🧹 ISOLATED TESTING: Model changed - clearing conversation');
      console.log(`🔄 ${lastModelId} → ${currentModelId}`);
      console.log('🧪 Isolated Testing Mode: ENABLED');
      
      // Cancel any ongoing requests before clearing
      if (abortControllerRef.current) {
        console.log('🛑 Cancelling ongoing request before model switch');
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      
      // Small delay to ensure request is cancelled
      setTimeout(() => {
        // Clear conversation for clean model testing
        startNewChat();
        
        // Show notification to user
        toast.success(`🧪 Isolated Testing: Switched to ${currentModelId.split('/').pop()} - Fresh conversation`, {
          duration: 4000,
          icon: '🔬'
        });
      }, 100);
      
    } else if (!isolatedTesting && currentModelId && lastModelId && currentModelId !== lastModelId) {
      console.log('💬 CONVERSATION MODE: Model changed - preserving history');
      console.log(`🔄 ${lastModelId} → ${currentModelId}`);
      console.log('💭 Conversation Mode: ENABLED - History preserved');
      
      toast.success(`💬 Conversation Mode: Switched to ${currentModelId.split('/').pop()} - History preserved`, {
        duration: 4000,
        icon: '🔗'
      });
    }
    
    setLastSelectedModel(selectedModel);
  }, [selectedModel, isolatedTesting, startNewChat, lastSelectedModel]);

  // Industry standard: Model testing mode toggle
  const toggleTestingMode = () => {
    const newMode = !isolatedTesting;
    setIsolatedTesting(newMode);
    
    console.log(`🔧 Testing mode changed: ${isolatedTesting ? 'Conversation' : 'Isolated'} → ${newMode ? 'Isolated' : 'Conversation'}`);
    
    if (newMode) {
      // Switching TO isolated mode - clear conversation
      startNewChat();
      toast.success('🧪 Isolated Testing Mode: Each model starts fresh - Perfect for A/B testing!', { 
        duration: 4000,
        icon: '🔬'
      });
    } else {
      toast.success('💬 Conversation Mode: History preserved across model switches', { 
        duration: 4000,
        icon: '🔗'
      });
    }
  };

  // Optimized form submission with industry standards
  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const messageText = input.trim();
    setInput(''); // Clear input immediately (optimistic UI)

    console.log('🚀 =================== FORM SUBMIT ===================');
    console.log('📝 Message text:', messageText);
    console.log('🤖 Selected model:', selectedModel);
    console.log('🔮 Service mode:', serviceMode);
    console.log('🔮 Selected oracle services:', selectedServices);
    console.log('🧠 System prompt:', systemPrompt);
    console.log('📎 Selected files:', selectedFiles.length);

    try {
      // Prepare options based on service mode
      const options: any = {};
      
      // Add oracles for ALL modes (they all support oracles now)
      options.oracleServices = selectedServices;
      console.log('🔮 DEBUG: Oracle services being sent in options:', selectedServices);
      
      // Add files if any are selected and model supports them
      if (selectedFiles.length > 0 && modelSupportsFiles) {
        console.log('🔍 Adding files to message options:', selectedFiles.length, 'files');
        console.log('🔍 Files:', selectedFiles.map(f => ({ name: f.name, type: f.type, size: f.size })));
        options.files = selectedFiles;
      } else {
        console.log('🔍 No files to add - selectedFiles:', selectedFiles.length, 'modelSupportsFiles:', modelSupportsFiles);
        console.log('🔍 Current model ID:', currentModelId);
        console.log('🔍 Selected files:', selectedFiles.map(f => ({ name: f.name, type: f.type, size: f.size })));
      }
      
      // Add system prompt unless in RAW testing (models-only + isolated)
      const allowSystemPrompt = !(serviceMode === 'models-only' && isolatedTesting);
      if (allowSystemPrompt && systemPrompt.trim()) {
        options.systemPrompt = systemPrompt.trim();
      }
      
      // Add advanced settings
      options.temperature = temperature;
      
      // Add service mode for backend processing  
      options.serviceMode = serviceMode;

      // Add website restrictions for Platform AI Agents
      console.log('🔍 DEBUG: Current service mode:', serviceMode);
      console.log('🔍 DEBUG: Selected locations:', selectedLocations);
      console.log('🔍 DEBUG: Selected sites:', selectedSites);
      
      if (serviceMode === 'custom-agents' && selectedSites.length > 0) {
        options.websiteRestrictions = selectedSites;
        console.log('🌐 Website restrictions being sent:', selectedSites);
      }
      
      if (serviceMode === 'custom-agents' && selectedLocations.length > 0) {
        options.locationRestrictions = selectedLocations;
        console.log('🌤️ Location restrictions being sent:', selectedLocations);
      } else {
        console.log('❌ Location restrictions NOT sent - serviceMode:', serviceMode, 'selectedLocations length:', selectedLocations.length);
      }

      // Add web oracle trigger keywords for Platform AI Agents
      if (serviceMode === 'custom-agents' && webTriggerKeywords.length > 0) {
        options.webTriggerKeywords = webTriggerKeywords;
        console.log('🔍 Web oracle trigger keywords being sent:', webTriggerKeywords);
      } else {
        console.log('❌ Web oracle trigger keywords NOT sent - serviceMode:', serviceMode, 'webTriggerKeywords length:', webTriggerKeywords.length);
      }

      // Add weather oracle trigger keywords for Platform AI Agents
          if (serviceMode === 'custom-agents' && weatherTriggerKeywords.length > 0) {
      options.weatherTriggerKeywords = weatherTriggerKeywords;
      console.log('🌤️ Weather oracle trigger keywords being sent:', weatherTriggerKeywords);
    } else {
      console.log('❌ Weather oracle trigger keywords NOT sent - serviceMode:', serviceMode, 'weatherTriggerKeywords length:', weatherTriggerKeywords.length);
    }

    // Add translated keywords if available
    if (serviceMode === 'custom-agents' && translatedWebKeywords) {
      options.translatedWebKeywords = translatedWebKeywords;
      console.log('🌍 Translated web keywords being sent:', translatedWebKeywords);
    }
    
    if (serviceMode === 'custom-agents' && translatedWeatherKeywords) {
      options.translatedWeatherKeywords = translatedWeatherKeywords;
      console.log('🌤️ Translated weather keywords being sent:', translatedWeatherKeywords);
    }

    // Detection configs
    if (serviceMode === 'custom-agents') {
      options.detectionConfigs = {
        web: webDetectionConfig,
        weather: weatherDetectionConfig
      };
      console.log('🛠️ Detection configs sent:', options.detectionConfigs);
    }

    // Website restriction language behavior
    if (serviceMode === 'custom-agents') {
      options.restrictedSiteLanguage = {
        mode: siteLanguageMode,
        explicit: siteLanguageOverride || undefined
      };
      console.log('🌐 Restricted site language prefs:', options.restrictedSiteLanguage);
    }

      // Add Oraicle Search configuration for Platform AI Agents
      if (serviceMode === 'custom-agents') {
        options.oraicleSearchConfig = oraicleSearchConfig;
        console.log('🔧 Oraicle Search config being sent:', oraicleSearchConfig);
      } else {
        console.log('❌ Oraicle Search config NOT sent - serviceMode:', serviceMode);
      }

      console.log('🔍 Final options being sent to sendMessage:', options);

      // Use the context's sendMessage which has all the conversation saving logic
      await originalSendMessage(messageText, options);
      
      // Clear files after successful submission
      setSelectedFiles([]);
      
      // Session stats are now automatically computed from messages

      console.log('✅ Message sent successfully via context with service mode:', serviceMode);

    } catch (error) {
      console.error('❌ Error in form submission:', error);
      toast.error(`Failed to send message: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // Input handlers
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    
    // Auto-resize textarea with industry-standard sizing
    const textarea = e.target;
    textarea.style.height = 'auto';
    const maxHeight = isMobile ? 120 : 160;
    textarea.style.height = Math.min(textarea.scrollHeight, maxHeight) + 'px';
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleFormSubmit(e as any);
    }
  };

  // 🖼️ Handle paste events for image uploads
  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      
      // Check if pasted item is an image
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        
        const file = item.getAsFile();
        if (!file) continue;

        // Validate file size (20MB limit for images)
        if (file.size > 20 * 1024 * 1024) {
          toast.error('Image too large. Maximum size: 20MB');
          continue;
        }

        // Generate a filename for the pasted image
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const extension = file.type.split('/')[1] || 'png';
        const filename = `pasted-image-${timestamp}.${extension}`;
        
        // Create a new File object with the filename
        const imageFile = new File([file], filename, { type: file.type });
        
        console.log('🖼️ Image pasted:', {
          name: filename,
          type: file.type,
          size: file.size,
          sizeMB: (file.size / (1024 * 1024)).toFixed(2)
        });

        // Add the image to selected files
        const newFiles = [...selectedFiles, imageFile];
        setSelectedFiles(newFiles);
        
        // Show success message
        toast.success(`Image "${filename}" added to upload queue`);
        
        // Update the input to indicate image was added
        setInput(prev => prev + `\n[📷 Image: ${filename}]`);
        
        break; // Only handle the first image
      }
    }
  };

  // New chat handler
  const handleNewChat = () => {
    startNewChat();
    setIsHistoryOpen(false);
    setInput('');
  };

  // Load conversation handler
  const handleLoadConversation = (conversation: StoredConversation) => {
    contextLoadConversation(conversation);
    setIsHistoryOpen(false);
  };

  // Detect mobile devices
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);
    
    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);

  // Auto-focus input on component mount and after messages
  useEffect(() => {
    if (inputRef.current && !isLoading) {
      inputRef.current.focus();
    }
  }, [isLoading]); // Refocus when loading state changes

  // Auto-focus on input after closing mobile settings
  useEffect(() => {
    if (!showMobileSettings && inputRef.current) {
      setTimeout(() => {
        if (inputRef.current) {
        inputRef.current.focus();
        }
      }, 100);
    }
  }, [showMobileSettings]);

  // Close mobile settings when resizing to desktop
  useEffect(() => {
    if (!isMobile) {
      setShowMobileSettings(false);
    }
  }, [isMobile]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const estimateRequestCost = () => {
    // Simple cost estimation
    const baseCost = 0.0001;
    const inputLength = input.length;
    return baseCost + (inputLength / 1000) * 0.00001;
  };

  const generateAPICode = () => {
    const currentModel = typeof selectedModel === 'string' 
      ? selectedModel 
      : selectedModel?.id || 'deepseek-ai/DeepSeek-R1';
    
    const enabledOracleNames = Array.isArray(enabledOracles)
      ? enabledOracles.map((oracle: any) => 
          typeof oracle === 'string' ? oracle : oracle?.id || oracle
        ).filter(Boolean)
      : [];

    return `fetch('/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    messages: [{ role: 'user', content: '${input.replace(/'/g, "\\'")}' }]
  })
});`;
  };

  const copyAPICode = () => {
    const code = generateAPICode();
    navigator.clipboard.writeText(code);
    toast.success('API code copied to clipboard!');
  };

  // Fix the oracle count display in the UI header
  const activeOracleCount = enabledOracles?.length || 0;

  // Save conversation when user leaves the page
  useEffect(() => {
    const handleBeforeUnload = async () => {
      if (messages.length > 0) {
        await saveCurrentConversation();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [messages, saveCurrentConversation]);

  // Update the handleClearChat function to use context
  const handleClearChat = () => {
    startNewChat(); // This will clear messages and start fresh
    setInput('');
  };

  // Check if we have document sessions
  useEffect(() => {
    const hasSessions = messages.some(msg => msg.metadata?.documentSessionId);
    setHasDocumentSessions(hasSessions);
    console.log('📁 Document sessions detected:', hasSessions);
  }, [messages]);

  // File handling functions
  const handleFilesSelected = (files: File[]) => {
    console.log('🔍 ChatInterface: handleFilesSelected called with', files.length, 'files');
    console.log('🔍 Files:', files.map(f => ({ name: f.name, type: f.type, size: f.size })));
    console.log('🔍 Current selected files before:', selectedFiles.length);
    
    setSelectedFiles(prev => {
      const newFiles = [...prev, ...files];
      console.log('🔍 New selected files count:', newFiles.length);
      return newFiles;
    });
    
    setShowFileUpload(false); // Hide upload area after selection
    console.log('🔍 File upload area hidden');
  };

  // Auto-close file upload when no files selected
  const handleFileUploadClose = () => {
    console.log('🔍 ChatInterface: Auto-closing file upload area');
    setShowFileUpload(false);
    // Also close the entire attachment area if no files are selected
    if (selectedFiles.length === 0) {
      setIsAttachmentAreaVisible(false);
    }
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleClearFiles = () => {
    setSelectedFiles([]);
  };

  const handlePreviewFile = (file: File) => {
    setPreviewFile(file);
  };

  const handleClosePreview = () => {
    setPreviewFile(null);
  };

  const handleRemoveFileFromPreview = () => {
    if (previewFile) {
      const index = selectedFiles.findIndex(f => f.name === previewFile.name);
      if (index !== -1) {
        handleRemoveFile(index);
      }
      setPreviewFile(null);
    }
  };

  // Check if current model supports file uploads
  const currentModelId: string = typeof selectedModel === 'string' ? selectedModel : selectedModel.id;
  const modelSupportsFiles = supportsFileUpload(currentModelId);
  
  console.log('🔍 ChatInterface: Current model:', currentModelId);
  console.log('🔍 ChatInterface: Model supports files:', modelSupportsFiles);
  console.log('🔍 ChatInterface: Selected files count:', selectedFiles.length);

  // --- SESSION-WIDE STATS AGGREGATION ---
  const sessionStats = useMemo(() => {
    // Only count assistant messages (responses)
    const assistantMessages = messages.filter(m => m.role === 'assistant');
    let totalCost = 0;
    let totalTokens = 0;
    let pdfParsingCost = 0;
    let visionUsageCost = 0;
    let totalSessionCost = 0;
    let oracleTotalCost = 0;
    let kbTotalCost = 0;
    let hostingTotalCost = 0;
    let kbTestingSeen = false;
    let hostingTestingSeen = false;
    const oraclesUsed = new Set<string>();
    const modelsUsed = new Set<string>();
    let requests = 0;
    // Per-oracle/model breakdowns
    const oracleStats: Record<string, { calls: number; tokens: number; cost: number }> = {};
    const modelStats: Record<string, { calls: number; tokens: number; cost: number }> = {};

    console.log('🔍 SessionDashboard: Processing', assistantMessages.length, 'assistant messages');

    for (const msg of assistantMessages) {
      requests++;
      // Cost: prefer top-level cost, fallback to metadata
      const cost = typeof msg.cost === 'number' ? msg.cost : (msg.metadata?.cost || 0);
      totalCost += cost;
      // Tokens: try metadata.tokens.total, fallback to 0
      const tokens = msg.metadata?.tokens?.total || 0;
      totalTokens += tokens;
      
      // PDF Parsing costs
      if (msg.metadata?.pdfParsing?.cost) {
        pdfParsingCost += msg.metadata.pdfParsing.cost;
      }
      
      // Vision usage costs
      if (msg.metadata?.visionUsage?.cost) {
        visionUsageCost += msg.metadata.visionUsage.cost;
      }
      
      // Total session cost
      if (msg.metadata?.totalSessionCost) {
        totalSessionCost = Math.max(totalSessionCost, msg.metadata.totalSessionCost);
      }
      // Include oracle billing if provided
      if (msg.metadata?.oracleBilling?.total_usd) {
        totalSessionCost += msg.metadata.oracleBilling.total_usd;
        oracleTotalCost += msg.metadata.oracleBilling.total_usd;
      }

      // Include KB and Hosting cost when not in testing epoch
      const kbCost = Number(msg.metadata?.kbBilling?.total_cost_usd || 0);
      const hostingCost = Number(msg.metadata?.hostingCost?.total_hosting_cost_usd || 0);
      const kbTesting = Boolean(msg.metadata?.kbBilling?.testing_mode);
      const hostingTesting = Boolean(msg.metadata?.hostingCost?.testing_mode);
      if (kbTesting) { kbTestingSeen = true; } else { kbTotalCost += kbCost; totalSessionCost += kbCost; }
      if (hostingTesting) { hostingTestingSeen = true; } else { hostingTotalCost += hostingCost; totalSessionCost += hostingCost; }
      
      console.log('🔍 Message cost/tokens:', { cost, tokens, metadata: msg.metadata });
      
      // Oracles: prefer metadata.oracleServices; fallback to servicesUsed; then keys of oracleData
      const oracles = Array.isArray(msg.metadata?.oracleServices) && msg.metadata?.oracleServices!.length > 0
        ? msg.metadata.oracleServices
        : (Array.isArray(msg.servicesUsed) && msg.servicesUsed!.length > 0
            ? msg.servicesUsed
            : (msg.metadata?.oracleData ? Object.keys(msg.metadata.oracleData) : []));
      oracles.forEach((o: string) => {
        oraclesUsed.add(o);
        if (!oracleStats[o]) oracleStats[o] = { calls: 0, tokens: 0, cost: 0 };
        oracleStats[o].calls++;
        oracleStats[o].tokens += tokens;
        // Cost for oracles comes from oracleBilling.by_service if available
      });
      const perService = (msg.metadata?.oracleBilling?.by_service as Record<string, number> | undefined) || {};
      Object.entries(perService).forEach(([svc, amt]) => {
        if (!oracleStats[svc]) oracleStats[svc] = { calls: 0, tokens: 0, cost: 0 };
        oracleStats[svc].cost += Number(amt) || 0;
      });
      // Models: metadata.model or fallback
      if (msg.metadata?.model) {
        const m = msg.metadata.model;
        modelsUsed.add(m);
        if (!modelStats[m]) modelStats[m] = { calls: 0, tokens: 0, cost: 0 };
        modelStats[m].calls++;
        modelStats[m].tokens += tokens;
        modelStats[m].cost += cost;
      }
    }
    
    console.log('🔍 SessionDashboard: Final stats:', { totalCost, totalTokens, requests, pdfParsingCost, visionUsageCost, totalSessionCost });
    
    return {
      requests,
      totalCost,
      totalTokens,
      oraclesUsed: Array.from(oraclesUsed),
      modelsUsed: Array.from(modelsUsed),
      oracleStats,
      modelStats,
      pdfParsingCost,
      visionUsageCost,
      totalSessionCost: totalSessionCost || (totalCost + pdfParsingCost + visionUsageCost),
      oracleTotalCost,
      kbTotalCost,
      hostingTotalCost,
      kbTesting: kbTestingSeen,
      hostingTesting: hostingTestingSeen
    };
  }, [messages]);



  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      {/* Mobile Header - Always visible on mobile */}
      {isMobile && (
        <div className="fixed top-0 left-0 right-0 z-40 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowMobileSettings(true)}
                className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg"
                aria-label="Open settings"
                title="Open settings"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                  <Cpu className="w-4 h-4 text-white" />
                </div>
                <h1 className="text-lg font-bold text-gray-900 dark:text-white">Oraicle</h1>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleNewChat}
                className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg"
                aria-label="New chat"
                title="New chat"
              >
                <Plus className="w-5 h-5" />
              </button>
              <button
                onClick={() => setIsHistoryOpen(true)}
                className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg"
                aria-label="Open history"
                title="Open history"
              >
                <History className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <div className={`${isMobile ? (showMobileSettings ? 'fixed inset-0 z-50' : 'hidden') : 'w-80'} bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col`}>
        {/* Sidebar Header */}
        <div className={`p-6 border-b border-gray-200 dark:border-gray-700 ${isMobile ? 'pt-20' : ''}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                <Cpu className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Settings
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Configure your AI session
                </p>
              </div>
            </div>
            {isMobile && (
              <button 
                onClick={() => setShowMobileSettings(false)}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg"
                aria-label="Close settings"
                title="Close settings"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
       
        {/* Main Controls */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Conditional Controls based on Service Mode */}
          {serviceMode === 'models-only' ? (
            // RAW Response Mode - Show Model Selection and Oracle Services
            <>
              {/* Model Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  AI Model
                </label>
                <ModelSelector 
                  selectedModel={currentModelId} 
                  onModelChange={setSelectedModel}
                  selectedOracles={selectedServices}
                />
              </div>
              
              {/* Oracle Services */}
              <div>
                <OraicleServicesSelector
                  selectedServices={selectedServices}
                  onServicesChange={setSelectedServices}
                  disabled={isLoading}
                />
              </div>
            </>
          ) : (
            // Platform AI Agents Mode - Show Knowledge Base Upload
            <>
              {/* Model Selector for Platform AI Agents - Only Tool-Supported Models */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  AI Model (Tool-Supported)
                </label>
                <ModelSelector
                  selectedModel={typeof selectedModel === 'string' ? selectedModel : selectedModel.id}
                  onModelChange={setSelectedModel}
                  selectedOracles={selectedServices}
                  toolSupportedOnly
                />
              </div>

              {/* Knowledge Base Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Knowledge Base
                </label>
                <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <div className="p-1.5 rounded-lg bg-purple-100 dark:bg-purple-900/50">
                      <FileText className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                        Document Upload
                      </h4>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        Upload PDF and text files to enhance AI responses
                      </p>
                    </div>
                  </div>
                  
                  {/* Upload Area */}
                  <div className="space-y-3">
                    <div 
                      className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center hover:border-purple-400 dark:hover:border-purple-400 transition-colors cursor-pointer"
                      onClick={() => setShowKnowledgeBaseUpload(true)}
                    >
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Drop files here or click to upload
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                        PDF, TXT, DOCX files supported
                      </p>
                    </div>
                    
                    {/* Uploaded Files Preview */}
                    {selectedFiles.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
                          Uploaded Files ({selectedFiles.length})
                        </p>
                        {selectedFiles.map((file, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-600">
                            <div className="flex items-center space-x-2">
                              <FileText className="w-4 h-4 text-gray-500" />
                              <span className="text-xs text-gray-700 dark:text-gray-300 truncate">
                                {file.name}
                              </span>
                            </div>
                            <button
                              onClick={() => handleRemoveFile(index)}
                              className="p-1 text-red-500 hover:text-red-700 rounded"
                              aria-label={`Remove file ${file.name}`}
                              title={`Remove file ${file.name}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  {/* Info Text */}
                  <div className="mt-3 p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-800">
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      💡 Platform AI Agents will automatically use your uploaded documents to provide more relevant and informed responses.
                    </p>
                  </div>
                  
                  {/* Document Management */}
                  <div className="mt-4">
                    <KnowledgeBaseDocuments userId="demo-user" />
                  </div>
                </div>
              </div>

              {/* Website Restrictions */}
              <div>
                <WebsiteRestrictionSelector
                  selectedSites={selectedSites}
                  onSitesChange={setSelectedSites}
                  languageMode={siteLanguageMode}
                  languageOverride={siteLanguageOverride}
                  onLanguageModeChange={setSiteLanguageMode}
                  onLanguageOverrideChange={setSiteLanguageOverride}
                  disabled={isLoading}
                />
              </div>

              {/* Web Oracle Trigger Settings */}
              <div>
          <WebOracleTriggerSelector
                  triggerKeywords={webTriggerKeywords}
                  onTriggerKeywordsChange={setWebTriggerKeywords}
            onTranslationComplete={setTranslatedWebKeywords}
            detectionConfig={webDetectionConfig}
            onDetectionConfigChange={setWebDetectionConfig}
                  disabled={isLoading}
                />
              </div>

              {/* Weather Oracle Trigger Settings */}
              <div>
          <WeatherTriggerSelector
                  keywords={weatherTriggerKeywords}
                  onKeywordsChange={setWeatherTriggerKeywords}
            onTranslationComplete={setTranslatedWeatherKeywords}
            detectionConfig={weatherDetectionConfig}
            onDetectionConfigChange={setWeatherDetectionConfig}
                  disabled={isLoading}
                />
              </div>

              {/* Oraicle Search Configuration */}
              <div>
                <OraicleSearchConfigSelector
                  config={oraicleSearchConfig}
                  onConfigChange={setOraicleSearchConfig}
                  disabled={isLoading}
                />
              </div>

              {/* Location Restrictions */}
              <div>
                <LocationRestrictionSelector
                  selectedLocations={selectedLocations}
                  onLocationsChange={setSelectedLocations}
                  disabled={isLoading}
                />
              </div>
            </>
          )}
          
          {/* System Prompt Selector - Hidden in RAW testing (models-only + isolated) */}
          {!(serviceMode === 'models-only' && isolatedTesting) && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              System Prompt
            </label>
            
            {/* System Prompt Dropdown */}
            <div className="relative" ref={systemPromptDropdownRef}>
              <button
                onClick={() => setShowSystemPromptDropdown(!showSystemPromptDropdown)}
                className="w-full flex items-center justify-between p-3 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white hover:border-gray-300 dark:hover:border-gray-500 transition-colors"
                aria-haspopup="listbox"
                /* a11y note: some linters flag dynamic aria-expanded; omitting to avoid false-positives */
                title="Select system prompt"
              >
                <span className="truncate">
                  {(() => {
                    // Check if current prompt matches any preset
                    const matchingPreset = Object.entries(SYSTEM_PROMPTS).find(([key, preset]) => 
                      preset.prompt === systemPrompt
                    );
                    
                    if (matchingPreset) {
                      return matchingPreset[1].name;
                    } else if (systemPrompt) {
                      return 'Custom Prompt';
                    } else {
                      return 'Oraicle Assistant (Default)';
                    }
                  })()}
                </span>
                <ChevronDown className={`w-4 h-4 transition-transform ${showSystemPromptDropdown ? 'rotate-180' : ''}`} />
              </button>
              
              {showSystemPromptDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg max-h-80 overflow-y-auto">
                  {/* Preset System Prompts */}
                  <div className="p-2 border-b border-gray-200 dark:border-gray-600 bg-blue-50 dark:bg-blue-900/20">
                    <h4 className="text-xs font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wide">
                      📋 Preset Prompts
                    </h4>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      Industry-standard system prompts
                    </p>
                  </div>
                  
                  {Object.entries(SYSTEM_PROMPTS).map(([key, preset]) => (
                    <div
                      key={key}
                      className="px-3 py-2 text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                      onClick={() => {
                        setSystemPrompt(preset.prompt);
                        setShowSystemPromptDropdown(false);
                        toast.success(`Applied: ${preset.name}`);
                      }}
                    >
                      <div className="font-medium text-gray-900 dark:text-white">
                        {preset.name}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {preset.description}
                      </div>
                    </div>
                  ))}
                  
                  {/* Saved Custom Prompts */}
                  {savedPrompts.length > 0 && (
                    <>
                      <div className="p-2 border-b border-gray-200 dark:border-gray-600 bg-green-50 dark:bg-green-900/20">
                        <h4 className="text-xs font-semibold text-green-700 dark:text-green-300 uppercase tracking-wide">
                          💾 Saved Prompts
                        </h4>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                          Your custom system prompts
                        </p>
                      </div>
                      
                      {savedPrompts.map((saved) => (
                        <div
                          key={saved.id}
                          className="px-3 py-2 text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                          onClick={() => {
                            setSystemPrompt(saved.prompt);
                            setShowSystemPromptDropdown(false);
                            toast.success(`Applied: ${saved.name}`);
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-medium text-gray-900 dark:text-white">
                                {saved.name}
                              </div>
                              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                {saved.description}
                              </div>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteSavedPrompt(saved.id);
                              }}
                              className="p-1 text-red-500 hover:text-red-700 dark:hover:text-red-400 rounded"
                              title={`Delete ${saved.name}`}
                              aria-label={`Delete ${saved.name}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                  
                  {/* Custom Prompt Input */}
                  <div className="p-3 border-t border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50">
                    <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Create Custom Prompt
                    </div>
                    <textarea
                      value={systemPrompt}
                      onChange={(e) => setSystemPrompt(e.target.value)}
                      placeholder="Enter your custom system prompt..."
                      className="w-full p-2 text-xs border border-gray-200 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none"
                      rows={3}
                    />
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {systemPrompt.length} characters
                      </span>
                      <button
                        onClick={() => {
                          if (systemPrompt.trim()) {
                            setNewPromptName('');
                            setNewPromptDescription('');
                            setShowSavePromptModal(true);
                          }
                        }}
                        className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        Save Custom
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Current Prompt Preview */}
            {systemPrompt && (
              <div className="mt-2 p-2 bg-gray-50 dark:bg-gray-700/50 rounded border border-gray-200 dark:border-gray-600">
                <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Current Prompt Preview
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                  {systemPrompt.substring(0, 100)}{systemPrompt.length > 100 ? '...' : ''}
                </div>
              </div>
            )}
          </div>
          )}

          {/* Advanced Settings - Priority 1 Features - Hidden for Platform AI Agents */}
          {serviceMode !== 'custom-agents' && (
            <div className="space-y-4">
              {/* Collapsible Advanced Settings Header */}
              <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 rounded-lg bg-purple-100 dark:bg-purple-900/50">
                      <Zap className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    </div>
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Advanced Settings</h3>
                  </div>
                  <button
                    onClick={() => setShowAdvancedSettings(!showAdvancedSettings)}
                    className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                  >
                    {showAdvancedSettings ? 'Hide' : 'Show'} Advanced
                  </button>
                </div>
              </div>

              {/* Advanced Settings Content */}
              {showAdvancedSettings && (
                <div className="space-y-4 animate-in slide-in-from-top-2 duration-300">
                  {/* Temperature Control */}
                  <TemperatureControl
                    temperature={temperature}
                    onTemperatureChange={setTemperature}
                    selectedModel={typeof selectedModel === 'string' ? selectedModel : selectedModel?.id || selectedModel?.name}
                  />

                </div>
              )}
            </div>
          )}
          
          {/* Industry Standard: Testing Mode Toggle - Hidden for Platform AI Agents */}
          {serviceMode !== 'custom-agents' && (
            <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <div className={`p-1.5 rounded-lg ${isolatedTesting ? 'bg-green-100 dark:bg-green-900/50' : 'bg-blue-100 dark:bg-blue-900/50'}`}>
                    <Terminal className={`w-4 h-4 ${isolatedTesting ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'}`} />
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Testing Mode</h3>
                </div>
                <button
                  onClick={toggleTestingMode}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    isolatedTesting 
                      ? 'bg-green-600 focus:ring-green-500' 
                      : 'bg-blue-600 focus:ring-blue-500'
                  }`}
                  title={isolatedTesting ? 'Currently: Isolated Testing (each model starts fresh)' : 'Currently: Conversation Mode (history preserved)'}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isolatedTesting ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <div className="text-xs">
                {isolatedTesting ? (
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="font-semibold text-green-700 dark:text-green-400">🧪 Isolated Testing Mode</span>
                    </div>
                    <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                      Perfect for A/B testing! Each model starts with a clean slate. Switch models to compare responses to the same prompt.
                    </p>
                    <div className="flex items-center space-x-1 text-green-600 dark:text-green-400">
                      <span className="text-xs">✅ No memory contamination</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="font-semibold text-blue-700 dark:text-blue-400">💬 Conversation Mode</span>
                    </div>
                    <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                      Conversation history is preserved when switching models. Good for continuous discussions.
                    </p>
                    <div className="flex items-center space-x-1 text-blue-600 dark:text-blue-400">
                      <span className="text-xs">🔗 Memory preserved across models</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Service Mode Selector - Compact Sidebar Version - Hidden for Platform AI Agents */}
          {serviceMode !== 'custom-agents' && (
            <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl p-4">
              <div className="flex items-center space-x-2 mb-3">
                <div className={`p-1.5 rounded-lg ${
                  serviceMode === 'models-only' ? 'bg-blue-100 dark:bg-blue-900/50' : 'bg-purple-100 dark:bg-purple-900/50'
                }`}>
                  {serviceMode === 'models-only' ? (
                    <Database className={`w-4 h-4 ${serviceMode === 'models-only' ? 'text-blue-600 dark:text-blue-400' : 'text-purple-600 dark:text-purple-400'}`} />
                  ) : (
                    <Shield className={`w-4 h-4 ${serviceMode === 'custom-agents' ? 'text-purple-600 dark:text-purple-400' : 'text-blue-600 dark:text-blue-400'}`} />
                  )}
                </div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Service Mode</h3>
              </div>
              
              <div className="space-y-2">
                {Object.values(SERVICE_MODES).map((mode) => {
                  const IconComponent = mode.icon;
                  const isSelected = serviceMode === mode.id;
                  
                  return (
                    <button
                      key={mode.id}
                      onClick={() => {
                        setServiceMode(mode.id);
                        toast.success(`Switched to ${mode.name}`);
                      }}
                      className={`w-full p-3 text-left border rounded-lg transition-all hover:shadow-sm ${
                        isSelected
                          ? `border-${mode.color}-500 bg-${mode.color}-50 dark:bg-${mode.color}-900/20`
                          : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                      }`}
                    >
                      <div className="flex items-start space-x-2">
                        <div className={`p-1.5 rounded-md bg-${mode.color}-100 dark:bg-${mode.color}-900/30 flex-shrink-0`}>
                          <IconComponent className={`w-3.5 h-3.5 text-${mode.color}-600 dark:text-${mode.color}-400`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium text-gray-900 dark:text-white text-xs">
                              {mode.name}
                            </h4>
                            {isSelected && (
                              <Check className={`w-3 h-3 text-${mode.color}-600 dark:text-${mode.color}-400`} />
                            )}
                          </div>
                          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                            {mode.description}
                          </p>
                          <div className={`text-xs font-medium text-${mode.color}-600 dark:text-${mode.color}-400 mt-1`}>
                            {mode.pricing}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
            
          {/* Session Dashboard - Always Visible */}
          <SessionDashboard
            selectedModel={currentModelId}
            sessionStats={sessionStats}
          />

        </div>

        {/* Footer Controls */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <LanguageSelector />
            <button
              onClick={() => {
                if (typeof toggleDarkMode === 'function') {
                  toggleDarkMode();
                }
              }}
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <DarkModeIcon />}
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <button
              onClick={() => setShowCode(!showCode)}
              className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
              <Code className="w-4 h-4" />
              <span>{showCode ? 'Hide' : 'Show'} API</span>
            </button>
            <button
              onClick={() => setIsHistoryOpen(true)}
              className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
              <History className="w-4 h-4" />
              <span>History</span>
            </button>
          </div>
        </div>
      </div>
      
      {/* Main Chat Area */}
      <div className={`flex-1 flex flex-col ${isMobile ? 'pt-16' : ''}`}>
        {/* Functional Header with New Chat and History - Hidden on mobile since we have fixed header */}
        {!isMobile && (
          <div className="border-b border-gray-200/50 dark:border-gray-700/50 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm sticky top-0 z-10">
          <div className="flex items-center justify-between px-6 py-4">
            {/* Left: Mobile Menu, Logo, and Navigation */}
            <div className="flex items-center space-x-6">
              {/* Mobile Menu Button */}
              <button
                onClick={() => setShowMobileSettings(true)}
                className="lg:hidden p-2.5 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-xl transition-all hover:bg-gray-100 dark:hover:bg-gray-700/50"
                aria-label="Open settings menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              
              {/* Oracle Logo with improved spacing */}
              <div className="flex items-center">
                <OraicleLogo isDarkMode={!!isDarkMode} />
              </div>
              
              {/* Industry Standard Back Button */}
              <div className="hidden sm:block">
                <a
                  href="https://dash.oraicle.me/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center space-x-2 px-4 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-all duration-200 border border-transparent hover:border-gray-200 dark:hover:border-gray-600"
                >
                  <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
                  <span>Dashboard</span>
                </a>
              </div>
            </div>
            
            {/* Right: Action Buttons with improved design */}
            <div className="flex items-center space-x-3">
              {/* Export Button */}
              <div className="hidden sm:block">
                <ExportButton />
              </div>
              
              {/* History Button - Enhanced */}
              <button
                onClick={() => setIsHistoryOpen(true)}
                className="p-2.5 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-all duration-200 border border-transparent hover:border-gray-200 dark:hover:border-gray-600"
                title="Chat History"
                aria-label="Open chat history"
              >
                <History className="w-4 h-4" />
              </button>
              
              {/* New Chat Button - Industry Standard Design */}
              <button
                onClick={handleNewChat}
                className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-5 py-2.5 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md font-medium border border-transparent hover:border-blue-500/20"
              >
                <PlusCircle className="w-4 h-4" />
                <span className="hidden sm:inline">New Chat</span>
              </button>
            </div>
          </div>
        </div>
        )}

        {/* Chat Messages Area */}
        <div className="flex-1 overflow-y-auto bg-gray-50/50 dark:bg-gray-900/50">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full min-h-[600px] px-4 sm:px-6 lg:px-8">
              <div className="w-full max-w-6xl mx-auto">
                {/* Industry-Standard Welcome Card - Mobile Optimized */}
                {showPromotionalCard && isClient && (
                  <div className="w-full max-w-4xl mx-auto px-2 sm:px-4 lg:px-8">
                    <div 
                      className="relative bg-white/95 dark:bg-gray-900/95 welcome-card-backdrop border border-gray-200/60 dark:border-gray-700/60 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden welcome-card-animate"
                      onClick={(e) => {
                        // Close card when clicking outside the content area
                        if (e.target === e.currentTarget) {
                          handleClosePromotionalCard();
                        }
                      }}
                    >
                      {/* Enhanced Background Gradient */}
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-indigo-50/30 to-purple-50/50 dark:from-blue-900/20 dark:via-indigo-900/10 dark:to-purple-900/20 pointer-events-none" />
                      
                      {/* Close Button - Mobile Accessible Position */}
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          console.log('🔘 Close button clicked - event handled');
                          handleClosePromotionalCard();
                        }}
                        className="absolute top-2 right-2 sm:top-4 sm:right-4 z-[60] p-3 text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-gray-100 rounded-full bg-white/90 dark:bg-gray-800/90 hover:bg-white dark:hover:bg-gray-800 transition-all duration-200 shadow-lg border border-gray-200/50 dark:border-gray-700/50 hover:border-gray-300/50 dark:hover:border-gray-600/50 cursor-pointer min-w-[48px] min-h-[48px] flex items-center justify-center backdrop-blur-sm"
                        aria-label="Close welcome card"
                        type="button"
                        title="Close welcome card"
                      >
                        <X className="w-6 h-6" />
                      </button>
                      
                      <div className="relative z-10 p-4 sm:p-8 lg:p-12">
                        {/* Mobile Close Button in Header */}
                        {isMobile && (
                          <div className="flex justify-end mb-4">
                            <button
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                console.log('🔘 Mobile close button clicked');
                                handleClosePromotionalCard();
                              }}
                              className="p-2 text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-gray-100 rounded-full bg-white/80 dark:bg-gray-800/80 hover:bg-white dark:hover:bg-gray-800 transition-all duration-200 shadow-md border border-gray-200/50 dark:border-gray-700/50 min-w-[40px] min-h-[40px] flex items-center justify-center"
                              aria-label="Close welcome card"
                              type="button"
                              title="Close welcome card"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          </div>
                        )}
                        
                        {/* Header Section */}
                        <div className="text-center mb-6 sm:mb-8 lg:mb-10">
                          {/* Enhanced Icon Container */}
                          <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 mb-4 sm:mb-6 bg-gradient-to-br from-blue-500/10 via-indigo-500/10 to-purple-500/10 dark:from-blue-400/20 dark:via-indigo-400/20 dark:to-purple-400/20 rounded-xl sm:rounded-2xl border border-blue-200/30 dark:border-blue-700/30 shadow-lg">
                            <Code className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 text-blue-600 dark:text-blue-400" />
                      </div>
                      
                          {/* Enhanced Typography */}
                          <h2 className="welcome-title font-bold text-gray-900 dark:text-white mb-3 sm:mb-4 tracking-tight text-xl sm:text-2xl lg:text-3xl">
                            Welcome to{' '}
                            <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                              Oraicle
                            </span>
                      </h2>
                          
                          <p className="text-sm sm:text-base lg:text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto leading-relaxed px-2">
                            The most advanced AI platform with industry-leading models and oracles.{' '}
                            <span className="font-semibold text-gray-900 dark:text-white">
                          {serviceMode === 'models-only' && (isMobile ? 'RAW AI Models & Oracles' : 'RAW Response AI Models & Oracles - Unprocessed data')}
                          {serviceMode === 'custom-agents' && (isMobile ? 'Platform AI Agents' : 'Platform AI Agents - Full service solution')}
                        </span>
                      </p>
                        </div>
                        
                        {/* Enhanced Feature Grid - Mobile Optimized */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                          {/* Best Prices Feature */}
                          <div className="group relative bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm border border-gray-200/60 dark:border-gray-700/60 rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 feature-card-hover hover:border-green-300/60 dark:hover:border-green-600/60">
                            <div className="absolute inset-0 bg-gradient-to-br from-green-50/50 to-emerald-50/50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl sm:rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <div className="relative z-10">
                              <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 mb-3 sm:mb-4 bg-gradient-to-br from-green-100 to-emerald-100 dark:from-green-900/40 dark:to-emerald-900/40 rounded-lg sm:rounded-xl flex items-center justify-center shadow-sm">
                                <DollarSign className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-green-600 dark:text-green-400" />
                          </div>
                              <h3 className="text-base sm:text-lg lg:text-xl font-bold text-gray-900 dark:text-white mb-2 sm:mb-3">Best Prices</h3>
                              <p className="text-xs sm:text-sm lg:text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                                Guaranteed lowest rates with our simple pay-per-use model. No hidden fees, transparent pricing.
                              </p>
                            </div>
                        </div>
                        
                          {/* Oracles Included Feature */}
                          <div className="group relative bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm border border-gray-200/60 dark:border-gray-700/60 rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 feature-card-hover hover:border-purple-300/60 dark:hover:border-purple-600/60">
                            <div className="absolute inset-0 bg-gradient-to-br from-purple-50/50 to-violet-50/50 dark:from-purple-900/20 dark:to-violet-900/20 rounded-xl sm:rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <div className="relative z-10">
                              <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 mb-3 sm:mb-4 bg-gradient-to-br from-purple-100 to-violet-100 dark:from-purple-900/40 dark:to-violet-900/40 rounded-lg sm:rounded-xl flex items-center justify-center shadow-sm">
                                <Search className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-purple-600 dark:text-purple-400" />
                          </div>
                              <h3 className="text-base sm:text-lg lg:text-xl font-bold text-gray-900 dark:text-white mb-2 sm:mb-3">Oracles Included</h3>
                              <p className="text-xs sm:text-sm lg:text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                                Web search & real-time data access included. No separate billing for oracle services.
                              </p>
                            </div>
                        </div>
                        
                          {/* 100% Private Feature */}
                          <div className="group relative bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm border border-gray-200/60 dark:border-gray-700/60 rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 feature-card-hover hover:border-blue-300/60 dark:hover:border-blue-600/60 sm:col-span-2 lg:col-span-1">
                            <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-indigo-50/50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl sm:rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <div className="relative z-10">
                              <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 mb-3 sm:mb-4 bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/40 dark:to-indigo-900/40 rounded-lg sm:rounded-xl flex items-center justify-center shadow-sm">
                                <Shield className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-blue-600 dark:text-blue-400" />
                          </div>
                              <h3 className="text-base sm:text-lg lg:text-xl font-bold text-gray-900 dark:text-white mb-2 sm:mb-3">100% Private</h3>
                              <p className="text-xs sm:text-sm lg:text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                                Your data stays completely private with our zero logging guarantee and enterprise-grade security.
                              </p>
                            </div>
                          </div>
                        </div>
                        
                        {/* Call to Action Section - Mobile Optimized */}
                        <div className="mt-6 sm:mt-8 lg:mt-10 text-center space-y-3">
                          <div className="inline-flex items-center space-x-2 px-3 sm:px-4 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/30 dark:to-indigo-900/30 rounded-full border border-blue-200/50 dark:border-blue-700/50">
                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                            <span className="text-xs sm:text-sm font-medium text-blue-700 dark:text-blue-300">
                              {isMobile ? 'Ready to start? Type below' : 'Ready to get started? Type your message below'}
                            </span>
                          </div>
                          
                          {/* Mobile Close Hint */}
                          {isMobile && (
                            <div className="text-center">
                              <button
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  console.log('🔘 Mobile hint close button clicked');
                                  handleClosePromotionalCard();
                                }}
                                className="inline-flex items-center space-x-2 px-4 py-2 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                                aria-label="Close welcome card"
                                type="button"
                              >
                                <X className="w-4 h-4" />
                                <span>Close welcome card</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Simple welcome message when promotional card is dismissed */}
                {!showPromotionalCard && isClient && (
                  <div className="text-center">
                    <div className="inline-flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 mb-6 bg-gradient-to-br from-blue-500/10 via-indigo-500/10 to-purple-500/10 dark:from-blue-400/20 dark:via-indigo-400/20 dark:to-purple-400/20 rounded-2xl border border-blue-200/30 dark:border-blue-700/30 shadow-lg">
                      <Code className="w-10 h-10 sm:w-12 sm:h-12 text-blue-600 dark:text-blue-400" />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-4 tracking-tight">
                      Welcome to{' '}
                      <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                        Oraicle
                      </span>
                    </h2>
                    <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300 max-w-md mx-auto leading-relaxed">
                      Start a conversation with AI models and oracles
                    </p>
                  </div>
                )}
                
                {/* Loading state while checking localStorage */}
                {!isClient && (
                  <div className="text-center">
                    <div className="inline-flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 mb-6 bg-gradient-to-br from-blue-500/10 via-indigo-500/10 to-purple-500/10 dark:from-blue-400/20 dark:via-indigo-400/20 dark:to-purple-400/20 rounded-2xl border border-blue-200/30 dark:border-blue-700/30 shadow-lg">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-4 tracking-tight">
                      Loading...
                    </h2>
                    <p className="text-base text-gray-600 dark:text-gray-300">
                      Initializing Oraicle platform
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="px-4 py-6 space-y-6">
              {messages.map((message, index) => (
                <ChatMessage 
                  key={message.id}
                  message={message}
                />
              ))}
              
              {/* File Transparency Display */}
              {messages.length > 0 && messages[messages.length - 1]?.metadata?.fileTransparency && (
                <FileTransparencyDisplay 
                  transparencyInfo={messages[messages.length - 1].metadata.fileTransparency}
                  showDetails={true}
                />
              )}
              
              {/* Enhanced loading state */}
              {isLoading && (
                <div className="flex justify-start relative">
                  <div className="message-bubble bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-200/50 dark:border-gray-700/50 px-4 py-3 rounded-2xl shadow-sm">
                    <div className="flex items-center space-x-3">
                      <div className="flex space-x-1">
                        <div className="loading-dot w-2 h-2 bg-blue-500 rounded-full"></div>
                        <div className="loading-dot w-2 h-2 bg-blue-500 rounded-full"></div>
                        <div className="loading-dot w-2 h-2 bg-blue-500 rounded-full"></div>
                      </div>
                      <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                        AI is processing...
                      </span>
                    </div>
                  </div>
                  
                  {/* Floating Stop Button - Industry Standard Position */}
                  <div className="absolute -top-2 -right-2">
                    <StopButton 
                      onClick={handleStopRequest} 
                      size="sm" 
                      variant="floating" 
                      showText={false}
                      className="shadow-lg hover:shadow-xl bg-red-500 hover:bg-red-600"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
        
        {/* Modern Message Input - Oraicle.me Style */}
        <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border-t border-gray-200/50 dark:border-gray-700/50 p-4">
          <form onSubmit={handleFormSubmit} className="max-w-4xl mx-auto">
            {/* File Upload Area */}
            {modelSupportsFiles && (
              <>
                {/* Main Attach Files Button - Always visible when area is hidden */}
                {!isAttachmentAreaVisible && (
                  <div className="mb-4">
                    <button
                      type="button"
                      onClick={() => setIsAttachmentAreaVisible(true)}
                      className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                      <Paperclip className="w-4 h-4" />
                      <span>Attach files</span>
                    </button>
                  </div>
                )}

                {/* File Upload Section - Only visible when area is shown */}
                {isAttachmentAreaVisible && (
                  <div className="mb-4">
                    {showFileUpload ? (
                      <div className="relative">
                        <FileUpload
                          selectedModel={currentModelId}
                          onFilesSelected={handleFilesSelected}
                          selectedFiles={selectedFiles}
                          onRemoveFile={handleRemoveFile}
                          onClose={handleFileUploadClose}
                          disabled={isLoading}
                          processingFiles={isLoading}
                          processingProgress={{}}
                        />
                        {/* Close button for the entire file upload area */}
                <button
                          type="button"
                          onClick={() => setIsAttachmentAreaVisible(false)}
                          className="absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  title="Close attachments"
                  aria-label="Close attachments"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {/* File Attachment Button */}
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => setShowFileUpload(true)}
                            className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                          >
                            <Paperclip className="w-4 h-4" />
                            <span>Upload files</span>
                          </button>
                          {/* Close button for the entire file upload area */}
                          <button
                            type="button"
                            onClick={() => setIsAttachmentAreaVisible(false)}
                            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                            title="Close attachments"
                            aria-label="Close attachments"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        {selectedFiles.length > 0 && (
                          <div className="flex items-center space-x-2">
                            <span className="text-sm text-gray-500 dark:text-gray-400">
                              {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''} selected
                            </span>
                            <button
                              type="button"
                              onClick={handleClearFiles}
                              className="text-xs text-red-500 hover:text-red-700 dark:hover:text-red-400 transition-colors"
                            >
                              Clear all
                            </button>
                          </div>
                        )}

                        {/* File Information Display */}
                        {selectedFiles.length > 0 && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                Attached Files
                              </h4>
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                {selectedFiles.length} of {getMaxFilesPerRequest(currentModelId)} files
                              </span>
                            </div>
                            <div className="space-y-2">
                              {selectedFiles.map((file, index) => (
                                <FileInfo
                                  key={`${file.name}-${index}`}
                                  file={file}
                                  onRemove={() => handleRemoveFile(index)}
                                  onPreview={() => handlePreviewFile(file)}
                                  showActions={true}
                                  compact={false}
                                />
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            <div className="relative">
              {/* Enhanced Input Field - Mobile Optimized */}
              <div className="modern-input relative bg-gray-50/50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500/50">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleInputKeyDown}
                  onPaste={handlePaste}
                  placeholder={
                    isMobile 
                      ? (serviceMode === 'models-only' 
                          ? `Ask anything - direct AI response${supportsFileUpload(currentModelId) ? ' • Upload files' : ''}`
                          : `Ask your AI agent${supportsFileUpload(currentModelId) ? ' • Upload files' : ''}`)
                      : (serviceMode === 'models-only' 
                          ? `Ask anything - get direct AI responses with real-time data${supportsFileUpload(currentModelId) ? ' • Paste images or upload files' : ''}`
                          : `Ask your AI agent${systemPrompt ? ': ' + systemPrompt.split('.')[0].substring(0, 30) + '...' : ' - powered by custom prompts and real-time data'}${supportsFileUpload(currentModelId) ? ' • Paste images or upload files' : ''}`)
                  }
                  className={`w-full px-4 sm:px-6 py-2 sm:py-3 pr-14 sm:pr-16 bg-transparent text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 resize-none border-0 focus:ring-0 focus:outline-none font-medium text-base leading-6 ${isMobile ? 'min-h-10 max-h-30' : 'min-h-11 max-h-40'}`}
                  rows={1}
                  disabled={isLoading}
                  maxLength={4000}
                />
                
                {/* Modern Send Button - Mobile Optimized */}
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="pro-button modern-button absolute right-2 sm:right-3 top-1/2 transform -translate-y-1/2 p-1.5 sm:p-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm disabled:shadow-none"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
                
                {/* Industry Standard Stop Button - Shows when loading */}
                {isLoading && (
                  <div className="absolute right-14 top-1/2 transform -translate-y-1/2">
                    <StopButton 
                      onClick={handleStopRequest} 
                      size="sm" 
                      variant="floating" 
                      showText={false}
                      className="shadow-lg hover:shadow-xl"
                    />
                  </div>
                )}
              </div>
              
              {/* Enhanced Input Meta - Mobile Optimized */}
              <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs space-y-2 sm:space-y-0">
                <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-gray-500 dark:text-gray-400">
                  {!isMobile && (
                    <>
                      <span className="flex items-center space-x-1">
                        <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs font-mono">↵</kbd>
                        <span>send</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs font-mono">⇧↵</kbd>
                        <span>new line</span>
                      </span>
                      {supportsFileUpload(currentModelId) && (
                        <span className="flex items-center space-x-1">
                          <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs font-mono">Ctrl+V</kbd>
                          <span>paste image</span>
                        </span>
                      )}
                    </>
                  )}
                  {/* Service Mode Indicator */}
                  <span className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${
                    serviceMode === 'models-only' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' :
                    'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                  }`}>
                    {serviceMode === 'models-only' && <Database className="w-3 h-3" />}
                    {serviceMode === 'custom-agents' && <Shield className="w-3 h-3" />}
                    <span>
                      {serviceMode === 'models-only' && (isMobile ? 'RAW' : 'RAW Response')}
                      {serviceMode === 'custom-agents' && (isMobile ? 'Agent' : 'Platform Agent')}
                    </span>
                  </span>
                </div>
                
                <div className="flex items-center justify-between sm:justify-end space-x-4 text-gray-500 dark:text-gray-400">
                  <span className={input.length > 3500 ? 'text-orange-500' : ''}>{input.length}/4000</span>
                  <span className="text-green-600 dark:text-green-400">~${estimateRequestCost().toFixed(6)}</span>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Document Sessions Panel */}
      {hasDocumentSessions && (
        <DocumentSessionHandler
          onSessionSearch={(sessionId, query) => {
            console.log(`🔍 Session search: ${sessionId} for "${query}"`);
            // This could trigger a new message or update the current input
            setInput(`Search in document: ${query}`);
          }}
        />
      )}

      {/* Modals and Overlays */}
      {isHistoryOpen && (
        <ChatHistory 
          onClose={() => setIsHistoryOpen(false)}
          onLoadConversation={handleLoadConversation}
          currentConversationId={currentConversationId || undefined}
        />
      )}
      
      {/* File Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                File Preview: {previewFile.name}
              </h3>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleRemoveFileFromPreview}
                  className="p-2 text-red-500 hover:text-red-700 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                  title="Remove file from preview"
                  aria-label="Remove file from preview"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={handleClosePreview}
                  className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg"
                  title="Close preview"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 overflow-auto max-h-[calc(80vh-80px)]">
              <FilePreview file={previewFile} onClose={handleClosePreview} />
            </div>
          </div>
        </div>
      )}
      
      {/* Save Custom Prompt Modal */}
      {showSavePromptModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Save Custom Prompt
              </h3>
              <button
                onClick={() => setShowSavePromptModal(false)}
                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded"
                title="Close"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Prompt Name
                </label>
                <input
                  type="text"
                  value={newPromptName}
                  onChange={(e) => setNewPromptName(e.target.value)}
                  placeholder="e.g., My Custom Assistant"
                  className="w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <input
                  type="text"
                  value={newPromptDescription}
                  onChange={(e) => setNewPromptDescription(e.target.value)}
                  placeholder="e.g., Specialized assistant for my needs"
                  className="w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              
              <div className="flex items-center justify-end space-x-3 pt-4">
                <button
                  onClick={() => setShowSavePromptModal(false)}
                  className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (newPromptName.trim() && systemPrompt.trim()) {
                      saveCustomPrompt(
                        newPromptName.trim(),
                        newPromptDescription.trim() || 'Custom system prompt',
                        systemPrompt
                      );
                      setShowSavePromptModal(false);
                      setShowSystemPromptDropdown(false);
                    }
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Save Prompt
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Knowledge Base Upload Modal */}
      {showKnowledgeBaseUpload && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-900/50 rounded-lg">
                  <FileText className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Knowledge Base Upload
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Upload documents to enhance AI responses
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowKnowledgeBaseUpload(false)}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg transition-colors"
                title="Close document upload"
                aria-label="Close document upload"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <KnowledgeBaseUpload
                onUploadComplete={(documentId) => {
                  console.log('✅ Knowledge base document uploaded:', documentId);
                  toast.success('Document uploaded successfully!');
                }}
                onUploadError={(error) => {
                  console.error('❌ Knowledge base upload error:', error);
                  toast.error(`Upload failed: ${error}`);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatInterface;