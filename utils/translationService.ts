// ===== TRANSLATION SERVICE FOR MULTILINGUAL ORACLE TRIGGERING =====

interface TranslationResult {
  originalText: string;
  detectedLanguage: string;
  translatedText: string;
  isEnglish: boolean;
  confidence: number;
}

interface CachedTranslation {
  result: TranslationResult;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
}

// In-memory cache for translations (fast access)
const translationCache = new Map<string, CachedTranslation>();
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours
const CACHE_MAX_SIZE = 1000; // Prevent memory leaks

// Simple language detection patterns (fast fallback)
const LANGUAGE_PATTERNS = {
  chinese: /[\u4e00-\u9fff]/,
  japanese: /[\u3040-\u309f\u30a0-\u30ff]/,
  korean: /[\uac00-\ud7af]/,
  arabic: /[\u0600-\u06ff]/,
  cyrillic: /[\u0400-\u04ff]/,
  thai: /[\u0e00-\u0e7f]/,
  hindi: /[\u0900-\u097f]/,
  hebrew: /[\u0590-\u05ff]/,
  greek: /[\u0370-\u03ff]/,
};

// European language detection patterns
const EUROPEAN_LANGUAGE_PATTERNS = {
  spanish: /\b(el|la|los|las|y|es|son|tener|ser|poder|querer|deber|cómo|qué|dónde|cuándo|por qué|hoy|mañana|ayer|tiempo|temperatura|pronóstico|está|clima)\b/i,
  german: /\b(der|die|das|und|ist|sind|haben|sein|werden|können|müssen|wollen|sollen|möchten|wie|was|wo|wann|warum|heute|morgen|gestern|wetter|temperatur|vorhersage)\b/i,
  french: /\b(le|la|les|et|est|sont|avoir|être|pouvoir|vouloir|devoir|comment|quoi|où|quand|pourquoi|aujourd'hui|demain|hier|temps|température|prévision)\b/i,
  italian: /\b(il|la|i|gli|e|è|sono|avere|essere|potere|volere|dovere|come|cosa|dove|quando|perché|oggi|domani|ieri|tempo|temperatura|previsione)\b/i,
  portuguese: /\b(o|a|os|as|e|é|são|ter|ser|poder|querer|dever|como|o que|onde|quando|por que|hoje|amanhã|ontem|tempo|temperatura|previsão)\b/i,
  russian: /\b(как|что|где|когда|почему|сегодня|завтра|вчера|погода|температура|прогноз)\b/i,
  serbian: /\b(kako|šta|gde|kada|zašto|danas|sutra|juče|vreme|temperatura|prognoza)\b/i,
  croatian: /\b(kako|što|gdje|kada|zašto|danas|sutra|jučer|vrijeme|temperatura|prognoza|kakvo)\b/i,
  slovenian: /\b(kako|kaj|kje|kdaj|zakaj|danes|jutri|včeraj|vreme|temperatura|napoved)\b/i,
  bosnian: /\b(kako|šta|gdje|kada|zašto|danas|sutra|juče|vrijeme|temperatura|prognoza)\b/i,
  montenegrin: /\b(kako|šta|gde|kada|zašto|danas|sutra|juče|vrijeme|temperatura|prognoza)\b/i
};

// Fast language detection without API calls
function detectLanguageFast(text: string): { language: string; confidence: number } {
  const cleanText = text.replace(/[0-9\s.,!?;:'"()-]/g, '');
  
  if (cleanText.length === 0) {
    return { language: 'en', confidence: 0.5 };
  }

  // First check for non-Latin script languages
  for (const [lang, pattern] of Object.entries(LANGUAGE_PATTERNS)) {
    if (pattern.test(cleanText)) {
      return { language: lang, confidence: 0.8 };
    }
  }

  // Then check for European languages
  for (const [lang, pattern] of Object.entries(EUROPEAN_LANGUAGE_PATTERNS)) {
    if (pattern.test(text)) {
      return { language: lang, confidence: 0.9 };
    }
  }

  // Default to English if no pattern matches
  return { language: 'en', confidence: 0.6 };
}

// Google Translate API integration
async function translateWithGoogleAPI(text: string, targetLang: string = 'en'): Promise<TranslationResult> {
  const GOOGLE_TRANSLATE_API_KEY = process.env.GOOGLE_TRANSLATE_API_KEY;
  
  if (!GOOGLE_TRANSLATE_API_KEY) {
    console.warn('⚠️ Google Translate API key not found - using fallback detection');
    const fallback = detectLanguageFast(text);
    return {
      originalText: text,
      detectedLanguage: fallback.language,
      translatedText: text, // No translation available
      isEnglish: fallback.language === 'en',
      confidence: fallback.confidence
    };
  }

  try {
    // First, detect the language
    const detectResponse = await fetch(`https://translation.googleapis.com/language/translate/v2/detect?key=${GOOGLE_TRANSLATE_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        q: text
      })
    });

    if (!detectResponse.ok) {
      throw new Error(`Language detection failed: ${detectResponse.statusText}`);
    }

    const detectData = await detectResponse.json();
    const detectedLang = detectData.data.detections[0][0].language;
    const confidence = detectData.data.detections[0][0].confidence;

    // If already English, no need to translate
    if (detectedLang === 'en') {
      return {
        originalText: text,
        detectedLanguage: 'en',
        translatedText: text,
        isEnglish: true,
        confidence
      };
    }

    // Translate to English
    const translateResponse = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${GOOGLE_TRANSLATE_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        q: text,
        source: detectedLang,
        target: 'en',
        format: 'text'
      })
    });

    if (!translateResponse.ok) {
      throw new Error(`Translation failed: ${translateResponse.statusText}`);
    }

    const translateData = await translateResponse.json();
    const translatedText = translateData.data.translations[0].translatedText;

    return {
      originalText: text,
      detectedLanguage: detectedLang,
      translatedText,
      isEnglish: false,
      confidence
    };

  } catch (error) {
    console.error('❌ Translation API error:', error);
    
    // Fallback to fast detection
    const fallback = detectLanguageFast(text);
    return {
      originalText: text,
      detectedLanguage: fallback.language,
      translatedText: text,
      isEnglish: fallback.language === 'en',
      confidence: fallback.confidence
    };
  }
}

// Cache management
function getCachedTranslation(text: string): TranslationResult | null {
  const cacheKey = text.toLowerCase().trim();
  const cached = translationCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < cached.ttl) {
    return cached.result;
  }
  
  if (cached) {
    translationCache.delete(cacheKey); // Expired
  }
  
  return null;
}

function setCachedTranslation(text: string, result: TranslationResult): void {
  const cacheKey = text.toLowerCase().trim();
  
  // Prevent cache overflow
  if (translationCache.size >= CACHE_MAX_SIZE) {
    const oldestKey = translationCache.keys().next().value;
    translationCache.delete(oldestKey);
  }
  
  translationCache.set(cacheKey, {
    result,
    timestamp: Date.now(),
    ttl: CACHE_TTL
  });
}

// Main translation function (fast and cached)
export async function translateForOracleTriggering(text: string): Promise<TranslationResult> {
  const startTime = Date.now();
  
  // Check cache first (fastest path)
  const cached = getCachedTranslation(text);
  if (cached) {
    console.log(`⚡ Translation cache hit: "${text}" → "${cached.translatedText}" (${Date.now() - startTime}ms)`);
    return cached;
  }

  // Fast language detection for common cases
  const fastDetection = detectLanguageFast(text);
  if (fastDetection.language === 'en' && fastDetection.confidence > 0.7) {
    const result: TranslationResult = {
      originalText: text,
      detectedLanguage: 'en',
      translatedText: text,
      isEnglish: true,
      confidence: fastDetection.confidence
    };
    
    setCachedTranslation(text, result);
    console.log(`⚡ Fast English detection: "${text}" (${Date.now() - startTime}ms)`);
    return result;
  }

  // Use Google Translate API for non-English text
  const result = await translateWithGoogleAPI(text);
  setCachedTranslation(text, result);
  
  console.log(`🌍 Translation: "${text}" (${result.detectedLanguage}) → "${result.translatedText}" (${Date.now() - startTime}ms)`);
  return result;
}

// Utility function for testing
export function clearTranslationCache(): void {
  translationCache.clear();
  console.log('🧹 Translation cache cleared');
}

// Export cache stats for monitoring
export function getTranslationCacheStats(): { size: number; maxSize: number } {
  return {
    size: translationCache.size,
    maxSize: CACHE_MAX_SIZE
  };
} 