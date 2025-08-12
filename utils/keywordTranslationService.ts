// ===== KEYWORD TRANSLATION SERVICE =====
// Comprehensive keyword translation using Google Translate API
// Based on Google Cloud Translation API documentation
// https://cloud.google.com/translate/docs/reference/rest

import { GOOGLE_TRANSLATE_LANGUAGES, GoogleLanguage } from './googleTranslateLanguages';

export interface TranslatedKeywords {
  originalKeywords: string[];
  translations: {
    [languageCode: string]: {
      keywords: string[];
      confidence: number;
      timestamp: number;
    };
  };
  sourceLanguage: string;
  targetLanguages: string[];
  lastUpdated: number;
}

export interface TranslationBatchResult {
  success: boolean;
  translatedKeywords: TranslatedKeywords;
  errors?: string[];
  costEstimate?: number;
}

// Cache for translated keywords (prevent repeated API calls)
const keywordTranslationCache = new Map<string, TranslatedKeywords>();
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours
const CACHE_MAX_SIZE = 1000;

// Google Translate API integration
async function translateKeywordsWithGoogleAPI(
  keywords: string[], 
  targetLanguages: string[], 
  sourceLanguage: string = 'en'
): Promise<TranslatedKeywords> {
  const GOOGLE_TRANSLATE_API_KEY = process.env.GOOGLE_TRANSLATE_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_TRANSLATE_API_KEY;
  
  if (!GOOGLE_TRANSLATE_API_KEY) {
    throw new Error('Google Translate API key not configured');
  }

  const translations: TranslatedKeywords['translations'] = {};
  const errors: string[] = [];
  let totalCost = 0;

  // Batch translate to all target languages
  for (const targetLang of targetLanguages) {
    if (targetLang === sourceLanguage) {
      // No translation needed for source language
      translations[targetLang] = {
        keywords: keywords,
        confidence: 1.0,
        timestamp: Date.now()
      };
      continue;
    }

    try {
      // Prepare keywords for translation (join with separator)
      const keywordsText = keywords.join('\n');
      
      const response = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${GOOGLE_TRANSLATE_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          q: keywordsText,
          source: sourceLanguage,
          target: targetLang,
          format: 'text'
        })
      });

      if (!response.ok) {
        throw new Error(`Translation failed for ${targetLang}: ${response.statusText}`);
      }

      const data = await response.json();
      const translatedText = data.data.translations[0].translatedText;
      
      // Split translated text back into keywords
      const translatedKeywords = translatedText.split('\n').map(k => k.trim()).filter(k => k);
      
      translations[targetLang] = {
        keywords: translatedKeywords,
        confidence: data.data.translations[0].detectedSourceLanguage ? 0.9 : 1.0,
        timestamp: Date.now()
      };

      // Estimate cost (rough calculation)
      totalCost += keywordsText.length * 0.00002; // $20 per 1M characters

    } catch (error) {
      const errorMsg = `Failed to translate to ${targetLang}: ${error instanceof Error ? error.message : 'Unknown error'}`;
      errors.push(errorMsg);
      console.error(errorMsg);
      
      // Fallback: keep original keywords
      translations[targetLang] = {
        keywords: keywords,
        confidence: 0.0,
        timestamp: Date.now()
      };
    }
  }

  const result: TranslatedKeywords = {
    originalKeywords: keywords,
    translations,
    sourceLanguage,
    targetLanguages,
    lastUpdated: Date.now()
  };

  // Cache the result
  const cacheKey = generateCacheKey(keywords, targetLanguages, sourceLanguage);
  setCachedTranslation(cacheKey, result);

  console.log(`🌍 Keyword translation completed:`, {
    sourceLanguage,
    targetLanguages: targetLanguages.length,
    totalKeywords: keywords.length,
    estimatedCost: `$${totalCost.toFixed(4)}`,
    errors: errors.length
  });

  return result;
}

// Cache management functions
function generateCacheKey(keywords: string[], targetLanguages: string[], sourceLanguage: string): string {
  const sortedKeywords = [...keywords].sort().join('|');
  const sortedTargets = [...targetLanguages].sort().join('|');
  return `${sourceLanguage}:${sortedKeywords}:${sortedTargets}`;
}

function getCachedTranslation(cacheKey: string): TranslatedKeywords | null {
  const cached = keywordTranslationCache.get(cacheKey);
  if (!cached) return null;

  const isExpired = Date.now() - cached.lastUpdated > CACHE_TTL;
  if (isExpired) {
    keywordTranslationCache.delete(cacheKey);
    return null;
  }

  return cached;
}

function setCachedTranslation(cacheKey: string, translation: TranslatedKeywords): void {
  // Implement LRU cache eviction
  if (keywordTranslationCache.size >= CACHE_MAX_SIZE) {
    const firstKey = keywordTranslationCache.keys().next().value;
    keywordTranslationCache.delete(firstKey);
  }
  
  keywordTranslationCache.set(cacheKey, translation);
}

