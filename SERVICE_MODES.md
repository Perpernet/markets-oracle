# Oraicle Service Modes

## Overview
We've implemented two pricing tiers for the same high-quality AI + oracle functionality. All tiers provide full AI processing with real-time oracle data - the difference is in pricing and additional features.

## Service Modes

### 1. **RAW Response AI Models & Oracles** 💙
- **Purpose**: Completely unprocessed data from both AI models and oracles for experienced coders
- **Icon**: Database
- **Pricing**: Lowest prices - Raw model + oracle data
- **Features**:
  - Raw AI model responses (no formatting)
  - Raw oracle data (unprocessed search results)
  - Industry-lowest pricing for experienced coders
  - Direct access to all data without processing overhead
- **Best for**: Expert developers, experienced coders who want to process data themselves

### 2. **Platform AI Agents** 💜
- **Purpose**: Full platform service with custom prompts and formatted JSON output
- **Icon**: Shield
- **Pricing**: Premium - Full platform features
- **Features**:
  - Custom system prompts for specialized behavior
  - Full AI model + oracle processing on our platform
  - Nicely formatted JSON output
  - Complete AI agent solution
- **Best for**: Enterprise solutions, specialized use cases, full-service AI agents

## Technical Implementation

### Frontend (ChatInterface.tsx)
- Service mode selector with visual cards
- Dynamic system prompt input for custom agents
- Conditional oracle selector based on mode

### Backend (completion.ts)
- Service mode detection in API requests
- Different response formatting based on mode
- Cost calculation per service mode

## Example Usage

```javascript
// RAW Response mode
const payload = {
  messages: [{ role: 'user', content: 'What is the weather?' }],
  serviceMode: 'models-only',
  oracleServices: ['web-oracle']
};

// Platform AI Agents mode
const payload = {
  messages: [{ role: 'user', content: 'Analyze this data' }],
  serviceMode: 'custom-agents',
  systemPrompt: 'You are a data analyst...',
  oracleServices: ['web-oracle', 'stock-data']
};
```

## Benefits

- **No Learning Curve**: Existing users can continue using the platform normally
- **Scalable Pricing**: Users choose their complexity level and pay accordingly
- **Professional Appeal**: Attracts developers and enterprises with advanced features
- **Market Differentiation**: No competitor offers this unified approach 