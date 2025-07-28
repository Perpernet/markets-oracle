// 🌍 Multi-Language Document Processing System
// Supports international documents with language detection and processing

export interface LanguageInfo {
  code: string;
  name: string;
  confidence: number;
  script: string;
  direction: 'ltr' | 'rtl';
  locale: string;
}

export interface MultiLanguageDocument {
  id: string;
  filename: string;
  detectedLanguages: LanguageInfo[];
  primaryLanguage: LanguageInfo;
  content: {
    [languageCode: string]: {
      text: string;
      confidence: number;
      wordCount: number;
      characterCount: number;
    };
  };
  metadata: {
    isMultilingual: boolean;
    languageCount: number;
    processingTime: number;
    supportedLanguages: string[];
  };
  createdAt: Date;
}

export interface LanguageProcessingOptions {
  detectLanguages?: boolean;
  extractText?: boolean;
  translate?: boolean;
  targetLanguages?: string[];
  confidenceThreshold?: number;
  enableScriptDetection?: boolean;
  enableDirectionDetection?: boolean;
}

export interface TranslationResult {
  id: string;
  sourceLanguage: string;
  targetLanguage: string;
  originalText: string;
  translatedText: string;
  confidence: number;
  processingTime: number;
  metadata: {
    wordCount: number;
    characterCount: number;
    translationEngine: string;
  };
}

export class MultiLanguageProcessor {
  private static instance: MultiLanguageProcessor;
  private documentCache: Map<string, MultiLanguageDocument> = new Map();
  private translationCache: Map<string, TranslationResult> = new Map();

  // Supported languages with their characteristics
  private supportedLanguages = {
    'en': { name: 'English', script: 'Latin', direction: 'ltr', locale: 'en-US' },
    'de': { name: 'German', script: 'Latin', direction: 'ltr', locale: 'de-DE' },
    'fr': { name: 'French', script: 'Latin', direction: 'ltr', locale: 'fr-FR' },
    'es': { name: 'Spanish', script: 'Latin', direction: 'ltr', locale: 'es-ES' },
    'it': { name: 'Italian', script: 'Latin', direction: 'ltr', locale: 'it-IT' },
    'pt': { name: 'Portuguese', script: 'Latin', direction: 'ltr', locale: 'pt-PT' },
    'nl': { name: 'Dutch', script: 'Latin', direction: 'ltr', locale: 'nl-NL' },
    'ru': { name: 'Russian', script: 'Cyrillic', direction: 'ltr', locale: 'ru-RU' },
    'zh': { name: 'Chinese', script: 'Han', direction: 'ltr', locale: 'zh-CN' },
    'ja': { name: 'Japanese', script: 'Han', direction: 'ltr', locale: 'ja-JP' },
    'ko': { name: 'Korean', script: 'Hangul', direction: 'ltr', locale: 'ko-KR' },
    'ar': { name: 'Arabic', script: 'Arabic', direction: 'rtl', locale: 'ar-SA' },
    'he': { name: 'Hebrew', script: 'Hebrew', direction: 'rtl', locale: 'he-IL' },
    'hi': { name: 'Hindi', script: 'Devanagari', direction: 'ltr', locale: 'hi-IN' },
    'th': { name: 'Thai', script: 'Thai', direction: 'ltr', locale: 'th-TH' },
    'vi': { name: 'Vietnamese', script: 'Latin', direction: 'ltr', locale: 'vi-VN' },
    'tr': { name: 'Turkish', script: 'Latin', direction: 'ltr', locale: 'tr-TR' },
    'pl': { name: 'Polish', script: 'Latin', direction: 'ltr', locale: 'pl-PL' },
    'cs': { name: 'Czech', script: 'Latin', direction: 'ltr', locale: 'cs-CZ' },
    'sk': { name: 'Slovak', script: 'Latin', direction: 'ltr', locale: 'sk-SK' },
    'hu': { name: 'Hungarian', script: 'Latin', direction: 'ltr', locale: 'hu-HU' },
    'ro': { name: 'Romanian', script: 'Latin', direction: 'ltr', locale: 'ro-RO' },
    'bg': { name: 'Bulgarian', script: 'Cyrillic', direction: 'ltr', locale: 'bg-BG' },
    'hr': { name: 'Croatian', script: 'Latin', direction: 'ltr', locale: 'hr-HR' },
    'sr': { name: 'Serbian', script: 'Cyrillic', direction: 'ltr', locale: 'sr-RS' },
    'sl': { name: 'Slovenian', script: 'Latin', direction: 'ltr', locale: 'sl-SI' },
    'et': { name: 'Estonian', script: 'Latin', direction: 'ltr', locale: 'et-EE' },
    'lv': { name: 'Latvian', script: 'Latin', direction: 'ltr', locale: 'lv-LV' },
    'lt': { name: 'Lithuanian', script: 'Latin', direction: 'ltr', locale: 'lt-LT' },
    'fi': { name: 'Finnish', script: 'Latin', direction: 'ltr', locale: 'fi-FI' },
    'sv': { name: 'Swedish', script: 'Latin', direction: 'ltr', locale: 'sv-SE' },
    'da': { name: 'Danish', script: 'Latin', direction: 'ltr', locale: 'da-DK' },
    'no': { name: 'Norwegian', script: 'Latin', direction: 'ltr', locale: 'no-NO' },
    'is': { name: 'Icelandic', script: 'Latin', direction: 'ltr', locale: 'is-IS' },
    'mt': { name: 'Maltese', script: 'Latin', direction: 'ltr', locale: 'mt-MT' },
    'el': { name: 'Greek', script: 'Greek', direction: 'ltr', locale: 'el-GR' }
  };

