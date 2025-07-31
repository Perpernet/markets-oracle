# Automatic Oracle Detection

## Overview

The Oraicle platform now features **automatic oracle detection** as a premium feature exclusively for **Platform AI Agents** service mode. This analyzes user queries and automatically selects the most appropriate oracles without requiring manual selection, creating a seamless GPT-like experience where oracles work intelligently in the background.

**Note**: Automatic oracle detection is only available in **Platform AI Agents** mode. RAW Response mode still requires manual oracle selection.

## How It Works

### 1. Service Mode Check
The system first checks if the user is in **Platform AI Agents** mode:

- **Platform AI Agents mode** → Automatic detection enabled
- **RAW Response mode** → Manual oracle selection required

### 2. Query Analysis
When in Platform AI Agents mode and no oracles are manually selected, the system automatically:

- **Analyzes the query content** for domain-specific keywords
- **Detects entities** like stock symbols, company names, locations
- **Identifies intent** (information retrieval, analysis, comparison, etc.)
- **Determines if real-time data is needed**

### 3. Oracle Selection
Based on the analysis, the system automatically selects appropriate oracles:

- **Weather queries** → `weather-oracle`
- **Stock/Finance queries** → `stock-oracle`
- **News/Current events** → `web-oracle`
- **Technology queries** → `web-oracle`
- **General queries** → No oracles (unless high confidence)

### 4. Seamless Integration
Selected oracles are automatically called and their data is integrated into the AI response, providing real-time information without any user intervention.

## Supported Query Types

### Weather Queries
```
"What's the weather like in New York today?"
"Is it going to rain tomorrow?"
"What's the temperature in London?"
```

### Stock/Finance Queries
```
"What's the current price of AAPL?"
"How is Tesla stock performing?"
"What are the latest earnings for Microsoft?"
"Show me Bitcoin price"
```

### News/Current Events
```
"What are the latest tech news?"
"Breaking news today"
"Latest updates on AI development"
```

### Technology Queries
```
"Latest AI developments"
"New software releases"
"Tech startup news"
```

## API Response

The API now includes oracle detection information in the response:

```json
{
  "content": "AI response with oracle data integrated",
  "oracle_detection": {
    "wasAutomatic": true,
    "shouldUseOracles": true,
    "reason": "Query requires real-time data (weather domain)",
    "selectedOracles": ["weather-oracle"],
    "analysis": {
      "domain": "weather",
      "intent": "real_time",
      "confidence": 0.85,
      "entities": ["New York"],
      "requiresRealTimeData": true
    }
  },
  "oracleData": {
    "weather-oracle": {
      "data": { /* weather data */ },
      "success": true
    }
  }
}
```

## Service Mode Behavior

### Platform AI Agents Mode
- **Automatic detection enabled** when no oracles are manually selected
- **Manual override available** - users can still manually select oracles
- **Premium features** including custom system prompts and formatted output

### RAW Response Mode
- **Manual oracle selection required** - no automatic detection
- **Raw data output** - unprocessed oracle and model responses
- **Lower cost** - basic pricing for experienced users

### Manual Override
Users can still manually select oracles in either mode:

```json
{
  "messages": [...],
  "oracleServices": ["web-oracle", "stock-oracle"], // Manual selection
  "serviceMode": "custom-agents" // Platform AI Agents mode
}
```

When oracles are manually selected, automatic detection is bypassed.

## Benefits

### Platform AI Agents Mode
1. **Seamless Experience**: No need to manually select oracles
2. **Intelligent Selection**: Automatically chooses the right oracles
3. **Real-time Data**: Provides current information when needed
4. **Cost Efficient**: Only uses oracles when necessary
5. **GPT-like UX**: Works like ChatGPT with enhanced capabilities
6. **Premium Features**: Custom system prompts and formatted output

### RAW Response Mode
1. **Full Control**: Manual oracle selection for experienced users
2. **Raw Data Access**: Direct access to unprocessed oracle responses
3. **Lower Cost**: Basic pricing for users who prefer manual control
4. **Transparency**: See exactly what data each oracle provides

## Technical Implementation

### Core Functions

- `analyzeQuery(query)`: Analyzes query content and suggests oracles
- `selectOptimalOracles(analysis, availableOracles)`: Selects best oracles
- `detectAndSelectOracles(query)`: Main function for automatic detection

### Integration Points

- **Chat API**: Automatically detects and calls oracles
- **Response Format**: Includes detection metadata
- **Error Handling**: Graceful fallback when oracles fail

## Testing

Use the test script to verify automatic detection:

```bash
node test_automatic_oracles.js
```

This will test various query types and show the automatic oracle selection results.

## Future Enhancements

- **Learning from user behavior** to improve detection accuracy
- **More sophisticated entity recognition**
- **Context-aware oracle selection** based on conversation history
- **Custom oracle detection rules** for specific use cases 