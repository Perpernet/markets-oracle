import oracleRegistry from '../OracleRegistry';
import { webOracle } from './webOracle';
import { stockOracle } from './stockOracle';
import { weatherOracle } from './weatherOracle';

// ===== ORACLE REGISTRATION =====

// Register all oracles with the registry
export function initializeOracles(): void {
  console.log('🔧 Initializing Oracle Registry...');
  
  try {
    // Register Web Oracle
    oracleRegistry.register(webOracle);
    console.log('✅ Web Oracle registered successfully');
    
    // Register Stock Oracle
    oracleRegistry.register(stockOracle);
    console.log('✅ Stock Oracle registered successfully');
    
    // Register Weather Oracle
    oracleRegistry.register(weatherOracle);
    console.log('✅ Weather Oracle registered successfully');
    
    // Removed getStats() and related logging to match playground and prevent failures
    
    console.log('🎉 Oracle Registry initialization complete!');
    
  } catch (error) {
    console.error('❌ Error initializing Oracle Registry:', error);
    throw error;
  }
}

// Export individual oracles for direct access
export { webOracle, stockOracle, weatherOracle };

// Export registry for external use
export { oracleRegistry };

// Export types for external use
export type {
  OracleInterface,
  OracleResult,
  OracleOptions,
  ValidationResult,
  OracleCategory,
  OracleCapabilities,
  OraclePricing,
} from '../OracleRegistry';

// ===== UTILITY FUNCTIONS =====

// Get oracle by ID
export function getOracle(oracleId: string) {
  return oracleRegistry.get(oracleId);
}

// Get all oracles
export function getAllOracles() {
  return oracleRegistry.getAll();
}

// Get oracles by category
export function getOraclesByCategory(category: string) {
  return oracleRegistry.getByCategory(category as any);
}

// Execute oracle
export async function executeOracle(oracleId: string, query: string, options?: any) {
  return oracleRegistry.execute(oracleId, query, options);
}

// Get registry statistics
export function getRegistryStats() {
  return oracleRegistry.getStats();
}

// ===== ORACLE CAPABILITIES MAP =====

export const ORACLE_CAPABILITIES = {
  'web-oracle': {
    name: 'Web Search Oracle',
    description: 'Real-time web search using Brave Search API',
    domains: ['general', 'news', 'research', 'business', 'technology', 'health', 'education'],
    dataTypes: ['web_pages', 'news', 'images', 'videos'],
    reliability: 'high',
  },
  'stock-oracle': {
    name: 'Stock Data Oracle',
    description: 'Real-time financial data from Yahoo Finance',
    domains: ['finance', 'investment', 'trading', 'economics', 'cryptocurrency'],
    dataTypes: ['stock_prices', 'market_data', 'financial_statements', 'crypto_prices', 'indices'],
    reliability: 'high',
  },
  'weather-oracle': {
    name: 'Weather Data Oracle',
    description: 'Real-time weather data and forecasts',
    domains: ['weather', 'climate', 'travel', 'agriculture', 'outdoor_activities'],
    dataTypes: ['current_weather', 'forecast', 'astronomy', 'air_quality', 'alerts'],
    reliability: 'high',
  },
};

// ===== ORACLE PRICING MAP =====

export const ORACLE_PRICING = {
  'web-oracle': {
    costPerRequest: 0.003,
    currency: 'USD',
    tier: 'basic',
  },
  'stock-oracle': {
    costPerRequest: 0.003,
    currency: 'USD',
    tier: 'basic',
  },
  'weather-oracle': {
    costPerRequest: 0.005,
    currency: 'USD',
    tier: 'basic',
  },
};

// ===== ORACLE SELECTION UTILITIES =====

