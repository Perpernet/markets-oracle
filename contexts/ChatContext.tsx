import React, { createContext, useContext, useState, useEffect, ReactNode, useRef, useCallback } from 'react';
import { chatApi } from '../services/api';
import { models } from '../models/models';
import { v4 as uuidv4 } from 'uuid';
import { chatDB, getChatHistoryEnabled, StoredConversation } from '../utils/chatStorage';
import axios from 'axios';

// Type definitions
interface ChatContextProps {
  messages: any[];
  sendMessage: (content: string, options?: Record<string, any>) => Promise<void>;
  isLoading: boolean;
  availableModels: any[];
  selectedModel: string | ModelType;
  setSelectedModel: (model: string | ModelType) => void;
  enabledOracles: string[];
  toggleOracle: (oracle: string) => void;
  tokenUsage: {
    input: number;
    output: number;
    total: number;
    cost: {
      input: number;
      output: number;
      total: number;
    };
  };
  isAuthenticated: boolean;
  setIsAuthenticated: (authenticated: boolean) => void;
  loadConversation: (conversation: StoredConversation) => void;
  saveCurrentConversation: () => Promise<void>;
  clearCurrentConversation: () => void;
  conversations: StoredConversation[];
  loadAllConversations: () => Promise<StoredConversation[]>;
  currentConversationId: string | null;
  isNewConversation: boolean;
  addMessage: (message: Message) => void;
  updateLastMessage: (content: string) => void;
  startNewChat: () => void;
  setIsLoading: (loading: boolean) => void;
  stopRequest: () => void;
}

const ChatContext = createContext<ChatContextProps | undefined>(undefined);

export { ChatContext };

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

interface ChatProviderProps {
  children: ReactNode;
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
    oracleServices?: string[];
    error?: boolean;
    noResponse?: boolean;
    oracleEnrichment?: string;
    files?: any[]; // Added for file information
    fileTransparency?: any[]; // Added for transparency information
    serviceMode?: string; // Added for service mode tracking
    systemPrompt?: string; // Added for system prompt tracking
    // PDF parsing and vision usage tracking
    pdfParsing?: {
      cost: number;
      description: string;
    };
    visionUsage?: {
      tokens: number;
      cost: number;
      model: string;
    };
    totalSessionCost?: number;
  };
}

interface MessageMetadata {
  model?: string;
  oracles?: string[];
}

interface ModelType {
  id: string;
  name?: string;
  isCaptainAgent?: boolean;
}

interface Model {
  id: string;
  name: string;
  provider?: string;
  specialties?: string[];
  contextSize?: number;
  strengths?: string[];
}

interface TokenUsage {
  input: number;
  output: number;
  total: number;
  cost: {
    input?: number;
    output?: number;
    total: number;
  };
}

interface ChatContextType {
  // Current conversation state
  messages: Message[];
  currentConversationId: string | null;
  isNewConversation: boolean;
  
  // Actions
  addMessage: (message: Message) => void;
  updateLastMessage: (content: string) => void;
  clearMessages: () => void;
  
  // Conversation management (industry standard)
  startNewChat: () => void;
  loadConversation: (conversation: StoredConversation) => void;
  saveCurrentConversation: () => Promise<void>;
  
