import yahooFinance from 'yahoo-finance2';
import { OracleInterface, OracleResult, OracleOptions, ValidationResult } from '../OracleRegistry';

// ===== STOCK ORACLE IMPLEMENTATION =====

export class StockOracle implements OracleInterface {
  id = 'stock-oracle';
  name = 'Stock Data Oracle';
  description = 'Real-time financial data from Yahoo Finance with comprehensive market analysis';
  version = '2.0.0';
  category = 'data' as const;
  
  capabilities = {
    domains: ['finance', 'investment', 'trading', 'economics', 'cryptocurrency'],
    dataTypes: ['stock_prices', 'market_data', 'financial_statements', 'crypto_prices', 'indices'],
    reliability: 'high' as const,
    latency: 'low' as const,
    rateLimit: {
      requestsPerMinute: 30,
      requestsPerHour: 500,
    },
    supportedFormats: ['json'],
    requiresAuth: false,
    maxQueryLength: 1000,
    batchSupported: true,
  };

  pricing = {
    baseCost: 0.003,
    costPerRequest: 0.003,
    currency: 'USD',
    tier: 'basic' as const,
  };

  async perform(query: string, options?: OracleOptions): Promise<OracleResult> {
    const startTime = Date.now();
    const requestId = `stock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    try {
      // Validate query
      const validation = await this.validate(query);
      if (!validation.valid) {
        return {
          success: false,
          data: null,
          metadata: {
            oracleId: this.id,
            query,
            timestamp: new Date().toISOString(),
            processingTime: Date.now() - startTime,
            cost: 0,
          },
          error: {
            code: 'VALIDATION_ERROR',
            type: 'validation',
            message: validation.errors.join(', '),
            retryable: false,
          },
        };
      }

      // Extract symbols from query
      const symbols = this.extractSymbols(query);
      if (symbols.length === 0) {
        return {
          success: false,
          data: null,
          metadata: {
            oracleId: this.id,
            query,
            timestamp: new Date().toISOString(),
            processingTime: Date.now() - startTime,
            cost: 0,
          },
          error: {
            code: 'NO_SYMBOLS_FOUND',
            type: 'validation',
            message: 'No valid stock symbols found in query',
            retryable: false,
          },
        };
      }

      // Check if query requires historical data
      const timeRange = this.extractTimeRange(query);
      const requiresHistoricalData = timeRange !== null;
      
      console.log(`🔍 [StockOracle] Query requires historical data: ${requiresHistoricalData}, time range: ${timeRange}`);

      // Determine modules to fetch based on query and options
      const modules = this.determineModules(query, options);
      
      // Fetch data for all symbols
      const results: Record<string, any> = {};
      const errors: string[] = [];

      for (const symbol of symbols) {
        try {
          let symbolData: any = {};

          // Always fetch current data
          const currentData = await (yahooFinance as any).quoteSummary(symbol, { modules });
          symbolData.current = this.extractSummary(currentData, symbol);
          symbolData.raw = currentData;

          // Fetch historical data if required
          if (requiresHistoricalData && timeRange) {
            console.log(`📈 [StockOracle] Fetching historical data for ${symbol} with range: ${timeRange}`);
            const historicalData = await this.fetchHistoricalData(symbol, timeRange);
            symbolData.historical = historicalData;
          }

          results[symbol] = {
            ...symbolData,
            symbol,
            timestamp: new Date().toISOString(),
          };
        } catch (error: any) {
          // Handle Yahoo validation errors gracefully
          if (error && error.result) {
            results[symbol] = {
              summary: null,
              raw: error.result,
              symbol,
              validationError: error.message || 'Yahoo validation error',
              timestamp: new Date().toISOString(),
            };
            errors.push(`Validation error for ${symbol}: ${error.message}`);
          } else {
            results[symbol] = {
              error: error.message || 'Unknown error',
              symbol,
              timestamp: new Date().toISOString(),
            };
            errors.push(`Error fetching ${symbol}: ${error.message}`);
          }
        }
      }

      const processingTime = Date.now() - startTime;

      // Calculate total cost (higher for historical data)
      const baseCost = this.pricing.costPerRequest;
      const historicalCost = requiresHistoricalData ? baseCost * 2 : 0; // Historical data costs more
      const totalCost = (baseCost + historicalCost) * symbols.length;

      return {
        success: errors.length < symbols.length, // Success if at least one symbol worked
        data: {
          symbols: results,
          query,
          totalSymbols: symbols.length,
          successfulSymbols: Object.values(results).filter((r: any) => r.current || r.raw).length,
          timeRange: timeRange || undefined,
          hasHistoricalData: requiresHistoricalData,
          errors: errors.length > 0 ? errors : undefined,
        },
        metadata: {
          oracleId: this.id,
          query,
          timestamp: new Date().toISOString(),
          processingTime,
          cost: totalCost,
          tokensUsed: this.estimateTokens(query),
        },
      };

    } catch (error) {
      const processingTime = Date.now() - startTime;
      
      return {
        success: false,
        data: null,
        metadata: {
          oracleId: this.id,
          query,
          timestamp: new Date().toISOString(),
          processingTime,
          cost: 0,
        },
        error: {
          code: 'EXECUTION_ERROR',
          type: 'provider',
          message: error instanceof Error ? error.message : 'Unknown error occurred',
          retryable: true,
        },
      };
    }
  }

  async validate(query: string): Promise<ValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check query length
    if (query.length > this.capabilities.maxQueryLength) {
      errors.push(`Query exceeds maximum length of ${this.capabilities.maxQueryLength} characters`);
    }

    // Check for empty query
    if (!query.trim()) {
      errors.push('Query cannot be empty');
    }

    // Check for potential symbols
    const symbols = this.extractSymbols(query);
    if (symbols.length === 0) {
      warnings.push('No stock symbols detected in query');
    } else if (symbols.length > 10) {
      warnings.push('Large number of symbols may impact performance');
    }

    // Check for potentially problematic queries
    if (query.toLowerCase().includes('password') || query.toLowerCase().includes('credit card')) {
      warnings.push('Query may contain sensitive information');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      suggestions: warnings.length > 0 ? [
        'Consider using standard ticker symbols (e.g., AAPL, MSFT, BTC-USD)',
        'For multiple symbols, separate with commas',
      ] : undefined,
    };
  }

  private extractSymbols(query: string): string[] {
    console.log('🔍 [StockOracle] Extracting symbols from query:', query);
    
    // First, try to extract exact symbols using regex patterns
    const exactSymbols = this.extractExactSymbols(query);
    if (exactSymbols.length > 0) {
      console.log('✅ [StockOracle] Found exact symbols:', exactSymbols);
      return exactSymbols;
    }

    // If no exact symbols found, use intelligent mapping
    const mappedSymbols = this.mapNaturalLanguageToSymbols(query);
    if (mappedSymbols.length > 0) {
      console.log('✅ [StockOracle] Mapped natural language to symbols:', mappedSymbols);
      return mappedSymbols;
    }

    console.log('❌ [StockOracle] No symbols found in query');
    return [];
  }

  private extractExactSymbols(query: string): string[] {
    // Common patterns for stock symbols
    const patterns = [
      /\b[A-Z]{2,5}\b/g, // Basic ticker symbols (2-5 uppercase letters) - exclude single letters
      /\b[A-Z]{1,5}-USD\b/g, // Crypto pairs
      /\b[A-Z]{1,5}-[A-Z]{3}\b/g, // Forex pairs
      /\^[A-Z]{1,5}\b/g, // Indices
    ];

    const symbols = new Set<string>();
    
    for (const pattern of patterns) {
      const matches = query.match(pattern);
      if (matches) {
        matches.forEach(match => symbols.add(match.toUpperCase()));
      }
    }

    // Filter out common words that might be mistaken for symbols
    const commonWords = new Set(['THE', 'AND', 'OR', 'FOR', 'WITH', 'FROM', 'THIS', 'THAT', 'WHAT', 'WHEN', 'WHERE', 'WHY', 'HOW', 'I', 'A', 'AN']);
    const filteredSymbols = Array.from(symbols).filter(symbol => !commonWords.has(symbol));

    return filteredSymbols;
  }

  private mapNaturalLanguageToSymbols(query: string): string[] {
    const lowerQuery = query.toLowerCase();
    const symbols: string[] = [];

    // Comprehensive mapping of common financial terms to Yahoo Finance symbols
    const symbolMappings: Record<string, string[]> = {
      // Major Indices
      's&p 500': ['^GSPC'],
      'sp500': ['^GSPC'],
      'snp500': ['^GSPC'],
      's&p500': ['^GSPC'],
      'sp 500': ['^GSPC'],
      'standard & poor': ['^GSPC'],
      'dow jones': ['^DJI'],
      'dow': ['^DJI'],
      'nasdaq': ['^IXIC'],
      'nasdaq composite': ['^IXIC'],
      'russell 2000': ['^RUT'],
      'russell': ['^RUT'],
      
      // Major Cryptocurrencies - with typo tolerance
      'bitcoin': ['BTC-USD'],
      'bitcin': ['BTC-USD'], // Handle typo
      'btc': ['BTC-USD'],
      'ethereum': ['ETH-USD'],
      'eth': ['ETH-USD'],
      'cardano': ['ADA-USD'],
      'ada': ['ADA-USD'],
      'solana': ['SOL-USD'],
      'sol': ['SOL-USD'],
      'polkadot': ['DOT-USD'],
      'dot': ['DOT-USD'],
      'chainlink': ['LINK-USD'],
      'link': ['LINK-USD'],
      'litecoin': ['LTC-USD'],
      'ltc': ['LTC-USD'],
      'ripple': ['XRP-USD'],
      'xrp': ['XRP-USD'],
      'binance coin': ['BNB-USD'],
      'bnb': ['BNB-USD'],
      
      // Major Tech Stocks
      'apple': ['AAPL'],
      'microsoft': ['MSFT'],
      'google': ['GOOGL'],
      'alphabet': ['GOOGL'],
      'amazon': ['AMZN'],
      'tesla': ['TSLA'],
      'meta': ['META'],
      'facebook': ['META'],
      'netflix': ['NFLX'],
      'nvidia': ['NVDA'],
      'amd': ['AMD'],
      'intel': ['INTC'],
      'oracle': ['ORCL'],
      'salesforce': ['CRM'],
      'adobe': ['ADBE'],
      
      // Major Financial Stocks
      'jpmorgan': ['JPM'],
      'jp morgan': ['JPM'],
      'bank of america': ['BAC'],
      'wells fargo': ['WFC'],
      'goldman sachs': ['GS'],
      'morgan stanley': ['MS'],
      'citigroup': ['C'],
      'american express': ['AXP'],
      
      // Major Consumer Stocks
      'coca cola': ['KO'],
      'coca-cola': ['KO'],
      'pepsi': ['PEP'],
      'mcdonalds': ['MCD'],
      'starbucks': ['SBUX'],
      'walmart': ['WMT'],
      'target': ['TGT'],
      'home depot': ['HD'],
      'lowes': ['LOW'],
      'disney': ['DIS'],
      'nike': ['NKE'],
      
      // Major Energy Stocks
      'exxon': ['XOM'],
      'exxon mobil': ['XOM'],
      'chevron': ['CVX'],
      'conocophillips': ['COP'],
      'schlumberger': ['SLB'],
      
      // Major Healthcare Stocks
      'johnson & johnson': ['JNJ'],
      'pfizer': ['PFE'],
      'moderna': ['MRNA'],
      'biontech': ['BNTX'],
      'unitedhealth': ['UNH'],
      'anthem': ['ANTM'],
      
      // ETFs
      'spy': ['SPY'],
      'qqq': ['QQQ'],
      'voo': ['VOO'],
      'vti': ['VTI'],
      'vt': ['VT'],
      'bnd': ['BND'],
      'tlt': ['TLT'],
      'gld': ['GLD'],
      'slv': ['SLV'],
      'uso': ['USO'],
      
      // Commodities
      'gold': ['GC=F'],
      'silver': ['SI=F'],
      'oil': ['CL=F'],
      'crude oil': ['CL=F'],
      'natural gas': ['NG=F'],
      'copper': ['HG=F'],
      
      // Currencies
      'euro': ['EURUSD=X'],
      'eur': ['EURUSD=X'],
      'pound': ['GBPUSD=X'],
      'gbp': ['GBPUSD=X'],
      'yen': ['USDJPY=X'],
      'jpy': ['USDJPY=X'],
      'yuan': ['USDCNY=X'],
      'cny': ['USDCNY=X'],
    };

    // Check for exact matches first
    for (const [term, symbolList] of Object.entries(symbolMappings)) {
      if (lowerQuery.includes(term)) {
        symbols.push(...symbolList);
      }
    }

    // Check for partial matches and variations (including typos)
    const partialMatches: Record<string, string[]> = {
      's&p': ['^GSPC'],
      'sp': ['^GSPC'],
      'dow': ['^DJI'],
      'nasdaq': ['^IXIC'],
      'russell': ['^RUT'],
      'bitcoin': ['BTC-USD'],
      'bitcin': ['BTC-USD'], // Handle typo
      'btc': ['BTC-USD'],
      'ethereum': ['ETH-USD'],
      'eth': ['ETH-USD'],
      'apple': ['AAPL'],
      'microsoft': ['MSFT'],
      'google': ['GOOGL'],
      'amazon': ['AMZN'],
      'tesla': ['TSLA'],
      'meta': ['META'],
      'facebook': ['META'],
      'netflix': ['NFLX'],
      'nvidia': ['NVDA'],
      'amd': ['AMD'],
      'intel': ['INTC'],
      'jpmorgan': ['JPM'],
      'jp': ['JPM'],
      'bank': ['BAC', 'JPM', 'WFC'],
      'coca': ['KO'],
      'pepsi': ['PEP'],
      'mcdonalds': ['MCD'],
      'walmart': ['WMT'],
      'disney': ['DIS'],
      'nike': ['NKE'],
      'exxon': ['XOM'],
      'chevron': ['CVX'],
      'johnson': ['JNJ'],
      'pfizer': ['PFE'],
      'moderna': ['MRNA'],
      'spy': ['SPY'],
      'qqq': ['QQQ'],
      'voo': ['VOO'],
      'gold': ['GC=F'],
      'silver': ['SI=F'],
      'oil': ['CL=F'],
      'euro': ['EURUSD=X'],
      'pound': ['GBPUSD=X'],
      'yen': ['USDJPY=X'],
    };

    // Add partial matches if no exact matches found
    if (symbols.length === 0) {
      for (const [term, symbolList] of Object.entries(partialMatches)) {
        if (lowerQuery.includes(term)) {
          symbols.push(...symbolList);
        }
      }
    }

    // Remove duplicates and return
    return Array.from(new Set(symbols));
  }

  private determineModules(query: string, options?: OracleOptions): string[] {
    const modules = ['price']; // Always include price

    // Add modules based on query content
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('earnings') || lowerQuery.includes('eps') || lowerQuery.includes('pe')) {
      modules.push('summaryDetail');
    }
    
    if (lowerQuery.includes('company') || lowerQuery.includes('business') || lowerQuery.includes('sector')) {
      modules.push('assetProfile');
    }
    
    if (lowerQuery.includes('recommendation') || lowerQuery.includes('analyst')) {
      modules.push('recommendationTrend');
    }
    
    if (lowerQuery.includes('financial') || lowerQuery.includes('balance') || lowerQuery.includes('income')) {
      modules.push('financialData');
    }
    
    if (lowerQuery.includes('statistics') || lowerQuery.includes('ratio')) {
      modules.push('defaultKeyStatistics');
    }

    // Add modules based on options
    if (options?.filters?.includeFinancials) {
      modules.push('summaryDetail', 'financialData');
    }
    
    if (options?.filters?.includeAnalystData) {
      modules.push('recommendationTrend');
    }

    return modules as any[];
  }

  private extractSummary(data: any, symbol: string): any {
    const summary: any = {
      symbol,
      name: data.quoteType?.longName || data.assetProfile?.longName || symbol,
      price: data.price?.regularMarketPrice ?? null,
      change: data.price?.regularMarketChange ?? null,
      changePercent: data.price?.regularMarketChangePercent ?? null,
      marketCap: data.summaryDetail?.marketCap ?? null,
      peRatio: data.summaryDetail?.trailingPE ?? null,
      forwardPE: data.summaryDetail?.forwardPE ?? null,
      eps: data.summaryDetail?.trailingEps ?? null,
      forwardEps: data.summaryDetail?.forwardEps ?? null,
      dividendYield: data.summaryDetail?.dividendYield ?? null,
      beta: data.summaryDetail?.beta ?? null,
      volume: data.price?.regularMarketVolume ?? null,
      avgVolume: data.summaryDetail?.averageVolume ?? null,
      dayRange: {
        low: data.price?.regularMarketDayLow ?? null,
        high: data.price?.regularMarketDayHigh ?? null,
      },
      yearRange: {
        low: data.summaryDetail?.fiftyTwoWeekLow ?? null,
        high: data.summaryDetail?.fiftyTwoWeekHigh ?? null,
      },
      companySummary: data.assetProfile?.longBusinessSummary ?? null,
      sector: data.assetProfile?.sector ?? null,
      industry: data.assetProfile?.industry ?? null,
      employees: data.assetProfile?.fullTimeEmployees ?? null,
      website: data.assetProfile?.website ?? null,
      exchange: data.price?.exchangeName ?? null,
      currency: data.price?.currency ?? null,
      lastUpdated: new Date().toISOString(),
    };

    // Add analyst recommendations if available
    if (data.recommendationTrend?.trend) {
      summary.analystRecommendations = data.recommendationTrend.trend;
    }

    // Add key statistics if available
    if (data.defaultKeyStatistics) {
      summary.keyStats = {
        bookValue: data.defaultKeyStatistics.bookValue,
        priceToBook: data.defaultKeyStatistics.priceToBook,
        enterpriseValue: data.defaultKeyStatistics.enterpriseValue,
        profitMargins: data.defaultKeyStatistics.profitMargins,
        operatingMargins: data.defaultKeyStatistics.operatingMargins,
        returnOnAssets: data.defaultKeyStatistics.returnOnAssets,
        returnOnEquity: data.defaultKeyStatistics.returnOnEquity,
        revenueGrowth: data.defaultKeyStatistics.revenueGrowth,
        earningsGrowth: data.defaultKeyStatistics.earningsGrowth,
        debtToEquity: data.defaultKeyStatistics.debtToEquity,
        beta: data.defaultKeyStatistics.beta,
      };
    }

    return summary;
  }

  private estimateTokens(query: string): number {
    // Rough estimation: 1 token ≈ 4 characters
    return Math.ceil(query.length / 4);
  }

  private extractTimeRange(query: string): string | null {
    const lowerQuery = query.toLowerCase();
    
    // Time range patterns
    const timePatterns = [
      { pattern: /last (\d+) (day|days)/, range: (num: number) => `${num}d` },
      { pattern: /last (\d+) (week|weeks)/, range: (num: number) => `${num * 7}d` },
      { pattern: /last (\d+) (month|months)/, range: (num: number) => `${num * 30}d` },
      { pattern: /last (\d+) (year|years)/, range: (num: number) => `${num * 365}d` },
      { pattern: /(\d+) (day|days) ago/, range: (num: number) => `${num}d` },
      { pattern: /(\d+) (week|weeks) ago/, range: (num: number) => `${num * 7}d` },
      { pattern: /(\d+) (month|months) ago/, range: (num: number) => `${num * 30}d` },
      { pattern: /(\d+) (year|years) ago/, range: (num: number) => `${num * 365}d` },
      { pattern: /past (\d+) (day|days)/, range: (num: number) => `${num}d` },
      { pattern: /past (\d+) (week|weeks)/, range: (num: number) => `${num * 7}d` },
      { pattern: /past (\d+) (month|months)/, range: (num: number) => `${num * 30}d` },
      { pattern: /past (\d+) (year|years)/, range: (num: number) => `${num * 365}d` },
      { pattern: /(\d+)(d|w|m|y)/, range: (num: number, unit: string) => {
        const multipliers = { d: 1, w: 7, m: 30, y: 365 };
        return `${num * multipliers[unit as keyof typeof multipliers]}d`;
      }},
    ];

    // Check for specific time periods without numbers first
    if (lowerQuery.includes('last week') || lowerQuery.includes('past week')) {
      return '7d';
    }
    if (lowerQuery.includes('last month') || lowerQuery.includes('past month')) {
      return '30d';
    }
    if (lowerQuery.includes('last year') || lowerQuery.includes('past year')) {
      return '365d';
    }
    if (lowerQuery.includes('last day') || lowerQuery.includes('past day')) {
      return '1d';
    }

    for (const { pattern, range } of timePatterns) {
      const match = lowerQuery.match(pattern);
      if (match) {
        const num = parseInt(match[1]);
        if (match[3]) {
          // For patterns like "last 6 months"
          return `${num * 30}d`;
        } else if (match[2]) {
          // For patterns like "6d", "6w", etc.
          const unit = match[2];
          if (unit === 'd') return `${num}d`;
          if (unit === 'w') return `${num * 7}d`;
          if (unit === 'm') return `${num * 30}d`;
          if (unit === 'y') return `${num * 365}d`;
          return `${num}d`;
        }
      }
    }

    // Check for specific time periods
    if (lowerQuery.includes('6 months') || lowerQuery.includes('six months')) {
      return '180d';
    }
    if (lowerQuery.includes('1 year') || lowerQuery.includes('one year')) {
      return '365d';
    }
    if (lowerQuery.includes('3 months') || lowerQuery.includes('three months')) {
      return '90d';
    }
    if (lowerQuery.includes('1 month') || lowerQuery.includes('one month')) {
      return '30d';
    }

    return null;
  }

  private async fetchHistoricalData(symbol: string, timeRange: string): Promise<any> {
    try {
      console.log(`📈 [StockOracle] Fetching historical data for ${symbol} with range: ${timeRange}`);
      
      // Parse the time range to get start date
      const days = parseInt(timeRange.replace('d', ''));
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
      // End date is today
      const endDate = new Date();
      
      console.log(`📅 [StockOracle] Date range: ${startDate.toISOString()} to ${endDate.toISOString()}`);
      console.log(`📅 [StockOracle] Days to fetch: ${days}`);

      // Fetch historical data using yahoo-finance2
      const historicalData = await (yahooFinance as any).historical(symbol, {
        period1: startDate.toISOString().split('T')[0],
        period2: endDate.toISOString().split('T')[0],
        interval: this.determineInterval(days), // Auto-determine interval based on time range
      });

      console.log(`📊 [StockOracle] Raw historical data received:`, {
        symbol,
        dataPoints: historicalData.length,
        firstRecord: historicalData[0] ? {
          date: historicalData[0].date,
          close: historicalData[0].close,
          volume: historicalData[0].volume
        } : null,
        lastRecord: historicalData[historicalData.length - 1] ? {
          date: historicalData[historicalData.length - 1].date,
          close: historicalData[historicalData.length - 1].close,
          volume: historicalData[historicalData.length - 1].volume
        } : null,
        sampleData: historicalData.slice(0, 3).map((item: any) => ({
          date: item.date,
          close: item.close,
          volume: item.volume
        }))
      });

      // Validate the data
      if (!Array.isArray(historicalData) || historicalData.length === 0) {
        throw new Error(`No historical data received for ${symbol}`);
      }

      // Check for reasonable price ranges
      const prices = historicalData.map(item => item.close).filter(price => price !== null && price > 0);
      if (prices.length === 0) {
        throw new Error(`No valid prices found in historical data for ${symbol}`);
      }

      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      console.log(`💰 [StockOracle] Price range for ${symbol}: $${minPrice} - $${maxPrice}`);

      // Process and format the historical data
      const processedData = {
        symbol,
        timeRange,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        dataPoints: historicalData.length,
        prices: historicalData.map((item: any) => ({
          date: item.date.toISOString(),
          open: item.open,
          high: item.high,
          low: item.low,
          close: item.close,
          volume: item.volume,
          adjClose: item.adjClose,
        })),
        summary: this.calculateHistoricalSummary(historicalData),
      };

      console.log(`✅ [StockOracle] Successfully processed ${historicalData.length} data points for ${symbol}`);
      console.log(`📈 [StockOracle] Summary for ${symbol}:`, processedData.summary);
      
      return processedData;

    } catch (error: any) {
      console.error(`❌ [StockOracle] Error fetching historical data for ${symbol}:`, error.message);
      console.error(`❌ [StockOracle] Full error:`, error);
      return {
        error: error.message || 'Failed to fetch historical data',
        symbol,
        timeRange,
      };
    }
  }

  private determineInterval(days: number): string {
    // Determine the appropriate interval based on the time range
    if (days <= 7) return '1d'; // Daily for 1 week or less
    if (days <= 60) return '1d'; // Daily for 2 months or less
    if (days <= 365) return '1wk'; // Weekly for 1 year or less
    return '1mo'; // Monthly for longer periods
  }

  private calculateHistoricalSummary(historicalData: any[]): any {
    if (historicalData.length === 0) {
      return null;
    }

    const prices = historicalData.map((item: any) => item.close).filter((price: number) => price !== null);
    const volumes = historicalData.map((item: any) => item.volume).filter((volume: number) => volume !== null);

    if (prices.length === 0) {
      return null;
    }

    const firstPrice = prices[0];
    const lastPrice = prices[prices.length - 1];
    const priceChange = lastPrice - firstPrice;
    const priceChangePercent = ((priceChange / firstPrice) * 100);

    const highPrice = Math.max(...prices);
    const lowPrice = Math.min(...prices);
    const avgVolume = volumes.length > 0 ? volumes.reduce((a: number, b: number) => a + b, 0) / volumes.length : 0;

    return {
      startPrice: firstPrice,
      endPrice: lastPrice,
      priceChange,
      priceChangePercent,
      highPrice,
      lowPrice,
      avgVolume,
      volatility: this.calculateVolatility(prices),
      totalReturn: priceChangePercent,
    };
  }

  private calculateVolatility(prices: number[]): number {
    if (prices.length < 2) return 0;

    // Calculate daily returns
    const returns = [];
    for (let i = 1; i < prices.length; i++) {
      const dailyReturn = (prices[i] - prices[i - 1]) / prices[i - 1];
      returns.push(dailyReturn);
    }

    // Calculate standard deviation of returns (volatility)
    const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
    const squaredDiffs = returns.map(r => Math.pow(r - mean, 2));
    const variance = squaredDiffs.reduce((a, b) => a + b, 0) / returns.length;
    const volatility = Math.sqrt(variance);

    // Annualize volatility (assuming daily data)
    return volatility * Math.sqrt(252) * 100; // Convert to percentage
  }
}

// Export singleton instance
export const stockOracle = new StockOracle(); 