// Enhanced query analysis for automatic oracle selection
export function analyzeQuery(query: string): {
  intent: string;
  domain: string;
  complexity: 'simple' | 'moderate' | 'complex';
  entities: string[];
  informationTypes: string[];
  confidence: number;
  requiresRealTimeData: boolean;
  suggestedOracles: string[];
} {
  const lowerQuery = query.toLowerCase();
  
  // Determine intent
  let intent = 'information_retrieval';
  if (lowerQuery.includes('compare') || lowerQuery.includes('vs') || lowerQuery.includes('versus')) intent = 'comparison';
  if (lowerQuery.includes('analyze') || lowerQuery.includes('analysis') || lowerQuery.includes('trend')) intent = 'analysis';
  if (lowerQuery.includes('predict') || lowerQuery.includes('forecast') || lowerQuery.includes('outlook')) intent = 'prediction';
  if (lowerQuery.includes('current') || lowerQuery.includes('latest') || lowerQuery.includes('now')) intent = 'real_time';
  
  // Enhanced domain detection
  let domain = 'general';
  let requiresRealTimeData = false;
  
  // Finance domain detection
  if (lowerQuery.includes('stock') || lowerQuery.includes('price') || lowerQuery.includes('market') || 
      lowerQuery.includes('crypto') || lowerQuery.includes('bitcoin') || lowerQuery.includes('trading') ||
      lowerQuery.includes('earnings') || lowerQuery.includes('revenue') || lowerQuery.includes('profit') ||
      lowerQuery.includes('dividend') || lowerQuery.includes('pe ratio') || lowerQuery.includes('market cap')) {
    domain = 'finance';
    requiresRealTimeData = true;
  }
  
  // Weather domain detection (Universal)
  if (lowerQuery.includes('weather') || lowerQuery.includes('temperature') || 
      lowerQuery.includes('forecast') || lowerQuery.includes('climate') || lowerQuery.includes('humidity') ||
      lowerQuery.includes('rain') || lowerQuery.includes('snow') || lowerQuery.includes('wind') ||
      lowerQuery.includes('sunny') || lowerQuery.includes('cloudy') || lowerQuery.includes('storm') ||
      lowerQuery.includes('precipitation') || lowerQuery.includes('atmospheric') || lowerQuery.includes('meteorological')) {
    domain = 'weather';
    requiresRealTimeData = true;
  }
  
  // Tourism/Travel domain detection
  if (lowerQuery.includes('hiking') || lowerQuery.includes('trail') || lowerQuery.includes('map') || 
      lowerQuery.includes('tourism') || lowerQuery.includes('travel') || lowerQuery.includes('visit') ||
      lowerQuery.includes('tourist') || lowerQuery.includes('destination') || lowerQuery.includes('attraction') ||
      lowerQuery.includes('vacation') || lowerQuery.includes('trip') || lowerQuery.includes('adventure') ||
      lowerQuery.includes('outdoor') || lowerQuery.includes('nature') || lowerQuery.includes('park') ||
      lowerQuery.includes('beach') || lowerQuery.includes('mountain') || lowerQuery.includes('camping')) {
    domain = 'tourism';
    requiresRealTimeData = true;
  }
  
  // News/current events domain detection
  if (lowerQuery.includes('news') || lowerQuery.includes('latest') || 
      lowerQuery.includes('recent') || lowerQuery.includes('current') || lowerQuery.includes('breaking') ||
      lowerQuery.includes('today') || lowerQuery.includes('this week') || lowerQuery.includes('update')) {
    domain = 'news';
    requiresRealTimeData = true;
  }
  
  // Technology domain detection
  if (lowerQuery.includes('tech') || lowerQuery.includes('technology') || lowerQuery.includes('ai') ||
      lowerQuery.includes('artificial intelligence') || lowerQuery.includes('machine learning') ||
      lowerQuery.includes('software') || lowerQuery.includes('app') || lowerQuery.includes('startup')) {
    domain = 'technology';
    requiresRealTimeData = true;
  }
  
  // Determine complexity
  let complexity: 'simple' | 'moderate' | 'complex' = 'simple';
  const wordCount = query.split(/\s+/).length;
  if (wordCount > 20) complexity = 'complex';
  else if (wordCount > 10) complexity = 'moderate';
  
  // Enhanced entity extraction
  const entities: string[] = [];
  
  // Stock symbols (1-5 uppercase letters)
  const stockSymbols = query.match(/\b[A-Z]{1,5}\b/g) || [];
  
  // Company names (capitalized words)
  const companyNames = query.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*/g) || [];
  
  // Location names (capitalized words that might be cities/countries)
  const locationKeywords = ['in', 'at', 'for', 'to', 'from', 'near', 'around'];
  const locationMatches = query.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*/g) || [];
  const locations = locationMatches.filter(loc => 
    locationKeywords.some(keyword => 
      query.toLowerCase().includes(`${keyword} ${loc.toLowerCase()}`)
    )
  );
  
  // Crypto symbols
  const cryptoSymbols = query.match(/\b(BTC|ETH|USDT|BNB|ADA|DOT|LINK|LTC|BCH|XRP)\b/gi) || [];
  
  entities.push(...stockSymbols, ...companyNames, ...locations, ...cryptoSymbols);
  
  // Determine information types
  const informationTypes: string[] = [];
  if (lowerQuery.includes('current') || lowerQuery.includes('now') || lowerQuery.includes('live')) informationTypes.push('real-time');
  if (lowerQuery.includes('historical') || lowerQuery.includes('past') || lowerQuery.includes('last year')) informationTypes.push('historical');
  if (lowerQuery.includes('compare') || lowerQuery.includes('vs') || lowerQuery.includes('versus')) informationTypes.push('comparative');
  if (lowerQuery.includes('trend') || lowerQuery.includes('pattern') || lowerQuery.includes('movement')) informationTypes.push('trend');
  
  // Calculate confidence
  let confidence = 0.5;
  if (domain !== 'general') confidence += 0.2;
  if (entities.length > 0) confidence += 0.2;
  if (intent !== 'information_retrieval') confidence += 0.1;
  if (requiresRealTimeData) confidence += 0.1;
  
  // Suggest oracles based on analysis
  const suggestedOracles: string[] = [];
  
  if (domain === 'finance' || stockSymbols.length > 0 || cryptoSymbols.length > 0) {
    suggestedOracles.push('stock-oracle');
  }
  
  if (domain === 'weather' || lowerQuery.includes('weather') || lowerQuery.includes('temperature')) {
    suggestedOracles.push('weather-oracle');
  }
  
  // Always suggest web oracle for additional context unless it's a very specific financial query
  if (domain !== 'finance' || stockSymbols.length === 0) {
    suggestedOracles.push('web-oracle');
  }
  
  return {
    intent,
    domain,
    complexity,
    entities,
    informationTypes,
    confidence: Math.min(confidence, 1.0),
    requiresRealTimeData,
    suggestedOracles,
  };
}