  // Loading states
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

// Default models to use when API fails - updated with Llama 4 Maverick as primary
const DEFAULT_MODELS: Model[] = [
  { id: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8', name: '🚀 Llama 4 Maverick', provider: 'Meta', contextSize: 430000, specialties: ['general', 'long-documents'] },
  { id: 'qwen-coder', name: 'Qwen Coder', provider: 'Qwen', contextSize: 128000, specialties: ['coding', 'code-generation'] },
  { id: 'deepseek-r1', name: 'DeepSeek R1', provider: 'DeepSeek', contextSize: 32768, specialties: ['reasoning', 'problem-solving'] },
  { id: 'dbrx', name: 'DBRX', provider: 'Databricks', contextSize: 32768, specialties: ['data-science', 'coding'] },
  { id: 'acemath', name: 'AceMath', provider: 'Arctis', contextSize: 16384, specialties: ['mathematics', 'physics'] },
  { id: 'mistral-large', name: 'Mistral Large', provider: 'Mistral', contextSize: 32768, specialties: ['general'] },
  { id: 'gemma-3-27b', name: 'Gemma 3 27B', provider: 'Google', contextSize: 32768, specialties: ['general', 'instruction-following'] },
  { id: 'qwen-32b', name: 'Qwen 32B', provider: 'Qwen', contextSize: 8192, specialties: ['general'] },
  { id: 'readerlm', name: 'ReaderLM', provider: 'JinaAI', contextSize: 32768, specialties: ['document-processing', 'summarization'] },
  { id: 'phi-4', name: 'Phi-4', provider: 'Microsoft', contextSize: 4096, specialties: ['general', 'coding'] },
  // Captain Agent as last option with BETA flag
  { id: 'captain-agent', name: 'Captain Agent (BETA)', provider: 'Oraicle', specialties: ['orchestration'] }
];

// Create context with default values to avoid undefined
const defaultContextValue: ChatContextType = {
  messages: [],
  currentConversationId: null,
  isNewConversation: true,
  isLoading: false,
  addMessage: () => {},
  updateLastMessage: () => {},
  clearMessages: () => {},
  startNewChat: () => {},
  loadConversation: () => {},
  saveCurrentConversation: async () => {},
  setIsLoading: () => {}
};

export const ChatProvider: React.FC<ChatProviderProps> = ({ children }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [isNewConversation, setIsNewConversation] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [availableModels, setAvailableModels] = useState<Model[]>(DEFAULT_MODELS);
  const [selectedModel, setSelectedModel] = useState<string | ModelType>('meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8');
  const [enabledOracles, setEnabledOracles] = useState<string[]>([]);
  const [tokenUsage, setTokenUsage] = useState({
    input: 0,
    output: 0,
    total: 0,
    cost: {
      input: 0,
      output: 0,
      total: 0
    }
  });
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [conversations, setConversations] = useState<StoredConversation[]>([]);
  const lastMessageRef = useRef<HTMLDivElement>(null);
  const [currentModelInfo, setCurrentModelInfo] = useState<Model | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [fileTransparency, setFileTransparency] = useState<any[]>([]);
  const [oracleServices, setOracleServices] = useState<string[]>([]);
  const [serviceMode, setServiceMode] = useState<'models-only' | 'custom-agents'>('models-only');
  const [systemPrompt, setSystemPrompt] = useState<string>('');
  const abortControllerRef = useRef<AbortController | null>(null);

  // Add a ref to track current messages
  const messagesRef = useRef(messages);

  // Update the ref whenever messages change
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Load models
  useEffect(() => {
    // Set the available models directly without any Captain Agent initialization
    setAvailableModels(DEFAULT_MODELS);
  }, []);

  // Update current model info
  useEffect(() => {
    if (typeof selectedModel === 'string') {
      const model = availableModels.find(m => m.id === selectedModel);
      setCurrentModelInfo(model || null);
    } else {
      // Convert ModelType to Model when setting currentModelInfo
      const modelInfo: Model = {
        id: selectedModel.id,
        name: selectedModel.name || selectedModel.id, // Ensure name is always defined
        // Add defaults for required fields in Model that might not exist in ModelType
        provider: 'Unknown'
      };
      setCurrentModelInfo(modelInfo);
    }
  }, [selectedModel, availableModels]);

  const sendMessage = async (messageText: string, options: Record<string, any> = {}) => {
    const assistantMessageId = uuidv4();
    
    // Create a new AbortController for this request
    abortControllerRef.current = new AbortController();
    
    // Add user message
    const userMessage: Message = {
        id: uuidv4(),
      role: 'user',
        content: messageText,
        timestamp: new Date(),
        metadata: {
        model: typeof selectedModel === 'string' ? selectedModel : selectedModel.id || selectedModel.name,
        oracleServices: options.oracleServices || [],
        serviceMode: options.serviceMode || 'models-only',
        systemPrompt: options.systemPrompt || undefined,
        files: options.files ? options.files.map((f: any) => ({ name: f.name, type: f.type, size: f.size })) : []
      }
    };

    console.log('🔍 ChatContext: User message created with files:', userMessage.metadata?.files?.length || 0);
    console.log('🔍 ChatContext: Files in options:', options.files?.length || 0);

    setMessages(prev => [...prev, userMessage]);

    // Add assistant message placeholder
    const assistantMessage: Message = {
        id: assistantMessageId,
      role: 'assistant',
      content: '',
        timestamp: new Date(),
        metadata: {
        model: typeof selectedModel === 'string' ? selectedModel : selectedModel.id || selectedModel.name,
        oracleServices: options.oracleServices || [],
        serviceMode: options.serviceMode || 'models-only',
        systemPrompt: options.systemPrompt || undefined,
        fileTransparency: [] // Initialize empty fileTransparency
      }
    };

    setMessages(prev => [...prev, assistantMessage]);
    setIsLoading(true);

    // Reset file transparency for new message
    setFileTransparency([]);

    try {
      // Process files if provided
      const processedFiles: any[] = [];
      
      if (options.files && options.files.length > 0) {
        console.log('📎 Processing files for upload:', options.files.length);
        console.log('📎 Files in options:', options.files.map((f: any) => ({ name: f.name, type: f.type, size: f.size })));
        
        for (const file of options.files) {
          try {
            console.log(`📎 Processing file: ${file.name} (${file.type}, ${(file.size / 1024 / 1024).toFixed(2)}MB)`);
            
            // Check file size before processing
            const maxFileSize = 10 * 1024 * 1024; // 10MB limit
            if (file.size > maxFileSize) {
              console.warn(`⚠️ File ${file.name} is too large (${(file.size / 1024 / 1024).toFixed(2)}MB). Skipping.`);
              continue;
            }
            
            if (file.type.startsWith('image/')) {
              // For images, convert to base64
              const base64Data = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => {
                  const result = reader.result as string;
                  resolve(result);
                };
                reader.onerror = reject;
                reader.readAsDataURL(file);
              });

              processedFiles.push({
                name: file.name,
                type: file.type,
                size: file.size,
                data: base64Data
              });
            } else {
              // For text-based files, convert to base64 as well
              // The backend will decode and process them
              const base64Data = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => {
                  const result = reader.result as string;
                  // Convert to base64 string
                  const base64 = result.split(',')[1] || result;
                  resolve(base64);
                };
                reader.onerror = reject;
                reader.readAsDataURL(file);
              });

              processedFiles.push({
                name: file.name,
                type: file.type,
                size: file.size,
                data: base64Data
              });
            }
            
            console.log(`✅ Processed file: ${file.name} (${file.type})`);
          } catch (error) {
            console.error(`❌ Error processing file ${file.name}:`, error);
          }
        }
      } else {
        console.log('📎 No files provided in options');
        console.log('📎 Options object:', options);
      }
      
