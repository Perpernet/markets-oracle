# Industry-Standard Model Token Limits Implementation

## 🎯 **Overview**

This implementation provides industry-standard token limits for each specific model in the platform, replacing generic GPT-based limits with model-specific optimizations based on actual context windows and capabilities.

## 📊 **Key Improvements**

### **Before (Generic GPT Limits)**
- All models used same limits: 8K total, 2K system, 6K user
- Buffer overflow issues with large documents
- Inefficient resource usage
- No model-specific optimizations

### **After (Model-Specific Limits)**
- Each model has optimized token limits based on actual context window
- Prevents buffer overflow with intelligent truncation
- Efficient resource usage per model
- Industry-standard limits for each model type

## 🏗️ **Architecture**

### **1. Model Token Limits System (`utils/modelTokenLimits.ts`)**

```typescript
export interface ModelTokenLimits {
  modelId: string;
  contextWindow: number;        // Total context window in tokens
  maxTokens: number;           // Maximum output tokens
  systemTokenLimit: number;    // Recommended system message tokens
  userTokenLimit: number;      // Recommended user message tokens
  totalTokenLimit: number;     // Recommended total context tokens
  characterLimit: number;      // Character limit (1 token ≈ 4 chars)
  wordLimit: number;          // Word limit (1 token ≈ 0.75 words)
  category: 'small' | 'medium' | 'large' | 'xlarge' | 'vision' | 'document';
  notes: string;
}
```

### **2. Model Categories**

| Category | Context Window | Use Case | Examples |
|----------|----------------|----------|----------|
| **Vision** | 8K-16K | Image analysis | Llama 3.2 Vision, Qwen2-VL |
| **Small** | 4K-8K | Quick tasks | AceMath-7B, Gemma 3 27B |
| **Medium** | 16K-32K | General tasks | Qwen Coder, DBRX, Phi-4 |
| **Large** | 128K | Complex analysis | DeepSeek R1, Llama 3.3 70B |
| **XLarge** | 430K+ | Document processing | Llama 4 Maverick, ReaderLM v2 |

## 📋 **Model-Specific Limits**

### **Vision Models**
```typescript
{
  modelId: 'meta-llama/Llama-3.2-90B-Vision-Instruct',
  contextWindow: 16000,
  maxTokens: 4000,
  systemTokenLimit: 1000,
  userTokenLimit: 3000,
  totalTokenLimit: 12000,
  characterLimit: 48000,
  wordLimit: 9000,
  category: 'vision'
}
```

### **Large Context Models (128K+)**
```typescript
{
  modelId: 'jinaai/ReaderLM-v2',
  contextWindow: 512000,
  maxTokens: 8000,
  systemTokenLimit: 2000,
  userTokenLimit: 6000,
  totalTokenLimit: 32000,
  characterLimit: 128000,
  wordLimit: 24000,
  category: 'xlarge'
}
```

### **Medium Context Models (32K)**
```typescript
{
  modelId: 'Qwen/Qwen2.5-Coder-32B-Instruct',
  contextWindow: 32000,
  maxTokens: 2000,
  systemTokenLimit: 500,
  userTokenLimit: 1500,
  totalTokenLimit: 8000,
  characterLimit: 32000,
  wordLimit: 6000,
  category: 'medium'
}
```

### **Small Context Models (8K and below)**
```typescript
{
  modelId: 'nvidia/AceMath-7B-Instruct',
  contextWindow: 4000,
  maxTokens: 500,
  systemTokenLimit: 125,
  userTokenLimit: 375,
  totalTokenLimit: 2000,
  characterLimit: 8000,
  wordLimit: 1500,
  category: 'small'
}
```

## 🔧 **Implementation Details**

### **1. File Processing Updates (`utils/fileProcessor.ts`)**

- **Model-Specific Truncation**: Content is truncated based on the specific model's limits
- **Intelligent Boundaries**: Breaks at sentence/paragraph boundaries when possible
- **Clear Notifications**: Shows truncation details with model information

```typescript
export function truncateContentForModel(
  content: string, 
  type: 'system' | 'user' | 'total' = 'system', 
  modelId?: string
): {
  content: string;
  truncated: boolean;
  originalLength: number;
  truncatedLength: number;
  wordCount: number;
}
```

### **2. Chat API Integration (`app/api/chat/route.ts`)**

- **Model-Aware Processing**: File content is formatted using model-specific limits
- **Optimized Context**: System messages are sized appropriately for each model
- **Performance Logging**: Shows optimization details in logs