// Enhanced oracle selection based on query analysis
export function selectOptimalOracles(
  queryAnalysis: ReturnType<typeof analyzeQuery>,
  availableOracles: string[]
): string[] {
  const selectedOracles: string[] = [];
  
  // Use suggested oracles from analysis if available
  if (queryAnalysis.suggestedOracles && queryAnalysis.suggestedOracles.length > 0) {
    for (const suggestedOracle of queryAnalysis.suggestedOracles) {
      if (availableOracles.includes(suggestedOracle) && !selectedOracles.includes(suggestedOracle)) {
        selectedOracles.push(suggestedOracle);
      }
    }
  }
  
  // Domain-based selection as fallback
  if (selectedOracles.length === 0) {
    if (queryAnalysis.domain === 'finance') {
      if (availableOracles.includes('stock-oracle')) {
        selectedOracles.push('stock-oracle');
      }
    } else if (queryAnalysis.domain === 'weather') {
      if (availableOracles.includes('weather-oracle')) {
        selectedOracles.push('weather-oracle');
      }
    }
  }
  
  // Always include web oracle for additional context (unless already selected)
  if (availableOracles.includes('web-oracle') && !selectedOracles.includes('web-oracle')) {
    // Only add web oracle if query requires real-time data or has high confidence
    if (queryAnalysis.requiresRealTimeData || queryAnalysis.confidence > 0.6) {
      selectedOracles.push('web-oracle');
    }
  }
  
  // If no specific oracle selected and confidence is low, default to web oracle
  if (selectedOracles.length === 0 && availableOracles.includes('web-oracle')) {
    selectedOracles.push('web-oracle');
  }
  
  return selectedOracles;
}

// ===== AUTOMATIC ORACLE DETECTION =====

// Main function for automatic oracle detection and selection
export function detectAndSelectOracles(
  query: string,
  availableOracles: string[] = ['web-oracle', 'stock-oracle', 'weather-oracle'],
  autoEnable: boolean = true
): {
  selectedOracles: string[];
  analysis: ReturnType<typeof analyzeQuery>;
  shouldUseOracles: boolean;
  reason: string;
} {
  console.log(`🔍 Analyzing query for automatic oracle selection: "${query}"`);
  
  // Analyze the query
  const analysis = analyzeQuery(query);
  console.log(`📊 Query analysis:`, {
    domain: analysis.domain,
    intent: analysis.intent,
    confidence: analysis.confidence,
    requiresRealTimeData: analysis.requiresRealTimeData,
    suggestedOracles: analysis.suggestedOracles
  });
  
  // Determine if we should use oracles
  let shouldUseOracles = false;
  let reason = '';
  
  if (analysis.requiresRealTimeData) {
    shouldUseOracles = true;
    reason = `Query requires real-time data (${analysis.domain} domain)`;
  } else if (analysis.confidence > 0.7) {
    shouldUseOracles = true;
    reason = `High confidence query analysis (${analysis.confidence.toFixed(2)})`;
  } else if (analysis.entities.length > 0) {
    shouldUseOracles = true;
    reason = `Query contains specific entities: ${analysis.entities.join(', ')}`;
  } else if (analysis.domain !== 'general') {
    shouldUseOracles = true;
    reason = `Domain-specific query (${analysis.domain})`;
  }
  
  // Select optimal oracles
  const selectedOracles = shouldUseOracles && autoEnable 
    ? selectOptimalOracles(analysis, availableOracles)
    : [];
  
  console.log(`🎯 Oracle selection result:`, {
    shouldUseOracles,
    reason,
    selectedOracles,
    availableOracles
  });
  
  return {
    selectedOracles,
    analysis,
    shouldUseOracles,
    reason
  };
}

// ===== DEFAULT EXPORT =====

export default {
  initializeOracles,
  getOracle,
  getAllOracles,
  getOraclesByCategory,
  executeOracle,
  getRegistryStats,
  analyzeQuery,
  selectOptimalOracles,
  detectAndSelectOracles,
  ORACLE_CAPABILITIES,
  ORACLE_PRICING,
}; 