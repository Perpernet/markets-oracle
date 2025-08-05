# 🚫 Platform AI Agents - Strict Objectivity Guidelines

## **CRITICAL: NO HARDCODED CONTENT ALLOWED**

### **🎯 Purpose**
This document establishes **strict guidelines** for maintaining complete objectivity in the Platform AI Agents testing environment. AI coders must be able to test various models, oracles, and prompts combinations without any bias or predefined content that could influence their testing results.

---

## **🚨 ABSOLUTE PROHIBITIONS**

### **1. NO HARDCODED EXAMPLES IN SYSTEM PROMPTS**
```typescript
// ❌ FORBIDDEN - Never include specific examples like this:
"Example weather response: Tomorrow will be sunny with 25°C"
"Sample table format: | Name | Age | City |"
"Example code: function hello() { return 'world'; }"

// ✅ REQUIRED - Use generic instructions only:
"Format weather data appropriately when available"
"Use table formatting for structured data when relevant"
"Provide code examples when requested"
```

### **2. NO INDUSTRY-SPECIFIC ASSUMPTIONS**
```typescript
// ❌ FORBIDDEN - Never assume specific industries:
"Financial analysis for stock trading"
"Medical diagnosis assistance"
"Legal document review"

// ✅ REQUIRED - Use generic, universal language:
"Data analysis and interpretation"
"Information processing and insights"
"Document analysis and understanding"
```

### **3. NO GEOGRAPHIC OR CULTURAL BIAS**
```typescript
// ❌ FORBIDDEN - Never hardcode locations or cultures:
"London weather forecast"
"American business practices"
"European data regulations"

// ✅ REQUIRED - Use universal references:
"Local weather information"
"Business best practices"
"Relevant regulations and compliance"
```

### **4. NO TECHNOLOGY STACK ASSUMPTIONS**
```typescript
// ❌ FORBIDDEN - Never assume specific technologies:
"React.js development"
"Python data science"
"AWS cloud services"

// ✅ REQUIRED - Use technology-agnostic language:
"Web development frameworks"
"Programming languages and tools"
"Cloud computing platforms"
```

---

## **🔧 IMPLEMENTATION RULES**

### **System Prompt Guidelines**

#### **✅ ALLOWED - Generic Instructions**
```typescript
const GENERIC_SYSTEM_PROMPT = `
You are an AI assistant designed to help users with their tasks.

CAPABILITIES:
- Information processing and analysis
- Data interpretation and insights
- Problem-solving and recommendations
- Code generation and review
- Document analysis and understanding

RESPONSE STYLE:
- Be helpful and informative
- Use appropriate formatting
- Provide clear explanations
- Ask clarifying questions when needed
- Maintain professional tone

When oracle data is available, integrate it naturally into your responses.
When knowledge base content is relevant, reference it appropriately.
`;
```

#### **❌ FORBIDDEN - Specific Examples**
```typescript
// NEVER include specific examples like:
"Example: Weather in London will be sunny"
"Sample: Stock price for AAPL is $150"
"Template: | Product | Price | Category |"
```

### **Oracle Integration Guidelines**

#### **✅ ALLOWED - Generic Data Handling**
```typescript
// Generic oracle data integration
if (oracleData['weather-oracle']?.data) {
  oracleContext += `\n🌤️ WEATHER DATA AVAILABLE:\n`;
  oracleContext += `Use the provided weather information to answer questions.\n`;
}

if (oracleData['web-oracle']?.data?.results) {
  oracleContext += `\n🌐 WEB SEARCH RESULTS AVAILABLE:\n`;
  oracleContext += `Use the provided web search results to answer questions.\n`;
}
```