  static getInstance(): MultiLanguageProcessor {
    if (!MultiLanguageProcessor.instance) {
      MultiLanguageProcessor.instance = new MultiLanguageProcessor();
    }
    return MultiLanguageProcessor.instance;
  }

  /**
   * Process document with multi-language support
   */
  async processDocument(
    text: string,
    filename: string,
    options: LanguageProcessingOptions = {}
  ): Promise<MultiLanguageDocument> {
    const startTime = Date.now();
    
    // Check cache first
    const cacheKey = `${filename}_${text.length}_${JSON.stringify(options)}`;
    if (this.documentCache.has(cacheKey)) {
      console.log(`🌍 Using cached multi-language result for: ${filename}`);
      return this.documentCache.get(cacheKey)!;
    }

    console.log(`🌍 Multi-Language Processing: ${filename}`);
    console.log(`📝 Text length: ${text.length} characters`);

    try {
      const {
        detectLanguages = true,
        extractText = true,
        translate = false,
        targetLanguages = ['en'],
        confidenceThreshold = 0.6,
        enableScriptDetection = true,
        enableDirectionDetection = true
      } = options;

      // Step 1: Detect languages in the document
      const detectedLanguages = detectLanguages 
        ? await this.detectLanguages(text, confidenceThreshold)
        : [];

      // Step 2: Determine primary language
      const primaryLanguage = detectedLanguages.length > 0 
        ? detectedLanguages[0] 
        : { code: 'en', name: 'English', confidence: 1.0, script: 'Latin', direction: 'ltr', locale: 'en-US' };

      // Step 3: Extract text for each detected language
      const content: MultiLanguageDocument['content'] = {};
      
      if (extractText) {
        for (const lang of detectedLanguages) {
          const extractedText = this.extractTextForLanguage(text, lang.code);
          content[lang.code] = {
            text: extractedText,
            confidence: lang.confidence,
            wordCount: extractedText.split(/\s+/).length,
            characterCount: extractedText.length
          };
        }
      }

      // Step 4: Handle translations if requested
      if (translate && targetLanguages.length > 0) {
        for (const targetLang of targetLanguages) {
          if (targetLang !== primaryLanguage.code) {
            const translation = await this.translateText(
              content[primaryLanguage.code]?.text || text,
              primaryLanguage.code,
              targetLang
            );
            
            if (translation) {
              content[targetLang] = {
                text: translation.translatedText,
                confidence: translation.confidence,
                wordCount: translation.metadata.wordCount,
                characterCount: translation.metadata.characterCount
              };
            }
          }
        }
      }

      const processingTime = Date.now() - startTime;

      const document: MultiLanguageDocument = {
        id: `ml_${filename}_${Date.now()}`,
        filename,
        detectedLanguages,
        primaryLanguage,
        content,
        metadata: {
          isMultilingual: detectedLanguages.length > 1,
          languageCount: detectedLanguages.length,
          processingTime,
          supportedLanguages: Object.keys(this.supportedLanguages)
        },
        createdAt: new Date()
      };

      // Cache the result
      this.documentCache.set(cacheKey, document);

      console.log(`✅ Multi-language processing complete in ${processingTime}ms`);
      console.log(`🌍 Detected languages: ${detectedLanguages.map(l => `${l.name} (${l.confidence.toFixed(2)})`).join(', ')}`);
      console.log(`🌍 Primary language: ${primaryLanguage.name} (${primaryLanguage.code})`);
      console.log(`🌍 Multilingual: ${document.metadata.isMultilingual ? 'Yes' : 'No'}`);

      return document;

    } catch (error) {
      console.error(`❌ Multi-language processing failed for ${filename}:`, error);
      
      // Return fallback result
      return {
        id: `ml_${filename}_${Date.now()}`,
        filename,
        detectedLanguages: [{ code: 'en', name: 'English', confidence: 1.0, script: 'Latin', direction: 'ltr', locale: 'en-US' }],
        primaryLanguage: { code: 'en', name: 'English', confidence: 1.0, script: 'Latin', direction: 'ltr', locale: 'en-US' },
        content: { en: { text, confidence: 1.0, wordCount: text.split(/\s+/).length, characterCount: text.length } },
        metadata: {
          isMultilingual: false,
          languageCount: 1,
          processingTime: Date.now() - startTime,
          supportedLanguages: Object.keys(this.supportedLanguages)
        },
        createdAt: new Date()
      };
    }
  }

