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

// Neutral query analysis - no hardcoded assumptions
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
  
  // Neutral intent detection - no hardcoded assumptions
  let intent = 'information_retrieval';
  
  // Neutral domain - no hardcoded domain detection
  let domain = 'general';
  let requiresRealTimeData = false;
  
  // Determine complexity
  let complexity: 'simple' | 'moderate' | 'complex' = 'simple';
  const wordCount = query.split(/\s+/).length;
  if (wordCount > 20) complexity = 'complex';
  else if (wordCount > 10) complexity = 'moderate';
  
  // Neutral entity extraction - no hardcoded assumptions
  const entities: string[] = [];
  
  // Neutral information types - no hardcoded assumptions
  const informationTypes: string[] = [];
  
  // Neutral confidence - no hardcoded scoring
  let confidence = 0.5;
  
  // No hardcoded oracle suggestions - let users choose
  const suggestedOracles: string[] = [];
  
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

// ✅ USER-CONTROLLED ORACLE SELECTION: Basic selection for functionality
export function selectOptimalOracles(
  queryAnalysis: ReturnType<typeof analyzeQuery>,
  availableOracles: string[]
): string[] {
  const selectedOracles: string[] = [];
  
  // We need to pass the original query to this function, not just the analysis
  // For now, let's return empty array and let the main function handle detection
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
  priority: 'knowledge-base-first' | 'oracles-required' | 'oracles-recommended' | 'oracles-fallback';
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
  
  // ✅ USER-CONTROLLED ORACLE DETECTION: Basic detection for functionality
  let shouldUseOracles = false;
  let reason = 'User-controlled oracle selection';
  let priority: 'knowledge-base-first' | 'oracles-required' | 'oracles-recommended' | 'oracles-fallback' = 'knowledge-base-first';
  
  // Basic keyword detection for weather queries (user-friendly)
  const lowerQuery = query.toLowerCase();
  const weatherKeywords = ['weather', 'forecast', 'temperature', 'climate', 'sunny', 'rainy', 'cloudy', 'hot', 'cold'];
  const hasWeatherKeywords = weatherKeywords.some(keyword => lowerQuery.includes(keyword));
  
  if (hasWeatherKeywords && availableOracles.includes('weather-oracle')) {
    shouldUseOracles = true;
    priority = 'oracles-required';
    reason = 'Weather-related query detected - weather oracle recommended';
  }
  
  // Basic keyword detection for web search (user-friendly)
  const webKeywords = ['latest', 'recent', 'news', 'current', 'today', 'yesterday', 'update'];
  const hasWebKeywords = webKeywords.some(keyword => lowerQuery.includes(keyword));
  
  if (hasWebKeywords && availableOracles.includes('web-oracle')) {
    shouldUseOracles = true;
    priority = 'oracles-recommended';
    reason = 'Current events query detected - web search recommended';
  }
  
  // Select optimal oracles based on basic detection
  let selectedOracles: string[] = [];
  
  // If we detected weather keywords, add weather oracle
  if (hasWeatherKeywords && availableOracles.includes('weather-oracle')) {
    selectedOracles.push('weather-oracle');
  }
  
  // If we detected web keywords, add web oracle
  if (hasWebKeywords && availableOracles.includes('web-oracle')) {
    selectedOracles.push('web-oracle');
  }
  
  console.log(`🎯 Oracle selection result:`, {
    shouldUseOracles,
    priority,
    reason,
    selectedOracles,
    availableOracles,
    weatherKeywordsDetected: hasWeatherKeywords,
    webKeywordsDetected: hasWebKeywords
  });
  
  return {
    selectedOracles,
    analysis,
    shouldUseOracles,
    priority,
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