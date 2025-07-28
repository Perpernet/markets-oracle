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

// Analyze query and suggest appropriate oracles
export function analyzeQuery(query: string): {
  intent: string;
  domain: string;
  complexity: 'simple' | 'moderate' | 'complex';
  entities: string[];
  informationTypes: string[];
  confidence: number;
} {
  const lowerQuery = query.toLowerCase();
  
  // Determine intent
  let intent = 'information_retrieval';
  if (lowerQuery.includes('compare') || lowerQuery.includes('vs')) intent = 'comparison';
  if (lowerQuery.includes('analyze') || lowerQuery.includes('analysis')) intent = 'analysis';
  if (lowerQuery.includes('predict') || lowerQuery.includes('forecast')) intent = 'prediction';
  
  // Determine domain
  let domain = 'general';
  if (lowerQuery.includes('stock') || lowerQuery.includes('price') || lowerQuery.includes('market') || 
      lowerQuery.includes('crypto') || lowerQuery.includes('bitcoin') || lowerQuery.includes('trading')) {
    domain = 'finance';
  } else if (lowerQuery.includes('weather') || lowerQuery.includes('temperature') || 
             lowerQuery.includes('forecast') || lowerQuery.includes('climate')) {
    domain = 'weather';
  } else if (lowerQuery.includes('news') || lowerQuery.includes('latest') || 
             lowerQuery.includes('recent') || lowerQuery.includes('current')) {
    domain = 'news';
  }
  
  // Determine complexity
  let complexity: 'simple' | 'moderate' | 'complex' = 'simple';
  const wordCount = query.split(/\s+/).length;
  if (wordCount > 20) complexity = 'complex';
  else if (wordCount > 10) complexity = 'moderate';
  
  // Extract entities
  const entities: string[] = [];
  const stockSymbols = query.match(/\b[A-Z]{1,5}\b/g) || [];
  const locations = query.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*/g) || [];
  entities.push(...stockSymbols, ...locations);
  
  // Determine information types
  const informationTypes: string[] = [];
  if (lowerQuery.includes('current') || lowerQuery.includes('now')) informationTypes.push('real-time');
  if (lowerQuery.includes('historical') || lowerQuery.includes('past')) informationTypes.push('historical');
  if (lowerQuery.includes('compare') || lowerQuery.includes('vs')) informationTypes.push('comparative');
  
  // Calculate confidence
  let confidence = 0.5;
  if (domain !== 'general') confidence += 0.2;
  if (entities.length > 0) confidence += 0.2;
  if (intent !== 'information_retrieval') confidence += 0.1;
  
  return {
    intent,
    domain,
    complexity,
    entities,
    informationTypes,
    confidence: Math.min(confidence, 1.0),
  };
}

// Select optimal oracles based on query analysis
export function selectOptimalOracles(
  queryAnalysis: ReturnType<typeof analyzeQuery>,
  availableOracles: string[]
): string[] {
  const selectedOracles: string[] = [];
  
  // Domain-based selection
  if (queryAnalysis.domain === 'finance') {
    if (availableOracles.includes('stock-oracle')) {
      selectedOracles.push('stock-oracle');
    }
  } else if (queryAnalysis.domain === 'weather') {
    if (availableOracles.includes('weather-oracle')) {
      selectedOracles.push('weather-oracle');
    }
  }
  
  // Always include web oracle for additional context
  if (availableOracles.includes('web-oracle') && !selectedOracles.includes('web-oracle')) {
    selectedOracles.push('web-oracle');
  }
  
  // If no specific oracle selected, default to web oracle
  if (selectedOracles.length === 0 && availableOracles.includes('web-oracle')) {
    selectedOracles.push('web-oracle');
  }
  
  return selectedOracles;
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
  ORACLE_CAPABILITIES,
  ORACLE_PRICING,
}; 