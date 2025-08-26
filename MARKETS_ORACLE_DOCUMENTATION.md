# Markets Oracle - Complete API Documentation

> **Professional-grade financial market data API for AI agents, trading applications, and financial analysis tools**

[![Oraicle Platform](https://img.shields.io/badge/Platform-Oraicle.me-blue)](https://oraicle.me)
[![API Status](https://img.shields.io/badge/API%20Status-Active-green)](https://status.oraicle.me/)
[![Documentation](https://img.shields.io/badge/Docs-Latest-brightgreen)](https://docs.oraicle.me/)

---

## 📋 Table of Contents

- [Overview](#overview)
- [Quick Start](#quick-start)
- [Authentication](#authentication)
- [API Endpoints](#api-endpoints)
- [Data Formats](#data-formats)
- [Integration Examples](#integration-examples)
- [AI Agent Patterns](#ai-agent-patterns)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)
- [Performance Optimization](#performance-optimization)
- [Production Deployment](#production-deployment)
- [Compliance & Security](#compliance--security)
- [Support & Resources](#support--resources)

---

## 🎯 Overview

The Markets Oracle provides real-time and historical financial market data through the [Oraicle.me platform](https://oraicle.me). Built for enterprise use, it offers comprehensive access to stock quotes, options data, market trends, and financial insights using Yahoo Finance data sources.

### ✨ Key Features

- **Real-time Market Data** - Live quotes, volume, and market metrics
- **Comprehensive Options Data** - Full options chains with Greeks and volatility
- **Historical Analysis** - Multi-timeframe historical data for backtesting
- **Market Intelligence** - Trending symbols, analyst insights, and recommendations
- **Enterprise Ready** - Rate limiting, caching, and professional error handling
- **AI Agent Optimized** - Perfect for autonomous trading and analysis systems

---

## 🚀 Quick Start

### Base URL
```bash
https://api.oraicle.me/v1
```

### Authentication
```bash
Authorization: Bearer <your_api_key>
```

### Python Example
```python
import requests

api_key = "<your_api_key>"
base_url = "https://api.oraicle.me/v1"

# Get real-time stock quote
response = requests.post(
    f"{base_url}/oracles/stock",
    headers={
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    },
    json={
        "mode": "quote",
        "symbols": ["AAPL", "MSFT"]
    }
)

data = response.json()
print(f"AAPL Price: ${data['data']['AAPL']['quote']['regularMarketPrice']}")
```

### JavaScript Example
```javascript
const apiKey = "<your_api_key>";
const baseUrl = "https://api.oraicle.me/v1";

async function getStockQuote() {
  const response = await fetch(`${baseUrl}/oracles/stock`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      mode: 'quote',
      symbols: ['AAPL', 'MSFT']
    })
  });
  
  const data = await response.json();
  console.log(`AAPL Price: $${data.data.AAPL.quote.regularMarketPrice}`);
}

getStockQuote();
```

### cURL Example
```bash
curl -X POST "https://api.oraicle.me/v1/oracles/stock" \
  -H "Authorization: Bearer <your_api_key>" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "quote",
    "symbols": ["AAPL", "MSFT"]
  }'
```

---

## 🔐 Authentication

### API Key Management
```python
import os
from cryptography.fernet import Fernet

class SecureAPIClient:
    def __init__(self):
        self.encryption_key = Fernet.generate_key()
        self.cipher = Fernet(self.encryption_key)
    
    def store_api_key(self, api_key):
        encrypted = self.cipher.encrypt(api_key.encode())
        os.environ['ENCRYPTED_API_KEY'] = encrypted.hex()
    
    def get_api_key(self):
        encrypted_hex = os.environ.get('ENCRYPTED_API_KEY')
        if encrypted_hex:
            encrypted = bytes.fromhex(encrypted_hex)
            return self.cipher.decrypt(encrypted).decode()
        return None
```

---

## 📊 API Endpoints

### 1. Quote Mode - Real-Time Stock Data

Get comprehensive real-time stock information including price, volume, market cap, and more.

**Request:**
```json
{
  "mode": "quote",
  "symbols": ["AAPL", "MSFT", "GOOGL"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "AAPL": {
      "symbol": "AAPL",
      "quote": {
        "regularMarketPrice": 227.16,
        "regularMarketVolume": 30934672,
        "marketCap": 3371145363456,
        "shortName": "Apple Inc.",
        "currency": "USD"
      },
      "timestamp": "2025-08-26T01:05:05.514Z"
    }
  },
  "meta": {
    "mode": "quote",
    "symbols": ["AAPL", "MSFT", "GOOGL"],
    "ts": "2025-08-26T01:05:05.514Z",
    "requestId": "req_1756170305514_jht5emp7wkj",
    "dataPoints": 3,
    "errorCount": 0,
    "warningCount": 0
  }
}
```

**Use Cases:**
- Real-time portfolio monitoring
- Live price alerts
- Market data dashboards
- Trading bot price feeds

---

### 2. Summary Mode - Financial Overview

Get comprehensive financial summary including price, financial data, and statistics.

**Request:**
```json
{
  "mode": "summary",
  "symbols": ["AAPL"],
  "summaryModules": ["price", "financialData", "defaultKeyStatistics"]
}
```

**Available Modules:**
- `price` - Current price and market data
- `summaryDetail` - Company overview and statistics
- `financialData` - Financial ratios and metrics
- `defaultKeyStatistics` - Key performance indicators
- `assetProfile` - Company profile and description
- `recommendationTrend` - Analyst recommendations
- `earnings` - Earnings data and estimates
- `secFilings` - SEC filing information

---

### 3. Options Mode - Options Chain Data

Access comprehensive options trading data including strikes, expiration dates, and Greeks.

**Request:**
```json
{
  "mode": "options",
  "symbols": ["AAPL"],
  "options": {
    "date": "2025-09-19"
  }
}
```

**Use Cases:**
- Options trading strategies
- Risk management
- Volatility analysis
- Options screening

---

### 4. Trending Mode - Market Trends

Get trending symbols and market sentiment indicators.

**Request:**
```json
{
  "mode": "trending",
  "trendingRegion": "US"
}
```

**Available Regions:**
- `US` - United States
- `GB` - United Kingdom
- `CA` - Canada
- `AU` - Australia
- `DE` - Germany

---

### 5. Historical Mode - Price History

Access historical price data for technical analysis and backtesting.

**Request:**
```json
{
  "mode": "historical",
  "symbols": ["AAPL"],
  "timeRange": "1mo",
  "interval": "1d"
}
```

**Time Ranges:**
- `1d` - 1 day
- `5d` - 5 days
- `1mo` - 1 month
- `3mo` - 3 months
- `6mo` - 6 months
- `1y` - 1 year
- `5y` - 5 years
- `max` - Maximum available

**Intervals:**
- `1m`, `2m`, `5m`, `15m`, `30m` - Intraday (max 7 days)
- `60m`, `90m` - Hourly
- `1d`, `1wk`, `1mo`, `3mo` - Daily and above

---

### 6. Chart Mode - Advanced Charting

Get detailed chart data for advanced analysis and visualization.

**Request:**
```json
{
  "mode": "chart",
  "symbols": ["AAPL"],
  "chartRange": "1d",
  "interval": "5m",
  "includePrePost": true
}
```

---

### 7. Spark Mode - Quick Overview

Get quick price overview for multiple symbols.

**Request:**
```json
{
  "mode": "spark",
  "symbols": ["AAPL", "MSFT", "GOOGL", "AMZN", "TSLA"]
}
```

---

### 8. Insights Mode - Analyst Insights

Access analyst insights and market intelligence.

**Request:**
```json
{
  "mode": "insights",
  "symbols": ["AAPL"]
}
```

---

### 9. Recommendations Mode - Related Symbols

Get related symbols and market correlations.

**Request:**
```json
{
  "mode": "recommendations",
  "symbols": ["AAPL"]
}
```

---

## 📈 Data Formats

### Quote Data Structure
```json
{
  "symbol": "AAPL",
  "quote": {
    "regularMarketPrice": 227.16,
    "regularMarketVolume": 30934672,
    "regularMarketDayHigh": 229.3,
    "regularMarketDayLow": 226.24,
    "regularMarketOpen": 226.405,
    "regularMarketPreviousClose": 227.76,
    "regularMarketChange": -0.599991,
    "regularMarketChangePercent": -0.0026343102,
    "marketCap": 3371145363456,
    "shortName": "Apple Inc.",
    "longName": "Apple Inc.",
    "currency": "USD",
    "exchange": "NMS",
    "exchangeName": "NasdaqGS",
    "marketState": "POSTPOST"
  },
  "timestamp": "2025-08-26T01:05:05.514Z"
}
```

### Options Data Structure
```json
{
  "symbol": "AAPL",
  "options": {
    "expirationDates": [1735689600, 1738368000, 1741046400],
    "strikes": [220, 225, 230, 235, 240, 245, 250],
    "calls": [
      {
        "contractSymbol": "AAPL250119C00220000",
        "strike": 220,
        "lastPrice": 7.16,
        "bid": 7.15,
        "ask": 7.17,
        "volume": 1234,
        "openInterest": 5678,
        "impliedVolatility": 0.25,
        "delta": 0.85,
        "gamma": 0.02,
        "theta": -0.15,
        "vega": 0.45
      }
    ],
    "puts": [...]
  }
}
```

### Historical Data Structure
```json
{
  "symbol": "AAPL",
  "historical": [
    {
      "date": "2025-08-25T00:00:00.000Z",
      "open": 226.405,
      "high": 229.3,
      "low": 226.24,
      "close": 227.16,
      "volume": 30934672,
      "adjClose": 227.16
    }
  ]
}
```

---

## 🔧 Integration Examples

### Multi-Symbol Batch Processing
```python
import asyncio
import aiohttp

class MarketDataClient:
    def __init__(self, api_key):
        self.api_key = api_key
        self.base_url = "https://api.oraicle.me/v1"
    
    async def get_multiple_data_types(self, symbols):
        async with aiohttp.ClientSession() as session:
            headers = {"Authorization": f"Bearer {self.api_key}"}
            
            # Get quotes and options for multiple symbols
            tasks = [
                self._make_request(session, headers, {
                    "mode": "quote", 
                    "symbols": symbols
                }),
                self._make_request(session, headers, {
                    "mode": "options", 
                    "symbols": symbols
                })
            ]
            
            results = await asyncio.gather(*tasks)
            return results
    
    async def _make_request(self, session, headers, data):
        async with session.post(
            f"{self.base_url}/oracles/stock",
            headers=headers,
            json=data
        ) as response:
            return await response.json()

# Usage
client = MarketDataClient('<your_api_key>')
results = await client.get_multiple_data_types(['AAPL', 'MSFT', 'GOOGL'])
```

### Real-Time Monitoring
```python
class MarketMonitor:
    def __init__(self, api_key, symbols):
        self.api_key = api_key
        self.symbols = symbols
        self.base_url = "https://api.oraicle.me/v1"
        self.running = False
    
    async def start_monitoring(self, callback, interval_ms=30000):
        self.running = True
        
        while self.running:
            try:
                response = await self._fetch_data()
                callback(response)
                await asyncio.sleep(interval_ms / 1000)
            except Exception as e:
                print(f"Monitoring error: {e}")
                await asyncio.sleep(10)
    
    async def _fetch_data(self):
        async with aiohttp.ClientSession() as session:
            async with session.post(
                f"{self.base_url}/oracles/stock",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json={"mode": "quote", "symbols": self.symbols}
            ) as response:
                return await response.json()
    
    def stop_monitoring(self):
        self.running = False

# Usage
monitor = MarketMonitor('<your_api_key>', ['AAPL', 'MSFT'])
monitor.start_monitoring(lambda data: print('Market update:', data))
```

---

## 🤖 AI Agent Patterns

### Research Agent
```python
class MarketResearchAgent:
    def __init__(self, api_key):
        self.api_key = api_key
        self.base_url = "https://api.oraicle.me/v1"
    
    async def research_company(self, symbol):
        # Get comprehensive company data
        summary = await self._get_summary(symbol)
        quote = await self._get_quote(symbol)
        options = await self._get_options(symbol)
        
        return {
            'company': summary,
            'current_price': quote['regularMarketPrice'],
            'options_volatility': self._analyze_options(options),
            'recommendation': self._generate_recommendation(summary, quote)
        }
    
    async def _get_summary(self, symbol):
        # Implementation details...
        pass
```

### Portfolio Agent
```python
class PortfolioAgent:
    def __init__(self, api_key):
        self.api_key = api_key
        self.base_url = "https://api.oraicle.me/v1"
    
    async def analyze_portfolio(self, positions):
        symbols = [pos['symbol'] for pos in positions]
        
        response = await self._make_request({
            "mode": "quote",
            "symbols": symbols
        })
        
        # Calculate portfolio metrics
        total_value = 0
        for pos in positions:
            current_price = response['data'][pos['symbol']]['quote']['regularMarketPrice']
            pos['current_value'] = pos['shares'] * current_price
            total_value += pos['current_value']
        
        return {
            'total_value': total_value,
            'positions': positions,
            'performance': self._calculate_performance(positions)
        }
```

---

## ⚠️ Error Handling

### Circuit Breaker Pattern
```python
class CircuitBreaker:
    def __init__(self, failure_threshold=5, recovery_timeout=60):
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        self.state = "CLOSED"  # CLOSED, OPEN, HALF_OPEN
        self.failure_count = 0
        self.last_failure_time = None
    
    async def call(self, func, *args, **kwargs):
        if self.state == "OPEN":
            if self._should_attempt_reset():
                self.state = "HALF_OPEN"
            else:
                raise Exception("Circuit breaker is OPEN")
        
        try:
            result = await func(*args, **kwargs)
            self._on_success()
            return result
        except Exception as e:
            self._on_failure()
            raise e
```

### Comprehensive Error Handling
```python
class ResilientMarketClient:
    def __init__(self, api_key):
        self.api_key = api_key
        self.base_url = "https://api.oraicle.me/v1"
        self.circuit_breaker = CircuitBreaker()
    
    async def make_request(self, data):
        async def _api_call():
            async with aiohttp.ClientSession() as session:
                async with session.post(
                    f"{self.base_url}/oracles/stock",
                    headers={"Authorization": f"Bearer {self.api_key}"},
                    json=data,
                    timeout=aiohttp.ClientTimeout(total=30)
                ) as response:
                    if response.status >= 500:
                        raise Exception(f"Server error: {response.status}")
                    
                    result = await response.json()
                    if 'error' in result:
                        raise Exception(f"API error: {result['error']}")
                    
                    return result
        
        return await self.circuit_breaker.call(_api_call)
```

---

## 🚦 Rate Limiting

### Token Bucket Rate Limiter
```python
class TokenBucketRateLimiter:
    def __init__(self, tokens_per_second, bucket_size):
        self.tokens_per_second = tokens_per_second
        self.bucket_size = bucket_size
        self.tokens = bucket_size
        self.last_refill = time.time()
    
    async def acquire(self, tokens=1):
        now = time.time()
        
        # Refill tokens
        time_passed = now - self.last_refill
        tokens_to_add = time_passed * self.tokens_per_second
        self.tokens = min(self.bucket_size, self.tokens + tokens_to_add)
        self.last_refill = now
        
        # Check if we can acquire tokens
        if self.tokens >= tokens:
            self.tokens -= tokens
            return True
        
        return False
    
    async def wait_for_tokens(self, tokens=1):
        while not await self.acquire(tokens):
            tokens_needed = tokens - self.tokens
            wait_time = tokens_needed / self.tokens_per_second
            await asyncio.sleep(wait_time)
```

---

## 📊 Performance Optimization

### Caching Strategy
```python
import redis
import json

class CachedMarketClient:
    def __init__(self, api_key, redis_client):
        self.api_key = api_key
        self.redis = redis_client
        self.base_url = "https://api.oraicle.me/v1"
    
    async def get_cached_data(self, cache_key, ttl_seconds, fetch_func):
        # Try to get from cache
        cached = self.redis.get(cache_key)
        if cached:
            return json.loads(cached)
        
        # Fetch fresh data
        data = await fetch_func()
        
        # Cache the data
        self.redis.setex(cache_key, ttl_seconds, json.dumps(data))
        
        return data
    
    async def get_quote_with_cache(self, symbol):
        cache_key = f"quote:{symbol}:{datetime.now().strftime('%Y%m%d:%H')}"
        return await self.get_cached_data(
            cache_key,
            3600,  # 1 hour cache for quotes
            lambda: self._fetch_quote(symbol)
        )
```

### Batch Processing
```python
class BatchMarketClient:
    def __init__(self, api_key, batch_size=50):
        self.api_key = api_key
        self.batch_size = batch_size
        self.base_url = "https://api.oraicle.me/v1"
    
    async def get_quotes_batch(self, symbols):
        results = {}
        
        # Process in batches
        for i in range(0, len(symbols), self.batch_size):
            batch = symbols[i:i + self.batch_size]
            
            response = await self._make_request({
                "mode": "quote",
                "symbols": batch
            })
            
            results.update(response['data'])
            
            # Rate limiting - small delay between batches
            await asyncio.sleep(0.1)
        
        return results
```

---

## 🚀 Production Deployment

### Docker Configuration
```dockerfile
FROM python:3.11-slim

RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN useradd -m -u 1000 appuser && chown -R appuser:appuser /app
USER appuser

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD python -c "import requests; requests.get('http://localhost:8000/health')"

EXPOSE 8000

CMD ["python", "main.py"]
```

### Docker Compose
```yaml
version: '3.8'

services:
  markets-oracle:
    build: .
    ports:
      - "8000:8000"
    environment:
      - ORAICLE_API_KEY=${ORAICLE_API_KEY}
      - LOG_LEVEL=INFO
      - REDIS_URL=redis://redis:6379
    depends_on:
      - redis
    volumes:
      - ./logs:/app/logs
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    restart: unless-stopped

volumes:
  redis_data:
```

---

## 🔒 Compliance & Security

### Data Validation
```python
class MarketDataValidator:
    def __init__(self):
        self.rules = self._initialize_rules()
    
    def validate_data(self, data, data_type):
        errors = []
        warnings = []
        
        if data_type not in self.rules:
            warnings.append(f"No validation rules for data type: {data_type}")
            return {'errors': errors, 'warnings': warnings}
        
        rules = self.rules[data_type]
        
        for rule in rules:
            field_value = data.get(rule.field)
            
            # Check required fields
            if rule.required and field_value is None:
                errors.append(f"Required field '{rule.field}' is missing")
                continue
            
            # Type checking
            if rule.type_check and not isinstance(field_value, rule.type_check):
                errors.append(f"Field '{rule.field}' must be {rule.type_check.__name__}")
                continue
            
            # Numeric range validation
            if isinstance(field_value, (int, float)):
                if rule.min_value is not None and field_value < rule.min_value:
                    errors.append(f"Field '{rule.field}' must be >= {rule.min_value}")
                
                if rule.max_value is not None and field_value > rule.max_value:
                    errors.append(f"Field '{rule.field}' must be <= {rule.max_value}")
        
        return {'errors': errors, 'warnings': warnings}
```

---

## 📚 Additional Resources

### SDK Libraries
- **Python**: `pip install oraicle-python-sdk`
- **JavaScript**: `npm install oraicle-js-sdk`
- **Java**: Available in Maven Central
- **C#**: Available in NuGet

### Community & Support
- **Documentation**: [https://docs.oraicle.me/](https://docs.oraicle.me/)
- **API Status**: [https://status.oraicle.me/](https://status.oraicle.me/)
- **Support**: [support@oraicle.me](mailto:support@oraicle.me)
- **Discord**: [https://discord.gg/oraicle](https://discord.gg/oraicle)

### Rate Limits & Pricing
- **Free Tier**: 1,000 requests/month
- **Pro Tier**: 100,000 requests/month
- **Enterprise**: Custom limits
- **Rate Limits**: 60 requests/minute (configurable)

---

## 🎯 Getting Started Checklist

- [ ] **Get API Key**: Sign up at [oraicle.me](https://oraicle.me)
- [ ] **Choose Endpoint**: Select the data type you need
- [ ] **Test Connection**: Use the quick start examples
- [ ] **Implement Error Handling**: Add retry logic and validation
- [ ] **Add Caching**: Implement appropriate caching strategies
- [ ] **Monitor Usage**: Track API calls and performance
- [ ] **Scale Up**: Optimize for production workloads

---

## 📞 Support & Resources

### Getting Help
- **Documentation**: [https://docs.oraicle.me/](https://docs.oraicle.me/)
- **API Status**: [https://status.oraicle.me/](https://status.oraicle.me/)
- **Support Email**: [support@oraicle.me](mailto:support@oraicle.me)
- **Developer Discord**: [https://discord.gg/oraicle](https://discord.gg/oraicle)
- **GitHub Issues**: [https://github.com/oraicle/oraicle/issues](https://github.com/oraicle/oraicle/issues)

### Community Resources
- **Blog**: [https://oraicle.me/blog](https://oraicle.me/blog)
- **Tutorials**: [https://oraicle.me/tutorials](https://oraicle.me/tutorials)
- **Examples**: [https://oraicle.me/examples](https://oraicle.me/examples)
- **SDKs**: [https://oraicle.me/sdks](https://oraicle.me/sdks)

---

**Platform**: [Oraicle.me](https://oraicle.me) - Global AI Agent Platform  
**Oracle Type**: Markets Data  
**Data Source**: Yahoo Finance (unofficial API)  
**Use Case**: AI Agent Research, Analysis, and Monitoring  
**Documentation Version**: 2.0  
**Last Updated**: August 2025

---

<div align="center">

**Made with ❤️ by the Oraicle Team**

[![Oraicle](https://img.shields.io/badge/Oraicle-Platform-blue?style=for-the-badge&logo=github)](https://oraicle.me)
[![Documentation](https://img.shields.io/badge/Documentation-Latest-brightgreen?style=for-the-badge)](https://docs.oraicle.me/)
[![Support](https://img.shields.io/badge/Support-Available-green?style=for-the-badge)](mailto:support@oraicle.me)

</div>