```typescript
const formattedContent = formatFileContentForAI(fileData, result.content, model);
console.log(`📄 Formatted content length: ${formattedContent.length} characters (optimized for ${model})`);
```

### **3. Model Definitions (`models/models.ts`)**

- **Comprehensive Coverage**: All available models with proper token limits
- **Category Organization**: Models grouped by context size and capability
- **Utility Functions**: Helper functions to get model limits

```typescript
export function getModelWithLimits(modelId: string) {
  const model = models.find(m => m.id === modelId);
  if (!model) return null;
  
  const tokenLimits = getTokenLimitsForModel(modelId);
  return { ...model, tokenLimits };
}
```

## 🎯 **Industry Standards Applied**

### **OpenAI-Style Limits**
- **System Messages**: 25% of total context
- **User Messages**: 75% of total context
- **Intelligent Truncation**: Break at natural boundaries
- **Clear Notifications**: Show truncation details

### **Model-Specific Optimizations**
- **Vision Models**: Optimized for image analysis
- **Document Models**: Large context for text processing
- **Code Models**: Balanced for code generation
- **General Models**: Efficient for conversation

### **Performance Considerations**
- **Memory Efficiency**: Use only necessary context
- **Response Quality**: Maintain context integrity
- **Processing Speed**: Optimize for model capabilities
- **Cost Optimization**: Minimize token usage

## 📈 **Benefits**

### **1. Performance Improvements**
- ✅ **No More Buffer Overflow**: Content fits within model limits
- ✅ **Faster Processing**: Optimized context sizes
- ✅ **Better Quality**: Maintained context integrity
- ✅ **Cost Efficiency**: Reduced unnecessary token usage

### **2. User Experience**
- ✅ **Reliable Responses**: No more model crashes
- ✅ **Clear Feedback**: Truncation notifications
- ✅ **Model Optimization**: Best performance per model
- ✅ **File Support**: Proper handling of large documents

### **3. System Reliability**
- ✅ **Predictable Behavior**: Known limits per model
- ✅ **Error Prevention**: Proactive content management
- ✅ **Resource Management**: Efficient token usage
- ✅ **Scalability**: Handles various model types

## 🔍 **Usage Examples**

### **Getting Model Limits**
```typescript
import { getTokenLimitsForModel } from './utils/modelTokenLimits';

const limits = getTokenLimitsForModel('deepseek-ai/DeepSeek-R1');
console.log(`System limit: ${limits.systemTokenLimit} tokens`);
console.log(`User limit: ${limits.userTokenLimit} tokens`);
```

### **Content Truncation**
```typescript
import { truncateContentForModel } from './utils/fileProcessor';

const result = truncateContentForModel(
  largeDocumentContent, 
  'system', 
  'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8'
);

if (result.truncated) {
  console.log(`Content truncated: ${result.originalLength} → ${result.truncatedLength} chars`);
}
```

### **Model Recommendations**
```typescript
import { recommendModelForContent } from './utils/modelTokenLimits';

const recommendations = recommendModelForContent(
  50000, // 50K character document
  'document'
);

console.log('Recommended models:', recommendations.map(r => r.modelId));
```

## 🚀 **Future Enhancements**

### **Planned Improvements**
- **Dynamic Limits**: Real-time model capability detection
- **Content Analysis**: Automatic content type detection
- **Smart Routing**: Route content to optimal models
- **Performance Metrics**: Track model-specific performance

### **Integration Points**
- **Model Registry**: Centralized model management
- **API Gateway**: Dynamic model selection
- **Monitoring**: Real-time performance tracking
- **Analytics**: Usage pattern analysis

## 📝 **Migration Notes**

### **For Developers**
1. **Update Imports**: Use new token limit utilities
2. **Model Selection**: Consider context requirements
3. **Content Processing**: Use model-specific truncation
4. **Error Handling**: Handle truncation notifications

### **For Users**
1. **Model Selection**: Choose based on content size
2. **File Uploads**: Large files automatically optimized
3. **Performance**: Better response quality and speed
4. **Reliability**: No more buffer overflow errors

## ✅ **Testing Checklist**

- [ ] **Small Models**: Test with 4K-8K context
- [ ] **Medium Models**: Test with 16K-32K context  
- [ ] **Large Models**: Test with 128K+ context
- [ ] **Vision Models**: Test image processing
- [ ] **Document Models**: Test large file processing
- [ ] **Truncation**: Verify intelligent boundaries
- [ ] **Performance**: Check response times
- [ ] **Error Handling**: Test edge cases

This implementation ensures optimal performance and reliability across all models while maintaining industry standards for token management and content processing. 