## Oracle Response Format

All oracles now return **raw provider data** with minimal billing metadata, following industry best practices for API resellers:

### Response Format
```json
{
  "data": {
    // Raw provider response - exactly as returned by the original provider
    // No Oraicle processing, filtering, or modification
  },
  "billing": {
    "request_id": "oraicle_1234567890_abc123def",
    "cost_usd": 0.003,
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

### Available Oracles

#### Web Search Oracle (`web-oracle`)
- **Provider**: Brave Search API
- **Cost**: $0.003 per query
- **Raw Data**: Complete Brave Search response including `query`, `mixed`, `web`, `news`, `videos`, etc.

#### Weather Oracle (`weather-oracle`)
- **Provider**: WeatherAPI.com
- **Cost**: $0.005 per query
- **Raw Data**: Complete weather data including `location`, `current`, `forecast`, `alerts`, etc.

#### Code Interpreter Oracle (`code-interpreter`)
- **Provider**: Custom code execution engine
- **Cost**: $0.01 per query
- **Raw Data**: Code execution results and output

### Usage Examples

#### Basic Oracle Interface (Raw Data)
```javascript
// Get raw Brave Search results
const response = await fetch('/api/oracle/raw', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    oracle: 'web-oracle',
    query: 'artificial intelligence news',
    userTier: 'basic'
  })
});

const result = await response.json();
console.log('Raw provider data:', result.data);
console.log('Billing info:', result.billing);
```

#### Direct Oracle Endpoints
```javascript
// Direct Brave Search oracle
const response = await fetch('/api/oracles/brave-search', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: 'weather in London' })
});

const result = await response.json();
// result.data contains raw Brave Search response
// result.billing contains Oraicle billing metadata
```

### Benefits of Raw Provider Data

✅ **Developer Experience**
- Familiar provider response format
- No learning curve for new response structure
- Direct compatibility with existing code

✅ **Transparency**
- Customers see exactly what they're paying for
- No hidden processing or modifications
- Clear value proposition (better pricing, same data)

✅ **Industry Standard**
- Follows API reseller best practices
- Customers expect provider-native responses
- Easier integration and debugging

✅ **Performance**
- Smaller response size
- Less processing overhead
- Faster transmission 