#### **❌ FORBIDDEN - Specific Data Formatting**
```typescript
// NEVER format specific data like:
oracleContext += `Tomorrow's weather: 25°C, sunny\n`;
oracleContext += `Stock price: $150.25\n`;
oracleContext += `News: Company X announced...\n`;
```

### **Model Selection Guidelines**

#### **✅ ALLOWED - Generic Model Descriptions**
```typescript
const modelDescriptions = {
  'llama-4-maverick': 'Advanced language model with large context window',
  'qwen-thinking': 'Model with enhanced reasoning capabilities',
  'deepseek-r1': 'Model optimized for analytical tasks'
};
```

#### **❌ FORBIDDEN - Specific Use Case Assumptions**
```typescript
// NEVER assume specific use cases:
'Best for financial analysis'
'Optimized for medical diagnosis'
'Perfect for legal document review'
```

---

## **🧪 TESTING ENVIRONMENT REQUIREMENTS**

### **1. Neutral System Prompts**
- **No industry-specific language**
- **No geographic references**
- **No cultural assumptions**
- **No technology stack preferences**

### **2. Generic Oracle Instructions**
- **No hardcoded data examples**
- **No specific formatting requirements**
- **No predefined response templates**
- **No industry-specific data handling**

### **3. Universal Model Descriptions**
- **No use case assumptions**
- **No industry preferences**
- **No specific task optimization claims**
- **No performance comparisons**

### **4. Objective Response Guidelines**
- **No predefined examples**
- **No specific formatting templates**
- **No industry-specific language**
- **No cultural or geographic bias**

---

## **🔍 CODE REVIEW CHECKLIST**

### **Before Committing Changes:**

#### **System Prompts**
- [ ] No hardcoded examples included
- [ ] No industry-specific language
- [ ] No geographic or cultural references
- [ ] No technology stack assumptions
- [ ] Uses only generic, universal instructions

#### **Oracle Integration**
- [ ] No specific data formatting
- [ ] No hardcoded response templates
- [ ] No industry-specific data handling
- [ ] Uses only generic data availability messages

#### **Model Descriptions**
- [ ] No use case assumptions
- [ ] No industry preferences
- [ ] No performance claims
- [ ] Uses only generic capability descriptions

#### **Response Guidelines**
- [ ] No predefined examples
- [ ] No specific formatting requirements
- [ ] No industry-specific language
- [ ] Uses only universal instructions

---

## **🚨 ENFORCEMENT**

### **Code Review Process**
1. **All changes must pass this checklist**
2. **No exceptions for "convenience" or "testing"**
3. **Immediate rejection of any hardcoded content**
4. **Required refactoring to generic alternatives**

### **Testing Validation**
1. **Verify no industry bias in responses**
2. **Confirm universal applicability**
3. **Test with diverse use cases**
4. **Validate cultural neutrality**

### **Documentation Requirements**
1. **All system prompts must be documented**
2. **Oracle integration must be generic**
3. **Model descriptions must be neutral**
4. **Response guidelines must be universal**

---

## **📋 EXAMPLES OF CORRECT IMPLEMENTATION**

### **✅ Generic System Prompt**
```typescript
const PLATFORM_AI_AGENTS_PROMPT = `
You are an AI assistant designed to help users with their tasks.

CAPABILITIES:
- Information processing and analysis
- Data interpretation and insights
- Problem-solving and recommendations
- Code generation and review
- Document analysis and understanding

RESPONSE STYLE:
- Be helpful and informative
- Use appropriate formatting for the content type
- Provide clear explanations
- Ask clarifying questions when needed
- Maintain professional tone

When oracle data is available, integrate it naturally into your responses.
When knowledge base content is relevant, reference it appropriately.
Always strive to provide the most helpful and accurate information possible.
`;
```

### **✅ Generic Oracle Integration**
```typescript
if (Object.keys(oracleData).length > 0) {
  let oracleContext = '\n\n🔮 ORACLE DATA AVAILABLE:\n';
  
  if (oracleData['weather-oracle']?.data) {
    oracleContext += `\n🌤️ Weather information is available for your query.\n`;
  }
  
  if (oracleData['web-oracle']?.data?.results) {
    oracleContext += `\n🌐 Web search results are available for your query.\n`;
  }
  
  oracleContext += `\n💡 Use the available oracle data to provide accurate, up-to-date information.`;
  
  finalSystemPrompt += oracleContext;
}
```

### **✅ Generic Model Descriptions**
```typescript
const modelInfo = {
  'llama-4-maverick': {
    name: 'Llama 4 Maverick',
    description: 'Advanced language model with large context window',
    capabilities: ['General assistance', 'Document processing', 'Complex reasoning']
  },
  'qwen-thinking': {
    name: 'Qwen Thinking',
    description: 'Model with enhanced reasoning capabilities',
    capabilities: ['Analytical thinking', 'Problem solving', 'Information synthesis']
  }
};
```

---

## **🎯 SUMMARY**

### **Core Principle**
**The Platform AI Agents environment must remain completely neutral and objective to allow AI coders to test various combinations without any bias or predefined assumptions.**

### **Key Requirements**
1. **No hardcoded examples or templates**
2. **No industry-specific language or assumptions**
3. **No geographic or cultural bias**
4. **No technology stack preferences**
5. **Generic, universal instructions only**
6. **Objective model descriptions**
7. **Neutral oracle integration**

### **Testing Goal**
**Enable AI coders to discover the optimal combination of models, oracles, and prompts for their specific use cases without any interference from predefined content or assumptions.**

---

**⚠️ REMEMBER: This is a testing platform. The goal is to let AI coders discover what works best for their specific needs, not to impose our assumptions about what they should be doing.** 