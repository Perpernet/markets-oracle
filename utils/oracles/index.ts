import oracleRegistry from '../OracleRegistry';
import { webOracle } from './webOracle';
import { stockOracle } from './stockOracle';
import { weatherOracle } from './weatherOracle';
import { translateForOracleTriggering } from '../translationService';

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
export async function detectAndSelectOracles(
  query: string,
  availableOracles: string[] = ['web-oracle', 'stock-oracle', 'weather-oracle'],
  autoEnable: boolean = true,
  userWebTriggerKeywords?: string[],
  userWeatherTriggerKeywords?: string[],
  translatedWebKeywords?: any,
  translatedWeatherKeywords?: any,
  detectionConfigs?: {
    web?: { matchType: 'substring' | 'word' | 'regex'; minMatches: number };
    weather?: { matchType: 'substring' | 'word' | 'regex'; minMatches: number };
  },
  restrictedSiteLanguage?: { mode: 'global' | 'auto' | 'explicit'; explicit?: string }
): Promise<{
  selectedOracles: string[];
  analysis: ReturnType<typeof analyzeQuery>;
  shouldUseOracles: boolean;
  priority: 'knowledge-base-first' | 'oracles-required' | 'oracles-recommended' | 'oracles-fallback';
  reason: string;
}> {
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
  
  // ✅ USER-CONTROLLED ORACLE DETECTION: User-defined detection for objectivity
  let shouldUseOracles = false;
  let reason = 'User-controlled oracle selection';
  let priority: 'knowledge-base-first' | 'oracles-required' | 'oracles-recommended' | 'oracles-fallback' = 'knowledge-base-first';
  
  // ✅ USER-CONTROLLED WEATHER DETECTION: User-defined weather trigger keywords
  let hasWeatherKeywords = false;
  let detectedWeatherKeywords: string[] = [];
  let weatherTranslationInfo: any = null;
  
  if (userWeatherTriggerKeywords && userWeatherTriggerKeywords.length > 0) {
    // Translate query to English for universal keyword matching
    const weatherTranslation = await translateForOracleTriggering(query);
    weatherTranslationInfo = {
      originalLanguage: weatherTranslation.detectedLanguage,
      translatedQuery: weatherTranslation.translatedText,
      confidence: weatherTranslation.confidence,
      wasTranslated: !weatherTranslation.isEnglish
    };
    
    // Match against English keywords using translated query
    const weatherTranslatedLowerQuery = weatherTranslation.translatedText.toLowerCase();
    const weatherCfg = detectionConfigs?.weather || { matchType: 'word' as const, minMatches: 1 };
    const testMatch = (text: string, keyword: string): boolean => {
      if (weatherCfg.matchType === 'regex') {
        try { return new RegExp(keyword, 'i').test(text); } catch { return false; }
      }
      if (weatherCfg.matchType === 'word') {
        return new RegExp(`(^\\b|\\s)${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\b|$)`, 'i').test(text);
      }
      return text.includes(keyword.toLowerCase());
    };
    detectedWeatherKeywords = userWeatherTriggerKeywords.filter(keyword => testMatch(weatherTranslatedLowerQuery, keyword.toLowerCase()));
    
    // Also check against translated keywords if available
    if (translatedWeatherKeywords && translatedWeatherKeywords.translations) {
      const queryLanguage = weatherTranslation.detectedLanguage;
      const translatedKeywordsForLanguage = translatedWeatherKeywords.translations[queryLanguage];
      
      if (translatedKeywordsForLanguage && translatedKeywordsForLanguage.keywords) {
        const nativeKeywords = translatedKeywordsForLanguage.keywords;
        const nativeMatches = nativeKeywords.filter(keyword => testMatch(query.toLowerCase(), keyword.toLowerCase()));
        
        if (nativeMatches.length > 0) {
          detectedWeatherKeywords = [...detectedWeatherKeywords, ...nativeMatches];
          console.log(`🌤️ Native language weather keywords matched:`, nativeMatches);
        }
      }
    }
    
    hasWeatherKeywords = detectedWeatherKeywords.length >= (weatherCfg.minMatches || 1);
    
    console.log(`🌤️ Multilingual weather detection:`, {
      originalQuery: query,
      detectedLanguage: weatherTranslation.detectedLanguage,
      translatedQuery: weatherTranslation.translatedText,
      userKeywords: userWeatherTriggerKeywords,
      detectedKeywords: detectedWeatherKeywords,
      confidence: weatherTranslation.confidence
    });
  } else {
    // No user keywords provided - no automatic weather oracle triggering
    console.log(`🌤️ No user-defined weather trigger keywords provided - weather oracle will not be automatically triggered`);
  }
  
  // ✅ UNIVERSAL MULTILINGUAL WEB ORACLE DETECTION: Translation-based approach
  let hasWebKeywords = false;
  let detectedWebKeywords: string[] = [];
  let translationInfo: any = null;
  
  if (userWebTriggerKeywords && userWebTriggerKeywords.length > 0) {
    // Translate query to English for universal keyword matching
    const translation = await translateForOracleTriggering(query);
    translationInfo = {
      originalLanguage: translation.detectedLanguage,
      translatedQuery: translation.translatedText,
      confidence: translation.confidence,
      wasTranslated: !translation.isEnglish
    };
    
    // Match against English keywords using translated query
    const translatedLowerQuery = translation.translatedText.toLowerCase();
    const webCfg = detectionConfigs?.web || { matchType: 'word' as const, minMatches: 1 };
    const testWeb = (text: string, keyword: string): boolean => {
      if (webCfg.matchType === 'regex') {
        try { return new RegExp(keyword, 'i').test(text); } catch { return false; }
      }
      if (webCfg.matchType === 'word') {
        return new RegExp(`(^\\b|\\s)${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\b|$)`, 'i').test(text);
      }
      return text.includes(keyword.toLowerCase());
    };
    detectedWebKeywords = userWebTriggerKeywords.filter(keyword => testWeb(translatedLowerQuery, keyword.toLowerCase()));

    // Also check original query for user-provided native-language keywords (no translation set required)
    const nativeUserMatches = userWebTriggerKeywords.filter(keyword => testWeb(query.toLowerCase(), keyword.toLowerCase()));
    if (nativeUserMatches.length > 0) {
      detectedWebKeywords = Array.from(new Set([...detectedWebKeywords, ...nativeUserMatches]));
    }
    
    // Also check against translated keywords if available
    if (translatedWebKeywords && translatedWebKeywords.translations) {
      const queryLanguage = translation.detectedLanguage;
      const translatedKeywordsForLanguage = translatedWebKeywords.translations[queryLanguage];
      
      if (translatedKeywordsForLanguage && translatedKeywordsForLanguage.keywords) {
        const nativeKeywords = translatedKeywordsForLanguage.keywords;
        const nativeMatches = nativeKeywords.filter(keyword => testWeb(query.toLowerCase(), keyword.toLowerCase()));
        
        if (nativeMatches.length > 0) {
          detectedWebKeywords = [...detectedWebKeywords, ...nativeMatches];
          console.log(`🌍 Native language web keywords matched:`, nativeMatches);
        }
      }
    }
    
    hasWebKeywords = detectedWebKeywords.length >= (webCfg.minMatches || 1);
    
    console.log(`🌍 Multilingual web detection:`, {
      originalQuery: query,
      detectedLanguage: translation.detectedLanguage,
      translatedQuery: translation.translatedText,
      userKeywords: userWebTriggerKeywords,
      detectedKeywords: detectedWebKeywords,
      confidence: translation.confidence
    });
  } else {
    // No user keywords provided - no automatic web oracle triggering
    console.log(`🔍 No user-defined web trigger keywords provided - web oracle will not be automatically triggered`);
  }
  
  if (hasWeatherKeywords && availableOracles.includes('weather-oracle')) {
    shouldUseOracles = true;
    priority = 'oracles-recommended';
    reason = 'User-defined weather trigger keywords detected - weather oracle recommended';
  }
  
  if (hasWebKeywords && availableOracles.includes('web-oracle')) {
    shouldUseOracles = true;
    priority = 'oracles-recommended';
    reason = 'User-defined web trigger keywords detected - web search recommended';
  }
  
  // Select optimal oracles based on detection
  let selectedOracles: string[] = [];
  
  // ✅ USER-CONTROLLED ORACLE SELECTION: Only add oracles based on user-defined triggers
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
    detectedWeatherKeywords,
    userWeatherTriggerKeywordsProvided: !!userWeatherTriggerKeywords?.length,
    webKeywordsDetected: hasWebKeywords,
    detectedWebKeywords,
    userWebTriggerKeywordsProvided: !!userWebTriggerKeywords?.length,
    translationInfo,
    weatherTranslationInfo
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