  /**
   * Detect languages in text
   */
  async detectLanguages(text: string, confidenceThreshold: number = 0.6): Promise<LanguageInfo[]> {
    const languages: LanguageInfo[] = [];
    
    // Simple language detection based on character patterns
    const languageScores = new Map<string, number>();
    
    // Check for specific language indicators
    for (const [code, info] of Object.entries(this.supportedLanguages)) {
      let score = 0;
      
      switch (code) {
        case 'de':
          // German: ä, ö, ü, ß
          score += (text.match(/[äöüß]/g) || []).length * 0.3;
          score += (text.match(/der|die|das|und|oder|für|mit|von|zu|in|auf|an/g) || []).length * 0.1;
          break;
          
        case 'fr':
          // French: é, è, ê, ë, à, â, ï, î, ô, ù, û, ü, ÿ, ç
          score += (text.match(/[éèêëàâïîôùûüÿç]/g) || []).length * 0.3;
          score += (text.match(/le|la|les|un|une|des|et|ou|pour|avec|sans|sur|dans/g) || []).length * 0.1;
          break;
          
        case 'es':
          // Spanish: á, é, í, ó, ú, ñ, ü
          score += (text.match(/[áéíóúñü]/g) || []).length * 0.3;
          score += (text.match(/el|la|los|las|un|una|unos|unas|y|o|para|con|sin|sobre|en/g) || []).length * 0.1;
          break;
          
        case 'it':
          // Italian: à, è, é, ì, ò, ù
          score += (text.match(/[àèéìòù]/g) || []).length * 0.3;
          score += (text.match(/il|la|lo|gli|le|un|una|e|o|per|con|senza|su|in/g) || []).length * 0.1;
          break;
          
        case 'ru':
          // Russian: Cyrillic characters
          score += (text.match(/[а-яё]/g) || []).length * 0.5;
          break;
          
        case 'zh':
          // Chinese: Han characters
          score += (text.match(/[\u4e00-\u9fff]/g) || []).length * 0.5;
          break;
          
        case 'ja':
          // Japanese: Hiragana, Katakana, Kanji
          score += (text.match(/[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9fff]/g) || []).length * 0.5;
          break;
          
        case 'ko':
          // Korean: Hangul
          score += (text.match(/[\uac00-\ud7af]/g) || []).length * 0.5;
          break;
          
        case 'ar':
          // Arabic: Arabic script
          score += (text.match(/[\u0600-\u06ff]/g) || []).length * 0.5;
          break;
          
        case 'he':
          // Hebrew: Hebrew script
          score += (text.match(/[\u0590-\u05ff]/g) || []).length * 0.5;
          break;
          
        case 'hi':
          // Hindi: Devanagari
          score += (text.match(/[\u0900-\u097f]/g) || []).length * 0.5;
          break;
          
        case 'th':
          // Thai: Thai script
          score += (text.match(/[\u0e00-\u0e7f]/g) || []).length * 0.5;
          break;
          
        case 'el':
          // Greek: Greek script
          score += (text.match(/[\u0370-\u03ff]/g) || []).length * 0.5;
          break;
          
        default:
          // For Latin-based languages, check for common words
          const commonWords = this.getCommonWords(code);
          if (commonWords) {
            score += (text.match(new RegExp(commonWords.join('|'), 'gi')) || []).length * 0.1;
          }
          break;
      }
      
      // Normalize score based on text length
      score = score / Math.max(text.length / 100, 1);
      
      if (score > confidenceThreshold) {
        languageScores.set(code, score);
      }
    }
    
    // Convert scores to language info objects
    for (const [code, score] of languageScores) {
      const info = this.supportedLanguages[code as keyof typeof this.supportedLanguages];
      languages.push({
        code,
        name: info.name,
        confidence: Math.min(score, 1.0),
        script: info.script,
        direction: info.direction,
        locale: info.locale
      });
    }
    
    // Sort by confidence and limit to top 3
    languages.sort((a, b) => b.confidence - a.confidence);
    return languages.slice(0, 3);
  }

