# Service Mode Restrictions for Automatic Oracle Detection

## Overview

Automatic oracle detection is a **premium feature** exclusively available in **Platform AI Agents** mode. This ensures that the feature is properly monetized and doesn't interfere with existing platform functionalities.

## Service Mode Behavior

### 🟣 Platform AI Agents Mode (`custom-agents`)
- ✅ **Automatic oracle detection enabled**
- ✅ **Manual oracle selection available**
- ✅ **Custom system prompts**
- ✅ **Formatted JSON output**
- ✅ **Premium pricing**

**When no oracles are manually selected:**
- System automatically analyzes the query
- Selects appropriate oracles based on content
- Integrates oracle data seamlessly into responses

**When oracles are manually selected:**
- Respects manual selection
- Bypasses automatic detection
- Uses selected oracles as specified

### 🔵 RAW Response Mode (`models-only`)
- ❌ **Automatic oracle detection disabled**
- ✅ **Manual oracle selection required**
- ✅ **Raw data output**
- ✅ **Lower pricing**

**Oracle behavior:**
- Users must manually select oracles
- No automatic detection occurs
- Raw oracle data provided without processing
- Maintains transparency for experienced users

## Implementation Details

### API Request Structure
```json
{
  "messages": [...],
  "serviceMode": "custom-agents", // or "models-only"
  "oracleServices": ["web-oracle"], // optional - manual selection
  "model": "deepseek-ai/DeepSeek-R1"
}
```

### Response Structure
```json
{
  "content": "AI response",
  "oracle_detection": {
    "wasAutomatic": true, // only true in Platform AI Agents mode
    "shouldUseOracles": true,
    "reason": "Query requires real-time data (weather domain)",
    "selectedOracles": ["weather-oracle"],
    "analysis": {
      "domain": "weather",
      "intent": "real_time",
      "confidence": 0.85
    }
  },
  "oracleData": { /* oracle response data */ }
}
```

## Code Implementation

### Service Mode Check
```typescript
const isPlatformAgentMode = serviceMode === 'custom-agents';
const hasManualOracleSelection = oracleServices && oracleServices.length > 0;

if (isPlatformAgentMode && !hasManualOracleSelection) {
  // Perform automatic oracle detection
  const autoDetection = detectAndSelectOracles(lastUserMessage);
  // ... process automatic detection
} else if (hasManualOracleSelection) {
  // Use manual oracle selection
  finalOracleServices = oracleServices;
} else if (!isPlatformAgentMode) {
  // RAW Response mode - no automatic detection
  console.log('RAW Response mode - manual oracle selection required');
}
```

## Benefits of This Approach

### For Platform AI Agents Users
1. **Seamless Experience**: No need to think about oracles
2. **Premium Features**: Advanced AI processing and formatting
3. **Intelligent Selection**: Automatic oracle selection based on query content
4. **Cost Justification**: Premium pricing for premium features

### For RAW Response Users
1. **Full Control**: Manual oracle selection for experienced users
2. **Transparency**: See exactly what data each oracle provides
3. **Lower Cost**: Basic pricing for users who prefer manual control
4. **No Interference**: Existing workflows remain unchanged

### For Platform Stability
1. **Clear Feature Boundaries**: No confusion about which features are available
2. **Proper Monetization**: Premium features in premium mode
3. **Backward Compatibility**: Existing RAW Response users unaffected
4. **Scalable Architecture**: Easy to add more premium features

## Testing

Use the updated test script to verify behavior:

```bash
node test_automatic_oracles.js
```

This will test both service modes and show:
- Platform AI Agents: Automatic detection when no oracles selected
- RAW Response: Manual selection required message
- Manual override: Respects manual oracle selection in both modes

## Future Considerations

- **Feature Parity**: Consider which features should be exclusive to Platform AI Agents
- **Pricing Tiers**: Ensure pricing reflects feature differences
- **User Experience**: Maintain clear distinction between modes
- **Migration Path**: Easy upgrade from RAW Response to Platform AI Agents 