// Main translation function
export async function translateKeywordsToLanguages(
  keywords: string[],
  targetLanguages: string[],
  sourceLanguage: string = 'en'
): Promise<TranslationBatchResult> {
  try {
    // Validate inputs
    if (!keywords || keywords.length === 0) {
      throw new Error('No keywords provided for translation');
    }

    if (!targetLanguages || targetLanguages.length === 0) {
      throw new Error('No target languages specified');
    }

    // Validate language codes
    const validLanguages = GOOGLE_TRANSLATE_LANGUAGES.map(lang => lang.code);
    const invalidTargets = targetLanguages.filter(lang => !validLanguages.includes(lang));
    if (invalidTargets.length > 0) {
      throw new Error(`Invalid target languages: ${invalidTargets.join(', ')}`);
    }

    // Check cache first
    const cacheKey = generateCacheKey(keywords, targetLanguages, sourceLanguage);
    const cached = getCachedTranslation(cacheKey);
    if (cached) {
      console.log('📋 Using cached keyword translations');
      return {
        success: true,
        translatedKeywords: cached
      };
    }

    // Perform translation (browser uses API route to keep key server-side)
    const isBrowser = typeof window !== 'undefined';
    let translatedKeywords: TranslatedKeywords;
    if (isBrowser) {
      const resp = await fetch('/api/translate/keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keywords, targetLanguages, sourceLanguage })
      });
      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(`API route error: ${resp.status} ${resp.statusText} - ${txt}`);
      }
      const data = await resp.json();
      if (!data.success) {
        throw new Error(data.error || 'Translation failed');
      }
      translatedKeywords = data.translatedKeywords as TranslatedKeywords;
    } else {
      translatedKeywords = await translateKeywordsWithGoogleAPI(keywords, targetLanguages, sourceLanguage);
    }

    return {
      success: true,
      translatedKeywords,
      costEstimate: 0.001 // Rough estimate
    };

  } catch (error) {
    console.error('❌ Keyword translation failed:', error);
    return {
      success: false,
      translatedKeywords: {
        originalKeywords: keywords,
        translations: {},
        sourceLanguage,
        targetLanguages,
        lastUpdated: Date.now()
      },
      errors: [error instanceof Error ? error.message : 'Unknown error']
    };
  }
}

// Utility function to get keywords for a specific language
export function getKeywordsForLanguage(
  translatedKeywords: TranslatedKeywords,
  languageCode: string
): string[] {
  if (languageCode === translatedKeywords.sourceLanguage) {
    return translatedKeywords.originalKeywords;
  }

  const translation = translatedKeywords.translations[languageCode];
  return translation ? translation.keywords : [];
}

// Utility function to check if keywords match in any language
export function checkKeywordMatch(
  query: string,
  translatedKeywords: TranslatedKeywords,
  queryLanguage?: string
): {
  matched: boolean;
  matchedLanguage: string;
  matchedKeywords: string[];
  confidence: number;
} {
  const queryLower = query.toLowerCase();
  
  // First check in query language if specified
  if (queryLanguage) {
    const keywords = getKeywordsForLanguage(translatedKeywords, queryLanguage);
    const matches = keywords.filter(keyword => 
      queryLower.includes(keyword.toLowerCase())
    );
    
    if (matches.length > 0) {
      return {
        matched: true,
        matchedLanguage: queryLanguage,
        matchedKeywords: matches,
        confidence: 1.0
      };
    }
  }

  // Check in all languages
  for (const [langCode, translation] of Object.entries(translatedKeywords.translations)) {
    const matches = translation.keywords.filter(keyword => 
      queryLower.includes(keyword.toLowerCase())
    );
    
    if (matches.length > 0) {
      return {
        matched: true,
        matchedLanguage: langCode,
        matchedKeywords: matches,
        confidence: translation.confidence
      };
    }
  }

  // Check in source language
  const sourceMatches = translatedKeywords.originalKeywords.filter(keyword => 
    queryLower.includes(keyword.toLowerCase())
  );
  
  if (sourceMatches.length > 0) {
    return {
      matched: true,
      matchedLanguage: translatedKeywords.sourceLanguage,
      matchedKeywords: sourceMatches,
      confidence: 1.0
    };
  }

  return {
    matched: false,
    matchedLanguage: '',
    matchedKeywords: [],
    confidence: 0.0
  };
}

// Cache management
export function clearKeywordTranslationCache(): void {
  keywordTranslationCache.clear();
}

export function getKeywordTranslationCacheStats(): { size: number; maxSize: number } {
  return {
    size: keywordTranslationCache.size,
    maxSize: CACHE_MAX_SIZE
  };
}

// Batch translation for multiple keyword sets
export async function translateMultipleKeywordSets(
  keywordSets: Array<{
    keywords: string[];
    targetLanguages: string[];
    sourceLanguage?: string;
  }>
): Promise<TranslationBatchResult[]> {
  const results: TranslationBatchResult[] = [];
  
  for (const set of keywordSets) {
    const result = await translateKeywordsToLanguages(
      set.keywords,
      set.targetLanguages,
      set.sourceLanguage || 'en'
    );
    results.push(result);
  }
  
  return results;
} 