      console.log('📎 Final processed files count:', processedFiles.length);
      console.log('📎 Processed files:', processedFiles.map(f => ({ name: f.name, type: f.type, size: f.size })));
      
      // Pre-call external PDF parser when multiple PDFs are attached to avoid large payloads to Vercel
      const pdfFilesOnly = processedFiles.filter((f: any) => String(f.name || '').toLowerCase().endsWith('.pdf'));
      let preParsedPdfResults: any = null;
      if (pdfFilesOnly.length > 1 && (options.oracleServices || []).includes('pdf-parser')) {
        preParsedPdfResults = { results: [], billing: { cost_usd: 0, files: 0, pages: 0, unit_price_per_page: 0.0015 } };
        for (const f of pdfFilesOnly) {
          try {
            const r = await fetch('/api/oracles/pdf-parser', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ files: [f], ocr_enabled: typeof options.ocr_enabled === 'boolean' ? options.ocr_enabled : true, ocr_lang: options.ocr_lang || 'eng' })
            });
            if (r.ok) {
              const d = await r.json();
              const res = d?.data?.results || [];
              if (Array.isArray(res)) preParsedPdfResults.results.push(...res);
              const bill = d?.billing || d?.data?.billing;
              if (bill) {
                preParsedPdfResults.billing.cost_usd += Number(bill.cost_usd || 0) || 0;
                preParsedPdfResults.billing.files += Number(bill.files || res.length || 1) || 0;
                preParsedPdfResults.billing.pages += Number(bill.pages || 0) || 0;
                if (bill.unit_price_per_page) preParsedPdfResults.billing.unit_price_per_page = bill.unit_price_per_page;
              }
            }
          } catch {}
        }
      }

      // Calculate total payload size
      const payload = {
        model: typeof selectedModel === 'string' ? selectedModel : selectedModel.id || selectedModel.name,
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content
        })).concat([{
          role: 'user',
          content: messageText
        }]),
        files: preParsedPdfResults ? processedFiles.filter((f: any) => !String(f.name || '').toLowerCase().endsWith('.pdf')) : processedFiles,
        oracleServices: options.oracleServices || [],
        serviceMode: options.serviceMode || 'models-only',
        systemPrompt: options.systemPrompt || undefined,
        // If we pre-parsed PDFs, pass results to server to skip upload
        pdf_parser_results: preParsedPdfResults || undefined,
        // Add advanced settings
        temperature: options.temperature || 0.3,
        // Add website restrictions for Platform AI Agents
        websiteRestrictions: options.websiteRestrictions || undefined,
        // Add location restrictions for Platform AI Agents
        locationRestrictions: options.locationRestrictions || undefined,
        // Add web oracle trigger keywords for Platform AI Agents
        webTriggerKeywords: options.webTriggerKeywords || undefined,
        // Add weather oracle trigger keywords for Platform AI Agents
        weatherTriggerKeywords: options.weatherTriggerKeywords || undefined,
        // Add Oraicle Search configuration for Platform AI Agents
        oraicleSearchConfig: options.oraicleSearchConfig || undefined
      };
      
      const payloadSize = JSON.stringify(payload).length;
      const payloadSizeMB = (payloadSize / 1024 / 1024).toFixed(2);
      console.log(`📊 Payload size: ${payloadSizeMB}MB (${payloadSize.toLocaleString()} bytes)`);
      console.log(`🔮 Oracle Services being sent:`, options.oracleServices || []);
      console.log(`🧠 System Prompt being sent:`, options.systemPrompt ? 'Provided' : 'Not provided');
      
      // Warn if payload is large
      if (payloadSize > 5 * 1024 * 1024) { // 5MB
        console.warn(`⚠️ Large payload detected (${payloadSizeMB}MB). This may cause issues.`);
      }

      // Industry Standard: Use AbortController signal in fetch request
      const response = await fetch('/api/chat/completion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: abortControllerRef.current?.signal // Add AbortController signal
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ API Error Response:', {
          status: response.status,
          statusText: response.statusText,
          contentType: response.headers.get('content-type'),
          body: errorText.substring(0, 500)
        });
        throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText.substring(0, 200)}`);
      }

      // Initialize assistantContent and responseData outside both blocks
      let assistantContent = '';
      let responseData: any = null;
      
      // Check if response is streaming (SSE) or JSON
      const contentType = response.headers.get('content-type');
      const isStreaming = contentType?.includes('text/plain');
      
      if (isStreaming) {
        // Handle Server-Sent Events (SSE) streaming
        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('No response body');
        }

        const decoder = new TextDecoder();
        let buffer = '';

        // DeepSeek R1 thinking content filtering
        let isInThinkingMode = false;
        let thinkingContent = '';

        // Industry standard: Response timeout detection
        let hasReceivedContent = false;
        const responseTimeout = setTimeout(() => {
          if (!hasReceivedContent) {
            console.warn('⚠️ No content received within 30 seconds');
          }
        }, 30000);

      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.trim() === '') continue;

            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              
              if (data === '[DONE]') {
                console.log('✅ Stream completed');
                break;
              }

              try {
                const parsed = JSON.parse(data);
                console.log('🔍 Client received SSE data:', parsed);
                
                // Handle different response formats from server
                let content = null;
                
                if (parsed.content) {
                  // Server is sending { content: "..." } format
                  content = parsed.content;
                } else if (parsed.choices && parsed.choices[0]?.delta?.content) {
                  // Standard OpenAI format
                  content = parsed.choices[0].delta.content;
                } else if (parsed.choices && parsed.choices[0]?.message?.content) {
                  // Non-streaming format
                  content = parsed.choices[0].message.content;
                }
                
                if (content) {
                  hasReceivedContent = true;
                  console.log('📝 Client processing content:', content);

                  // DeepSeek R1 thinking content filtering
                  if (typeof selectedModel === 'string' && selectedModel.includes('DeepSeek-R1')) {
                    if (content.includes('<think>') || content.includes('Let me think')) {
                      isInThinkingMode = true;
                      thinkingContent += content;
                      continue;
                    }
                    
                    if (isInThinkingMode) {
                      if (content.includes('</think>') || content.includes('Here') || content.length > 50) {
                        isInThinkingMode = false;
                        thinkingContent = '';
                      } else {
                        thinkingContent += content;
                        continue;
                      }
                    }
                  }
                  
                  assistantContent += content;
                  
                  // Update assistant message with streaming content
                  setMessages(prev => 
                    prev.map((msg: Message) => 
                      msg.id === assistantMessageId ? {
                        ...msg,
                        content: assistantContent
                      } : msg
                    )
                  );
                }
                
                // Handle file transparency data
                if (parsed.fileTransparency) {
                  setFileTransparency(parsed.fileTransparency);
                  console.log('📊 File transparency data received:', parsed.fileTransparency);
              }
                
            } catch (parseError) {
                console.warn('⚠️ Failed to parse SSE data:', parseError);
            }
          }
        }
        }
      } finally {
        clearTimeout(responseTimeout);
        reader.releaseLock();
      }

      // Check if we received any content
      if (!hasReceivedContent || assistantContent.trim().length === 0) {
        throw new Error('No response received from the model');
      }
      
    } else {
      // Handle non-streaming JSON response
      console.log('📄 Processing non-streaming JSON response');
      
      const responseText = await response.text();
      console.log('📄 Raw response received:', responseText.substring(0, 200));
      
              try {
          responseData = JSON.parse(responseText);
        console.log('📄 JSON response received:', responseData);
      } catch (parseError) {
        console.error('❌ JSON Parse Error:', parseError);
        console.error('❌ Raw response:', responseText);
        throw new Error(`Invalid JSON response: ${parseError instanceof Error ? parseError.message : 'Unknown parsing error'}`);
      }
      
      if (responseData.content) {
        assistantContent = responseData.content;
      } else if (responseData.choices && responseData.choices[0]?.message?.content) {
        assistantContent = responseData.choices[0].message.content;
      } else {
        throw new Error('No content found in response');
      }
      
      console.log('📝 Non-streaming content received:', assistantContent);
    }
        
      // Debug oracle data in ChatContext
      console.log('🔮 CHATCONTEXT ORACLE DATA:', {
        hasResponseData: !!responseData,
        hasOracleData: !!responseData?.oracleData,
        oracleData: responseData?.oracleData,
        responseKeys: responseData ? Object.keys(responseData) : []
      });
      
      // Final update with complete assistant response
        setMessages(prev => 
          prev.map((msg: Message) => {
            if (msg.id === assistantMessageId) {
              // Extract cost and token data from token manager response
              const tokenManagerData = responseData?.token_manager;
              const cost = tokenManagerData?.cost_estimate || 0;
              const tokens = tokenManagerData?.total_tokens || 0;
              const inputTokens = tokenManagerData?.breakdown?.conversation || 0;
              const outputTokens = tokens - inputTokens;
              
              const finalMetadata = { 
                ...msg.metadata, 
                oracleEnrichment: (options.oracleServices || []).length > 0 || (responseData?.oracle_detection?.selectedOracles || []).length > 0 ? 'enriched' : 'none',
                // Prefer backend-selected oracles; fallback to explicitly used keys from oracleData
                oracleServices: responseData?.oracle_detection?.selectedOracles && responseData.oracle_detection.selectedOracles.length > 0
                  ? responseData.oracle_detection.selectedOracles
                  : (options.oracleServices && options.oracleServices.length > 0
                      ? options.oracleServices
                      : (responseData?.oracleData ? Object.keys(responseData.oracleData) : [])),
                fileTransparency: fileTransparency.length > 0 ? fileTransparency : undefined,
                oracleData: responseData?.oracleData || undefined,
                // Store real cost and token data
                cost: cost,
                tokens: {
                  total: tokens,
                  input: inputTokens,
                  output: outputTokens
                },
                model: options.model || selectedModel,
                // Add PDF parsing cost data
                pdfParsing: responseData?.pdf_parsing || undefined,
                visionUsage: responseData?.vision_usage || undefined,
                totalSessionCost: responseData?.total_session_cost || cost,
                // Surface oracle billing when available
                oracleBilling: responseData?.metadata?.oracleBilling || responseData?.oracle_billing || undefined
              };
              
              console.log('🔮 FINAL MESSAGE METADATA:', {
                hasOracleData: !!finalMetadata.oracleData,
                oracleData: finalMetadata.oracleData,
                oracleServices: finalMetadata.oracleServices,
                cost: finalMetadata.cost,
                tokens: finalMetadata.tokens,
                model: finalMetadata.model
              });
              
              return {
                ...msg,
                content: assistantContent,
                metadata: finalMetadata
              };
            }
            return msg;
          })
        );

      // 🧮 TOKEN MANAGER INTEGRATION - Update token usage from response
      if (responseData?.token_manager) {
        console.log('🧮 Token manager data received:', responseData.token_manager);
        
        // Update token usage with real data from server
        const tokenManagerData = responseData.token_manager;
        setTokenUsage({
          input: tokenManagerData.breakdown?.conversation || 0,
          output: 0, // Will be calculated from response
          total: tokenManagerData.total_tokens || 0,
          cost: {
            input: 0,
            output: 0,
            total: tokenManagerData.cost_estimate || 0
          }
        });

        // Store token manager recommendations for display
        if (tokenManagerData.recommendations && tokenManagerData.recommendations.length > 0) {
          console.log('💡 Token manager recommendations:', tokenManagerData.recommendations);
          // You can store these in state to display in the UI
        }
      }
        
    } catch (error) {
      // Handle AbortError gracefully (user stopped the request)
      if (error instanceof Error && error.name === 'AbortError') {
        console.log('ℹ️ Request was stopped by user');
        
        // Update the assistant message to show it was stopped
      setMessages(prev => 
        prev.map((msg: Message) => 
          msg.id === assistantMessageId ? {
            ...msg,
              content: '⏹️ Request stopped by user.',
            metadata: {
              ...msg.metadata,
                status: 'stopped',
                fileTransparency: fileTransparency.length > 0 ? fileTransparency : undefined
            }
          } : msg
        )
      );
      } else {
        console.error('❌ Error in sendMessage:', error);
        
        // Update the assistant message with error
      setMessages(prev => 
        prev.map((msg: Message) => 
          msg.id === assistantMessageId ? {
            ...msg,
              content: `❌ Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}`,
              metadata: {
                ...msg.metadata,
                status: 'error',
                fileTransparency: fileTransparency.length > 0 ? fileTransparency : undefined
              }
          } : msg
        )
      );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const toggleOracle = (oracle: string) => {
    setEnabledOracles(prev => 
      prev.includes(oracle) 
        ? prev.filter(o => o !== oracle) 
        : [...prev, oracle]
    );
  };

  // Add a robust token calculation function
  const calculateTokenUsage = (messages: Message[], model: any) => {
    if (!messages || messages.length === 0 || !model) {
      return {
        input: 0,
        output: 0,
        total: 0,
        cost: {
          input: 0,
          output: 0,
          total: 0
        }
      };
    }
    
    // Use a more accurate token estimation approach
    const estimateTokens = (text: string): number => {
      if (!text) return 0;
      
      // A more accurate estimation: average English word is ~1.3 tokens
      // For technical content, closer to 1.5 tokens per word
      const words = text.trim().split(/\s+/).length;
      const estimatedTokens = Math.ceil(words * 1.5);
      
      // Add a base cost for the message format itself (role, metadata, etc)
      return estimatedTokens + 4;
    };
    
    let inputTokens = 0;
    let outputTokens = 0;
    
    messages.forEach(msg => {
      if (msg.role === 'user') {
        inputTokens += estimateTokens(msg.content);
      } else if (msg.role === 'assistant') {
        outputTokens += estimateTokens(msg.content);
      }
    });
    
    // Get pricing from the model
    const inputPrice = model.input_price || 0;
    const outputPrice = model.output_price || 0;
    
    const inputCost = inputTokens * (inputPrice / 1000000);
    const outputCost = outputTokens * (outputPrice / 1000000);
    
    return {
      input: inputTokens,
      output: outputTokens,
      total: inputTokens + outputTokens,
      cost: {
        input: inputCost,
        output: outputCost,
        total: inputCost + outputCost
      }
    };
  };

  // Update the loadConversation function to handle enhanced metadata
  const loadConversation = async (conversation: StoredConversation) => {
    try {
      if (!conversation || !conversation.id) {
        console.error("Invalid conversation object", conversation);
        return;
      }
      
      console.log("Loading conversation:", conversation.id);
      console.log("Current conversation ID:", currentConversationId);
      
      // ✅ FIX: Check if we're trying to load the same conversation that's already active
      if (conversation.id === currentConversationId) {
        console.log("📋 Same conversation already loaded, skipping reload to prevent restart");
        return; // Don't reload the same conversation
      }
      
      // Clear current state only when loading a different conversation
      setMessages([]);
      setIsLoading(false);
      
      // Set the current conversation ID
      setCurrentConversationId(conversation.id);
      
      // Set model if available in the conversation metadata
      if (conversation.metadata?.lastModel || conversation.model) {
        const modelToUse = conversation.metadata?.lastModel || conversation.model;
        if (modelToUse) {
          setSelectedModel(modelToUse);
        }
      }
      
      // Add all messages with enhanced handling
      if (conversation.messages && Array.isArray(conversation.messages)) {
        const typedMessages: Message[] = conversation.messages.map(msg => ({
          ...msg,
          role: msg.role as 'user' | 'assistant' | 'system',
          // Ensure timestamp is properly formatted
          timestamp: new Date(msg.timestamp),
          // Add enhanced metadata if available
          metadata: {
            model: msg.model || conversation.metadata?.lastModel,
            oracles: msg.oracles,
            tokens: msg.tokens,
            cost: msg.cost
          }
        }));
        setMessages(typedMessages);
      }
      
      console.log("Enhanced conversation loaded successfully");
    } catch (error) {
      console.error("Error loading conversation:", error);
    }
  };

  // Remove the existing useEffect for token calculation and replace with a more comprehensive one
  useEffect(() => {
    const currentModelObj = typeof selectedModel === 'string' 
      ? availableModels.find(m => m.id === selectedModel || m.name === selectedModel)
      : selectedModel;
      
    if (currentModelObj) {
      const updatedTokenUsage = calculateTokenUsage(messages, currentModelObj);
      setTokenUsage(updatedTokenUsage);
    }
  }, [messages, selectedModel, availableModels]);

  // Add clearing the current conversation
  const clearCurrentConversation = () => {
    setMessages([]);
    setCurrentConversationId(null);
  };

  // Enhanced auto-save with metadata calculation
  const saveCurrentConversation = async (): Promise<void> => {
    try {
      const currentMessages = messages;
      const currentConversationIdValue = currentConversationId;
      const currentSelectedModel = selectedModel;
      
      console.log('🔄 ATOMIC SAVE called - Messages:', currentMessages.length, 'ID:', currentConversationIdValue);
      
      if (currentMessages.length === 0) {
        console.log('No messages to save');
        return;
      }

      // INDUSTRY STANDARD: Use existing conversation ID or error if not set
      if (!currentConversationIdValue) {
        console.error('❌ No conversation ID set - this should not happen');
        return;
      }
      
      // Check if we've already saved this exact conversation to prevent duplicates
      const existingConversation = await chatDB.getConversation(currentConversationIdValue);
      if (existingConversation && existingConversation.messages.length === currentMessages.length) {
        // Same number of messages = likely already saved
        const lastMessage = currentMessages[currentMessages.length - 1];
        const lastSavedMessage = existingConversation.messages[existingConversation.messages.length - 1];
        
        if (lastMessage.content === lastSavedMessage.content) {
          console.log('💤 SKIP SAVE: Conversation already saved with same content');
          return;
        }
      }
      
      // Calculate enhanced metadata
      const totalTokens = currentMessages.reduce((sum, msg) => sum + (msg.metadata?.tokens || 0), 0);
      const totalCost = currentMessages.reduce((sum, msg) => sum + (msg.metadata?.cost || 0), 0);
      
      // Extract oracle usage from messages
      const oracleServices = new Set<string>();
      let oracleUsageCount = 0;
      
      currentMessages.forEach(msg => {
        if (msg.metadata?.oracleServices && msg.metadata.oracleServices.length > 0) {
          msg.metadata.oracleServices.forEach(oracle => oracleServices.add(oracle));
          oracleUsageCount++;
        }
        // Also check legacy oracles field
        if (msg.metadata?.oracles && msg.metadata.oracles.length > 0) {
          msg.metadata.oracles.forEach(oracle => oracleServices.add(oracle));
          oracleUsageCount++;
        }
      });
      
      const conversation: StoredConversation = {
        id: currentConversationIdValue, // STABLE ID - never changes
        title: generateConversationTitle(currentMessages),
        messages: currentMessages.map(msg => ({
          id: msg.id,
          role: msg.role,
          content: msg.content,
          model: msg.metadata?.model,
          oracles: msg.metadata?.oracleServices || msg.metadata?.oracles,
          timestamp: msg.timestamp.getTime(),
          tokens: msg.metadata?.tokens,
          cost: msg.metadata?.cost
        })),
        createdAt: existingConversation?.createdAt || new Date().toISOString(), // Keep original creation date
        updatedAt: new Date().toISOString(),
        model: typeof currentSelectedModel === 'string' 
          ? currentSelectedModel 
          : currentSelectedModel?.id || currentSelectedModel?.name || 'unknown',
        // Enhanced metadata
        metadata: {
          totalMessages: currentMessages.length,
          totalTokens: totalTokens,
          totalCost: totalCost,
          lastModel: typeof currentSelectedModel === 'string' 
            ? currentSelectedModel 
            : currentSelectedModel?.id || currentSelectedModel?.name || 'unknown',
          topics: extractTopicsFromMessages(currentMessages),
          isFavorite: existingConversation?.metadata?.isFavorite || false, // Preserve favorite status
          tags: existingConversation?.metadata?.tags || [],
          archived: existingConversation?.metadata?.archived || false,
          // Oracle usage tracking
          oraclesUsed: Array.from(oracleServices),
          hasOracleEnrichment: oracleServices.size > 0,
          oracleUsageCount: oracleUsageCount
        },
        pinned: existingConversation?.pinned || false,
        shared: existingConversation?.shared || false
      };

      console.log('💾 ATOMIC UPSERT:', conversation.title, 'ID:', conversation.id, 'Messages:', conversation.messages.length);
      
      // INDUSTRY STANDARD: Use UPSERT (atomic insert/update)
      await chatDB.saveConversation(conversation);
      
      console.log('✅ Conversation UPSERTED successfully');
    } catch (error) {
      console.error('❌ Failed to save conversation:', error);
    }
  };

  // Helper function to extract topics from messages
  const extractTopicsFromMessages = (messages: Message[]): string[] => {
    const text = messages.map(m => m.content).join(' ').toLowerCase();
    
    // Simple keyword extraction - could be enhanced with NLP
    const keywords = text.match(/\b[a-z]{4,}\b/g) || [];
    const frequency: Record<string, number> = {};
    
    keywords.forEach(word => {
      frequency[word] = (frequency[word] || 0) + 1;
    });
    
    return Object.entries(frequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([word]) => word);
  };

  const generateConversationTitle = (messages: Message[]): string => {
    const firstUserMessage = messages.find(m => m.role === 'user');
    if (firstUserMessage) {
      return firstUserMessage.content.slice(0, 50) + (firstUserMessage.content.length > 50 ? '...' : '');
    }
    return 'New Conversation';
  };

  // Update the token usage tracking function to handle missing cost
  const updateTokenUsage = (newUsage: TokenUsage) => {
    console.log('Updating token usage:', newUsage);
    
    // Ensure we have a cost object
    const cost = {
      input: newUsage.cost?.input || (newUsage.input * 0.000002), // Default estimate for input
      output: newUsage.cost?.output || (newUsage.output * 0.000004), // Default estimate for output (slightly higher)
      total: newUsage.cost?.total || (newUsage.total * 0.000002) // Default estimate
    };
    
    setTokenUsage(prev => ({
      input: (prev?.input || 0) + (newUsage?.input || 0),
      output: (prev?.output || 0) + (newUsage?.output || 0),
      total: (prev?.total || 0) + (newUsage?.total || 0),
      cost: {
        input: (prev?.cost?.input || 0) + (cost.input || 0),
        output: (prev?.cost?.output || 0) + (cost.output || 0),
        total: (prev?.cost?.total || 0) + (cost.total || 0)
      }
    }));
  };

  const loadAllConversations = async (): Promise<StoredConversation[]> => {
    try {
      console.log('Fetching all conversations from IndexedDB...');
      const allConversations = await chatDB.getAllConversations();
      console.log('Retrieved conversations:', allConversations.length);
      
      // Sort by most recent first
      allConversations.sort((a, b) => {
        const dateA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
        const dateB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
        return dateB - dateA;
      });
      
      setConversations(allConversations);
      return allConversations;
    } catch (error) {
      console.error('Failed to load conversations:', error);
      return [];
    }
  };

  const stopRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      console.log('Request aborted.');
    }
  };

  const value: ChatContextProps = {
      messages,
      sendMessage,
      isLoading,
      availableModels,
      selectedModel,
      setSelectedModel,
      enabledOracles,
      toggleOracle,
      tokenUsage,
      isAuthenticated,
      setIsAuthenticated,
      loadConversation,
      saveCurrentConversation,
      clearCurrentConversation,
      conversations,
      loadAllConversations,
      currentConversationId,
      isNewConversation,
      addMessage: (message: Message) => setMessages(prev => [...prev, message]),
      updateLastMessage: (content: string) => setMessages(prev => {
        if (prev.length === 0) return prev;
        
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          content
        };
        return updated;
      }),
      startNewChat: () => {
        console.log('🆕 Starting new chat session');
        
        // Save current conversation if it exists
        if (messages.length > 0 && !isNewConversation) {
          saveCurrentConversation();
        }
        
        // Reset to new conversation state
        setMessages([]);
        setCurrentConversationId(null);
        setIsNewConversation(true);
      
      // Industry Standard: Cancel any ongoing request when starting new chat
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
        
        console.log('✅ New chat session started');
      },
    setIsLoading,
    stopRequest // Add stopRequest to context
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
}; 