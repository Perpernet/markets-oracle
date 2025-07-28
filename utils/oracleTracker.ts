import axios from 'axios';

class OracleTracker {
  static async trackUsage(
    oracleId: string, 
    operation: string, 
    metadata: Record<string, any> = {}
  ) {
    try {
      // Log oracle usage to your backend
      await axios.post('/api/oracles/track', {
        oracleId,
        operation,
        timestamp: new Date().toISOString(),
        metadata
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Failed to track oracle usage:', errorMessage);
    }
  }
  
  static async estimateCost(oracleId: string, tokensUsed: number) {
    // Price estimation logic with index signature for future oracle expansion
    const oraclePricing: { [key: string]: number } = {
      "brave-search": 0.0002,         // Primary oracle - Brave Search
      "web-search": 0.00025,          // Future: Generic web search
      "code-interpreter": 0.0,        // Future: Code execution
      "weather": 0.0001,              // Future: Weather data
      "stock-data": 0.0004,           // Future: Financial data
      "database": 0.0003,             // Future: Database queries
      "api-calls": 0.0001             // Future: General API calls
    };
    
    return (oraclePricing[oracleId] || 0) + (tokensUsed * 0.000002);
  }

  static async getUsageStats(oracleId: string): Promise<any> {
    try {
      const response = await axios.get(`/api/oracles/stats/${oracleId}`);
      return response.data;
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Failed to get oracle stats:', errorMessage);
      return null;
    }
  }
}

// Utility: Resolve entity names to tickers using Yahoo symbol search API
export async function resolveTickersFromEntities(entities: string[]): Promise<{entity: string, ticker: string | null, name: string | null}[]> {
  const results: {entity: string, ticker: string | null, name: string | null}[] = [];
  for (const entity of entities) {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_URL || ''}/api/yahoo-search?q=${encodeURIComponent(entity)}`
      );
      const data = await res.json();
      if (data && data.quotes && data.quotes.length > 0) {
        // Pick the top result
        results.push({
          entity,
          ticker: data.quotes[0].symbol,
          name: data.quotes[0].shortname || data.quotes[0].longname || null
        });
      } else {
        results.push({ entity, ticker: null, name: null });
      }
    } catch (e) {
      results.push({ entity, ticker: null, name: null });
    }
  }
  return results;
}

export default OracleTracker; 