  /**
   * Extract text for specific language
   */
  private extractTextForLanguage(text: string, languageCode: string): string {
    // In a real implementation, this would use language-specific text extraction
    // For now, we'll return the full text
    return text;
  }

  /**
   * Translate text between languages
   */
  async translateText(
    text: string,
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<TranslationResult | null> {
    const startTime = Date.now();
    
    // Check cache first
    const cacheKey = `${sourceLanguage}_${targetLanguage}_${text.length}`;
    if (this.translationCache.has(cacheKey)) {
      console.log(`🌍 Using cached translation: ${sourceLanguage} → ${targetLanguage}`);
      return this.translationCache.get(cacheKey)!;
    }

    console.log(`🌍 Translating: ${sourceLanguage} → ${targetLanguage}`);

    try {
      // Note: In a real implementation, you would use a translation service
      // For now, we'll simulate translation
      const translatedText = this.simulateTranslation(text, sourceLanguage, targetLanguage);
      const confidence = this.calculateTranslationConfidence(text, translatedText);
      
      const processingTime = Date.now() - startTime;

      const result: TranslationResult = {
        id: `trans_${sourceLanguage}_${targetLanguage}_${Date.now()}`,
        sourceLanguage,
        targetLanguage,
        originalText: text,
        translatedText,
        confidence,
        processingTime,
        metadata: {
          wordCount: translatedText.split(/\s+/).length,
          characterCount: translatedText.length,
          translationEngine: 'simulated'
        }
      };

      // Cache the result
      this.translationCache.set(cacheKey, result);

      console.log(`✅ Translation complete in ${processingTime}ms`);
      console.log(`🌍 Confidence: ${(confidence * 100).toFixed(1)}%`);

      return result;

    } catch (error) {
      console.error(`❌ Translation failed: ${sourceLanguage} → ${targetLanguage}`, error);
      return null;
    }
  }

  /**
   * Get common words for language detection
   */
  private getCommonWords(languageCode: string): string[] | null {
    const commonWords: { [key: string]: string[] } = {
      'en': ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'],
      'de': ['der', 'die', 'das', 'und', 'oder', 'für', 'mit', 'von', 'zu', 'in', 'auf', 'an'],
      'fr': ['le', 'la', 'les', 'un', 'une', 'des', 'et', 'ou', 'pour', 'avec', 'sans', 'sur'],
      'es': ['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'y', 'o', 'para', 'con'],
      'it': ['il', 'la', 'lo', 'gli', 'le', 'un', 'una', 'e', 'o', 'per', 'con', 'senza'],
      'pt': ['o', 'a', 'os', 'as', 'um', 'uma', 'e', 'ou', 'para', 'com', 'sem', 'em'],
      'nl': ['de', 'het', 'een', 'en', 'of', 'voor', 'met', 'zonder', 'op', 'in', 'aan'],
      'pl': ['i', 'oraz', 'lub', 'dla', 'z', 'bez', 'na', 'w', 'do', 'od', 'przez'],
      'cs': ['a', 'nebo', 'pro', 's', 'bez', 'na', 'v', 'do', 'od', 'přes', 'k'],
      'sk': ['a', 'alebo', 'pre', 's', 'bez', 'na', 'v', 'do', 'od', 'cez', 'k'],
      'hu': ['és', 'vagy', 'a', 'az', 'egy', 'egyik', 'másik', 'valamelyik'],
      'ro': ['și', 'sau', 'pentru', 'cu', 'fără', 'pe', 'în', 'la', 'de', 'din'],
      'bg': ['и', 'или', 'за', 'с', 'без', 'на', 'в', 'до', 'от', 'през'],
      'hr': ['i', 'ili', 'za', 's', 'bez', 'na', 'u', 'do', 'od', 'kroz'],
      'sr': ['и', 'или', 'за', 'с', 'без', 'на', 'у', 'до', 'од', 'кроз'],
      'sl': ['in', 'ali', 'za', 's', 'brez', 'na', 'v', 'do', 'od', 'skozi'],
      'et': ['ja', 'või', 'eest', 'koos', 'ilma', 'peal', 'sisse', 'kuni', 'alates'],
      'lv': ['un', 'vai', 'priekš', 'ar', 'bez', 'uz', 'iekšā', 'līdz', 'no'],
      'lt': ['ir', 'arba', 'už', 'su', 'be', 'ant', 'į', 'iki', 'nuo'],
      'fi': ['ja', 'tai', 'varten', 'kanssa', 'ilman', 'päällä', 'sisään', 'asti'],
      'sv': ['och', 'eller', 'för', 'med', 'utan', 'på', 'i', 'till', 'från'],
      'da': ['og', 'eller', 'for', 'med', 'uden', 'på', 'i', 'til', 'fra'],
      'no': ['og', 'eller', 'for', 'med', 'uten', 'på', 'i', 'til', 'fra'],
      'is': ['og', 'eða', 'fyrir', 'með', 'án', 'á', 'í', 'til', 'frá'],
      'mt': ['u', 'jew', 'għal', 'ma', 'mingħajr', 'fuq', 'f', 'sa', 'minn'],
      'el': ['και', 'ή', 'για', 'με', 'χωρίς', 'πάνω', 'σε', 'μέχρι', 'από']
    };
    
    return commonWords[languageCode] || null;
  }

  /**
   * Simulate translation (placeholder for real translation service)
   */
  private simulateTranslation(text: string, sourceLanguage: string, targetLanguage: string): string {
    // Simple simulation - in real implementation, use Google Translate, DeepL, etc.
    const translations: { [key: string]: { [key: string]: string } } = {
      'de': {
        'en': text.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss'),
        'fr': text.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss'),
        'es': text.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      },
      'fr': {
        'en': text.replace(/[éèêëàâïîôùûüÿç]/g, 'e'),
        'de': text.replace(/[éèêëàâïîôùûüÿç]/g, 'e'),
        'es': text.replace(/[éèêëàâïîôùûüÿç]/g, 'e')
      },
      'es': {
        'en': text.replace(/[áéíóúñü]/g, 'a'),
        'fr': text.replace(/[áéíóúñü]/g, 'a'),
        'de': text.replace(/[áéíóúñü]/g, 'a')
      }
    };
    
    return translations[sourceLanguage]?.[targetLanguage] || text;
  }

  /**
   * Calculate translation confidence
   */
  private calculateTranslationConfidence(originalText: string, translatedText: string): number {
    if (originalText === translatedText) return 0.3; // No translation performed
    if (translatedText.length === 0) return 0.0; // Translation failed
    
    // Simple confidence calculation based on text similarity
    const similarity = this.calculateTextSimilarity(originalText, translatedText);
    return Math.max(0.5, similarity); // Minimum 50% confidence for successful translation
  }

  /**
   * Calculate text similarity
   */
  private calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = text1.toLowerCase().split(/\s+/);
    const words2 = text2.toLowerCase().split(/\s+/);
    
    const commonWords = words1.filter(word => words2.includes(word));
    const totalWords = Math.max(words1.length, words2.length);
    
    return totalWords > 0 ? commonWords.length / totalWords : 0;
  }

  /**
   * Get supported languages
   */
  getSupportedLanguages(): { [key: string]: { name: string; script: string; direction: string; locale: string } } {
    return this.supportedLanguages;
  }

  /**
   * Check if language is supported
   */
  isLanguageSupported(languageCode: string): boolean {
    return languageCode in this.supportedLanguages;
  }

  /**
   * Get language info
   */
  getLanguageInfo(languageCode: string): { name: string; script: string; direction: string; locale: string } | null {
    return this.supportedLanguages[languageCode as keyof typeof this.supportedLanguages] || null;
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.documentCache.clear();
    this.translationCache.clear();
    console.log('🌍 Multi-language cache cleared');
  }
}

export const multiLanguageProcessor = MultiLanguageProcessor.getInstance(); 