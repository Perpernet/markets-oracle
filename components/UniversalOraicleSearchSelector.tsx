import React, { useState, useEffect } from 'react';
import Switch from './ui/Switch';
import { Save, Trash2, Search, Plus, X, ChevronDown, ChevronUp, Globe, Languages, Settings, Zap, Database, DollarSign, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { GOOGLE_TRANSLATE_LANGUAGES, LANGUAGE_CATEGORIES, GoogleLanguage } from '../utils/googleTranslateLanguages';
import { translateKeywordsToLanguages, TranslatedKeywords, checkKeywordMatch } from '../utils/keywordTranslationService';

interface UniversalSearchConfig {
  // Basic search settings
  count: number;
  offset: number;
  safesearch: 'off' | 'moderate' | 'strict';
  search_lang: string;
  country: string;
  result_filter: 'web' | 'news' | 'discussions' | 'all';
  text_decorations: boolean;
  spellcheck: boolean;
  
  // Universal keyword system
  sourceKeywords: string[];
  sourceLanguage: string;
  targetLanguages: string[];
  translatedKeywords?: TranslatedKeywords;
  
  // LlamaIndex integration
  useLlamaIndex: boolean;
  llamaIndexThreshold: number;
  hybridSearch: boolean;
}

interface UniversalOraicleSearchSelectorProps {
  config: UniversalSearchConfig;
  onConfigChange: (config: UniversalSearchConfig) => void;
  disabled?: boolean;
}

// Cost calculation constants
const GOOGLE_TRANSLATE_COST_PER_CHAR = 0.00002; // $20 per 1M characters
const MARKUP_PERCENTAGE = 30; // 30% markup
const BASE_COST_PER_REQUEST = 0.001; // Base cost per API request

const UniversalOraicleSearchSelector: React.FC<UniversalOraicleSearchSelectorProps> = ({
  config,
  onConfigChange,
  disabled = false
}) => {
  const [keywordInput, setKeywordInput] = useState('');
  const [presetName, setPresetName] = useState('');
  const [showPresetModal, setShowPresetModal] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationProgress, setTranslationProgress] = useState(0);
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [showTranslationOptions, setShowTranslationOptions] = useState(false);
  const [translationMode, setTranslationMode] = useState<'all' | 'selected' | 'none'>('none');
  const [presetRefreshKey, setPresetRefreshKey] = useState(0);

  // Load saved config from localStorage on component mount
  useEffect(() => {
    const savedConfig = localStorage.getItem('oraicle-platform-universal-search-config');
    if (savedConfig) {
      try {
        const parsedConfig = JSON.parse(savedConfig);
        onConfigChange(parsedConfig);
      } catch (e) {
        console.error('Failed to parse saved Universal Search config:', e);
      }
    }
  }, [onConfigChange]);

  // Save config to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('oraicle-platform-universal-search-config', JSON.stringify(config));
  }, [config]);

  // Show translation options when keywords are added
  useEffect(() => {
    if (config.sourceKeywords.length > 0 && !config.translatedKeywords) {
      setShowTranslationOptions(true);
      setTranslationMode('none'); // Reset translation mode
    } else if (config.sourceKeywords.length === 0) {
      setShowTranslationOptions(false);
      setTranslationMode('none');
    }
  }, [config.sourceKeywords, config.translatedKeywords]);

  const updateConfig = (updates: Partial<UniversalSearchConfig>) => {
    onConfigChange({ ...config, ...updates });
  };

  // Cost calculation functions
  const calculateTranslationCost = (keywords: string[], targetLanguages: string[]): {
    baseCost: number;
    markupCost: number;
    totalCost: number;
    costBreakdown: string;
  } => {
    const totalChars = keywords.join(' ').length;
    const baseCost = (totalChars * GOOGLE_TRANSLATE_COST_PER_CHAR * targetLanguages.length) + BASE_COST_PER_REQUEST;
    const markupCost = baseCost * (MARKUP_PERCENTAGE / 100);
    const totalCost = baseCost + markupCost;

    const costBreakdown = `
      • Characters: ${totalChars.toLocaleString()}
      • Languages: ${targetLanguages.length}
      • Base Cost: $${baseCost.toFixed(4)}
      • Markup (${MARKUP_PERCENTAGE}%): $${markupCost.toFixed(4)}
      • Total: $${totalCost.toFixed(4)}
    `;

    return { baseCost, markupCost, totalCost, costBreakdown };
  };

  // Keyword management
  const addKeyword = (keyword: string) => {
    const clean = keyword.trim().toLowerCase();
    if (clean && !config.sourceKeywords.includes(clean)) {
      updateConfig({ sourceKeywords: [...config.sourceKeywords, clean] });
    }
    setKeywordInput('');
  };

  const removeKeyword = (keyword: string) => {
    updateConfig({ sourceKeywords: config.sourceKeywords.filter(k => k !== keyword) });
  };

  const clearAllKeywords = () => {
    updateConfig({ 
      sourceKeywords: [], 
      translatedKeywords: undefined,
      targetLanguages: []
    });
    setShowTranslationOptions(false);
    setTranslationMode('none');
    setShowLanguageSelector(false);
  };

  // Language selection
  const toggleLanguage = (languageCode: string) => {
    const newTargetLanguages = config.targetLanguages.includes(languageCode)
      ? config.targetLanguages.filter(lang => lang !== languageCode)
      : [...config.targetLanguages, languageCode];
    
    updateConfig({ targetLanguages: newTargetLanguages });
  };

  const selectAllLanguages = () => {
    updateConfig({ targetLanguages: GOOGLE_TRANSLATE_LANGUAGES.map(lang => lang.code) });
  };

  const clearAllLanguages = () => {
    updateConfig({ targetLanguages: [] });
  };

  const selectCategoryLanguages = (category: string) => {
    const categoryLanguages = LANGUAGE_CATEGORIES[category as keyof typeof LANGUAGE_CATEGORIES] || [];
    const combined = [...config.targetLanguages, ...categoryLanguages];
    const newTargetLanguages = Array.from(new Set(combined));
    updateConfig({ targetLanguages: newTargetLanguages });
  };

  // Translation functions
  const handleTranslationModeSelect = (mode: 'all' | 'selected' | 'none') => {
    setTranslationMode(mode);
    
    if (mode === 'all') {
      updateConfig({ targetLanguages: GOOGLE_TRANSLATE_LANGUAGES.map(lang => lang.code) });
    } else if (mode === 'selected') {
      setShowLanguageSelector(true);
    } else {
      updateConfig({ targetLanguages: [] });
    }
  };

  const translateKeywords = async () => {
    if (config.sourceKeywords.length === 0) {
      alert('Please add some keywords first');
      return;
    }

    if (config.targetLanguages.length === 0) {
      alert('Please select target languages first');
      return;
    }

    setIsTranslating(true);
    setTranslationProgress(0);

    try {
      const result = await translateKeywordsToLanguages(
        config.sourceKeywords,
        config.targetLanguages,
        config.sourceLanguage
      );

      if (result.success) {
        updateConfig({ translatedKeywords: result.translatedKeywords });
        setShowTranslationOptions(false);
        console.log('✅ Keywords translated successfully:', result.translatedKeywords);
      } else {
        console.error('❌ Translation failed:', result.errors);
        alert('Translation failed. Please check your Google Translate API key.');
      }
    } catch (error) {
      console.error('❌ Translation error:', error);
      alert('Translation failed. Please try again.');
    } finally {
      setIsTranslating(false);
      setTranslationProgress(0);
    }
  };

  // Preset management
  const savePreset = () => {
    if (presetName.trim()) {
      const presets = getSavedPresets();
      presets[presetName.trim()] = config;
      localStorage.setItem('oraicle-platform-universal-search-presets', JSON.stringify(presets));
      setPresetName('');
      setShowPresetModal(false);
      setPresetRefreshKey(prev => prev + 1); // Force re-render
    }
  };

  const loadPreset = (presetName: string) => {
    const presets = getSavedPresets();
    if (presets[presetName]) {
      onConfigChange(presets[presetName]);
      // Reset translation states when loading preset
      setShowTranslationOptions(false);
      setTranslationMode('none');
      setShowLanguageSelector(false);
    }
  };

  const deletePreset = (presetName: string) => {
    if (confirm(`Are you sure you want to delete the preset "${presetName}"?`)) {
      const presets = getSavedPresets();
      delete presets[presetName];
      localStorage.setItem('oraicle-platform-universal-search-presets', JSON.stringify(presets));
      setPresetRefreshKey(prev => prev + 1); // Force re-render
    }
  };

  const getSavedPresets = () => {
    try {
      const saved = localStorage.getItem('oraicle-platform-universal-search-presets');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  };

  const resetToDefaults = () => {
    const defaultConfig: UniversalSearchConfig = {
      count: 10,
      offset: 0,
      safesearch: 'moderate',
      search_lang: 'en',
      country: 'us',
      result_filter: 'web',
      text_decorations: true,
      spellcheck: true,
      sourceKeywords: [],
      sourceLanguage: 'en',
      targetLanguages: [],
      useLlamaIndex: true,
      llamaIndexThreshold: 0.7,
      hybridSearch: true
    };
    onConfigChange(defaultConfig);
    // Reset all translation states
    setShowTranslationOptions(false);
    setTranslationMode('none');
    setShowLanguageSelector(false);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && keywordInput.trim()) {
      e.preventDefault();
      addKeyword(keywordInput);
    } else if (e.key === ',') {
      e.preventDefault();
      if (keywordInput.trim()) {
        addKeyword(keywordInput);
      }
    }
  };

  // Calculate current translation cost
  const currentCost = calculateTranslationCost(config.sourceKeywords, config.targetLanguages);

  return (
    <div className="w-full">
      {/* Label */}
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
        Universal Oraicle Search Configuration
      </label>
      
      {/* Card Container */}
      <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-lg p-3">
        
        {/* Header */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between text-left"
          disabled={disabled}
          /* a11y note: dynamic aria-expanded may be flagged; omit to avoid false-positives */
          aria-controls="universal-oraicle-search-panel"
        >
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded-lg bg-purple-100 dark:bg-purple-900/50">
              <Globe className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                Universal Search & LlamaIndex
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Multi-language keyword translation with RAG integration
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <span className="px-2 py-1 text-xs bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300 rounded-full">
              {config.targetLanguages.length} languages
            </span>
            {isExpanded ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </div>
        </button>

        {/* Expanded Content */}
        {isExpanded && (
          <div id="universal-oraicle-search-panel" className="mt-3 space-y-4">
            
            {/* Source Keywords */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Source Keywords (will be translated to all selected languages)
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Enter keyword (e.g., concert, event, news)"
                  className="flex-1 px-2 py-1 text-sm border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400"
                  disabled={disabled}
                />
                <button
                  type="button"
                  onClick={() => addKeyword(keywordInput)}
                  disabled={disabled || !keywordInput.trim()}
                  className="p-1.5 bg-purple-100 hover:bg-purple-200 disabled:bg-gray-100 dark:bg-purple-900/50 dark:hover:bg-purple-900/70 disabled:dark:bg-gray-800 text-purple-600 dark:text-purple-400 disabled:text-gray-400 rounded transition-colors"
                  title="Add keyword"
                  aria-label="Add keyword"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
              
              {/* Source Keywords Display */}
              {config.sourceKeywords.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    Source keywords ({config.sourceKeywords.length}):
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {config.sourceKeywords.map(keyword => (
                      <div
                        key={keyword}
                        className="inline-flex items-center bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-2 py-1 rounded border border-blue-200 dark:border-blue-800 text-xs"
                      >
                        <Search className="w-3 h-3 mr-1 text-blue-500" />
                        {keyword}
                        <button
                          type="button"
                          onClick={() => removeKeyword(keyword)}
                          className="ml-1 text-red-500 hover:text-red-700 transition-colors"
                          disabled={disabled}
                          title={`Remove keyword ${keyword}`}
                          aria-label={`Remove keyword ${keyword}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={clearAllKeywords}
                    disabled={disabled}
                    className="flex items-center px-2 py-1 bg-red-50 hover:bg-red-100 disabled:bg-gray-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 disabled:dark:bg-gray-800 text-red-700 dark:text-red-300 disabled:text-gray-400 rounded text-xs font-medium border border-red-200 dark:border-red-800 transition-colors"
                  >
                    <Trash2 className="w-3 h-3 mr-1" />
                    Clear All Keywords
                  </button>
                </div>
              )}
            </div>

            {/* Translation Options - Appears after keywords are added */}
            {showTranslationOptions && !config.translatedKeywords && (
              <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <div className="flex items-center space-x-2 mb-3">
                  <Zap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Translate Keywords to Multiple Languages
                  </h4>
                </div>
                
                <p className="text-xs text-gray-600 dark:text-gray-400 mb-4">
                  Choose how you want to translate your keywords for universal search capabilities:
                </p>

                {/* Translation Mode Selection */}
                <div className="space-y-3 mb-4">
                  <button
                    type="button"
                    onClick={() => handleTranslationModeSelect('all')}
                    disabled={disabled}
                    className={`w-full p-3 rounded-lg border-2 transition-all ${
                      translationMode === 'all'
                        ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                        : 'border-gray-200 dark:border-gray-600 hover:border-purple-300 dark:hover:border-purple-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Globe className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                        <div className="text-left">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            Translate to All Languages
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            {GOOGLE_TRANSLATE_LANGUAGES.length} languages available
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-medium text-gray-900 dark:text-white">
                          ${calculateTranslationCost(config.sourceKeywords, GOOGLE_TRANSLATE_LANGUAGES.map(lang => lang.code)).totalCost.toFixed(4)}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          One-time cost
                        </div>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTranslationModeSelect('selected')}
                    disabled={disabled}
                    className={`w-full p-3 rounded-lg border-2 transition-all ${
                      translationMode === 'selected'
                        ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                        : 'border-gray-200 dark:border-gray-600 hover:border-purple-300 dark:hover:border-purple-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Languages className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                        <div className="text-left">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            Choose Specific Languages
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            Select only the languages you need
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-medium text-gray-900 dark:text-white">
                          Custom cost
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Based on selection
                        </div>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTranslationModeSelect('none')}
                    disabled={disabled}
                    className={`w-full p-3 rounded-lg border-2 transition-all ${
                      translationMode === 'none'
                        ? 'border-gray-500 bg-gray-50 dark:bg-gray-800'
                        : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <X className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                        <div className="text-left">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            Skip Translation
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            Use keywords in source language only
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-medium text-gray-900 dark:text-white">
                          Free
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          No cost
                        </div>
                      </div>
                    </div>
                  </button>
                </div>

                {/* Cost Information */}
                {translationMode !== 'none' && (
                  <div className="p-3 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-600">
                    <div className="flex items-center space-x-2 mb-2">
                      <DollarSign className="w-4 h-4 text-green-600 dark:text-green-400" />
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        Translation Cost Estimate
                      </span>
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                      <div>Base Cost: ${currentCost.baseCost.toFixed(4)}</div>
                      <div>Markup ({MARKUP_PERCENTAGE}%): ${currentCost.markupCost.toFixed(4)}</div>
                      <div className="font-medium text-green-600 dark:text-green-400">
                        Total: ${currentCost.totalCost.toFixed(4)}
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                {translationMode !== 'none' && (
                  <div className="flex items-center justify-between mt-4">
                    <button
                      type="button"
                      onClick={() => setShowTranslationOptions(false)}
                      className="px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={translateKeywords}
                      disabled={disabled || isTranslating || config.targetLanguages.length === 0}
                      className="flex items-center px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                      {isTranslating ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Translating...
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4 mr-2" />
                          Translate Now
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Language Selection - Only show when 'selected' mode is chosen */}
            {translationMode === 'selected' && showLanguageSelector && (
              <div className="space-y-3 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                    Select Target Languages ({config.targetLanguages.length} selected)
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowLanguageSelector(false)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    title="Close language selector"
                    aria-label="Close language selector"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Quick Actions */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={selectAllLanguages}
                    disabled={disabled}
                    className="px-2 py-1 bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/30 text-green-700 dark:text-green-300 rounded text-xs font-medium border border-green-200 dark:border-green-800 transition-colors"
                  >
                    Select All ({GOOGLE_TRANSLATE_LANGUAGES.length})
                  </button>
                  <button
                    type="button"
                    onClick={clearAllLanguages}
                    disabled={disabled}
                    className="px-2 py-1 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 text-red-700 dark:text-red-300 rounded text-xs font-medium border border-red-200 dark:border-red-800 transition-colors"
                  >
                    Clear All
                  </button>
                </div>

                {/* Language Categories */}
                <div className="space-y-2">
                  <div className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    Quick Categories:
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {Object.keys(LANGUAGE_CATEGORIES).map(category => (
                      <button
                        key={category}
                        type="button"
                        onClick={() => selectCategoryLanguages(category)}
                        disabled={disabled}
                        className="px-2 py-1 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded text-xs font-medium border border-gray-200 dark:border-gray-600 transition-colors"
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Language List */}
                <div className="max-h-60 overflow-y-auto space-y-1">
                  {GOOGLE_TRANSLATE_LANGUAGES.map(language => (
                    <label
                      key={language.code}
                      className="flex items-center space-x-2 p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={config.targetLanguages.includes(language.code)}
                        onChange={() => toggleLanguage(language.code)}
                        disabled={disabled}
                        className="rounded border-gray-300 dark:border-gray-600 text-purple-600 focus:ring-purple-500"
                      />
                      <span className="text-xs text-gray-700 dark:text-gray-300">
                        {language.name} ({language.nativeName})
                      </span>
                    </label>
                  ))}
                </div>

                {/* Updated Cost Display */}
                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-blue-700 dark:text-blue-300">
                      Updated Cost: ${currentCost.totalCost.toFixed(4)}
                    </span>
                    <span className="text-xs text-blue-600 dark:text-blue-400">
                      {config.targetLanguages.length} languages
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Translation Results */}
            {config.translatedKeywords && (
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                <div className="flex items-center space-x-2 mb-2">
                  <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                  <h4 className="text-sm font-semibold text-green-700 dark:text-green-300">
                    Keywords Successfully Translated
                  </h4>
                </div>
                <div className="text-xs text-green-600 dark:text-green-400 space-y-1">
                  <div>Languages: {Object.keys(config.translatedKeywords.translations).length}</div>
                  <div>Keywords: {config.translatedKeywords.originalKeywords.length}</div>
                  <div>Last updated: {new Date(config.translatedKeywords.lastUpdated).toLocaleString()}</div>
                </div>
              </div>
            )}

            {/* LlamaIndex Integration */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                LlamaIndex RAG Integration
              </label>
              
              <div className="space-y-2">
                <Switch
                  checked={config.useLlamaIndex}
                  onChange={(value) => updateConfig({ useLlamaIndex: value })}
                  label={<span className="text-xs text-gray-700 dark:text-gray-300">Enable LlamaIndex knowledge base search</span>}
                  size="md"
                  ariaLabel="Toggle LlamaIndex knowledge base search"
                  disabled={disabled}
                />

                {config.useLlamaIndex && (
                  <div className="space-y-2 pl-6">
                    <div className="space-y-1">
                      <label className="block text-xs text-gray-600 dark:text-gray-400">
                        Similarity Threshold: {config.llamaIndexThreshold}
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={config.llamaIndexThreshold}
                        onChange={(e) => updateConfig({ llamaIndexThreshold: parseFloat(e.target.value) })}
                        className="w-full"
                        disabled={disabled}
                        title="Similarity threshold"
                        aria-label="Similarity threshold"
                      />
                    </div>

                    <Switch
                      checked={config.hybridSearch}
                      onChange={(value) => updateConfig({ hybridSearch: value })}
                      label={<span className="text-xs text-gray-700 dark:text-gray-300">Enable hybrid search (semantic + keyword)</span>}
                      size="md"
                      ariaLabel="Toggle hybrid search"
                      disabled={disabled}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Basic Search Settings */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Search API Settings
              </label>
              
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block text-xs text-gray-600 dark:text-gray-400">Results Count</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={config.count}
                    onChange={(e) => updateConfig({ count: parseInt(e.target.value) || 10 })}
                    className="w-full px-2 py-1 text-xs border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
                    disabled={disabled}
                    title="Results count"
                    placeholder="1-20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs text-gray-600 dark:text-gray-400">Safe Search</label>
                  <select
                    value={config.safesearch}
                    onChange={(e) => updateConfig({ safesearch: e.target.value as any })}
                    className="w-full px-2 py-1 text-xs border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
                    disabled={disabled}
                    title="Safe Search"
                  >
                    <option value="off">Off</option>
                    <option value="moderate">Moderate</option>
                    <option value="strict">Strict</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-2 border-t border-gray-200 dark:border-gray-600">
              <button
                type="button"
                onClick={resetToDefaults}
                disabled={disabled}
                className="flex items-center px-2 py-1 bg-gray-50 hover:bg-gray-100 disabled:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 disabled:dark:bg-gray-800 text-gray-700 dark:text-gray-300 disabled:text-gray-400 rounded text-xs font-medium border border-gray-200 dark:border-gray-600 transition-colors"
              >
                <Settings className="w-3 h-3 mr-1" />
                Reset to Defaults
              </button>
              <button
                type="button"
                onClick={() => setShowPresetModal(true)}
                disabled={disabled}
                className="flex items-center px-2 py-1 bg-purple-50 hover:bg-purple-100 disabled:bg-gray-100 dark:bg-purple-900/20 dark:hover:bg-purple-900/30 disabled:dark:bg-gray-800 text-purple-700 dark:text-purple-300 disabled:text-gray-400 rounded text-xs font-medium border border-purple-200 dark:border-purple-800 transition-colors"
              >
                <Save className="w-3 h-3 mr-1" />
                Save Preset
              </button>
            </div>

            {/* Saved Presets */}
            {Object.keys(getSavedPresets()).length > 0 && (
              <div key={`presets-${presetRefreshKey}`} className="pt-2 border-t border-gray-200 dark:border-gray-600">
                <h4 className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Saved Presets ({Object.keys(getSavedPresets()).length})
                </h4>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(getSavedPresets()).map(preset => {
                    const presetConfig = getSavedPresets()[preset];
                    const keywordCount = presetConfig?.sourceKeywords?.length || 0;
                    const languageCount = presetConfig?.targetLanguages?.length || 0;
                    
                    return (
                      <div 
                        key={`${preset}-${presetRefreshKey}`}
                        className="group relative inline-flex items-center bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 px-2 py-1 rounded border border-purple-200 dark:border-purple-800 text-xs hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
                      >
                        <Globe className="w-3 h-3 mr-1 text-purple-500 flex-shrink-0" />
                        <button
                          type="button"
                          onClick={() => loadPreset(preset)}
                          className="hover:text-purple-800 dark:hover:text-purple-200 transition-colors max-w-20 truncate"
                          disabled={disabled}
                          title={`${preset} - ${keywordCount} keywords, ${languageCount} languages`}
                        >
                          {preset}
                        </button>
                        <span className="mx-1 text-purple-400 text-xs">({keywordCount}k, {languageCount}l)</span>
                        <button
                          type="button"
                          onClick={() => deletePreset(preset)}
                          className="ml-1 text-red-500 hover:text-red-700 flex-shrink-0 transition-colors"
                          disabled={disabled}
                          title={`Delete preset "${preset}"`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                        
                        {/* Enhanced Tooltip */}
                        <div className="absolute bottom-full left-0 mb-2 px-3 py-2 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20 min-w-48 max-w-xs">
                          <div className="font-medium mb-1">{preset}</div>
                          <div className="space-y-1 text-xs">
                            <div>Keywords: {keywordCount}</div>
                            <div>Languages: {languageCount}</div>
                            {presetConfig?.sourceKeywords && (
                              <div className="mt-2">
                                <div className="font-medium mb-1">Keywords:</div>
                                <div className="text-gray-300 dark:text-gray-600">
                                  {presetConfig.sourceKeywords.slice(0, 3).join(', ')}
                                  {presetConfig.sourceKeywords.length > 3 && '...'}
                                </div>
                              </div>
                            )}
                          </div>
                          {/* Tooltip arrow */}
                          <div className="absolute top-full left-3 w-0 h-0 border-l-2 border-r-2 border-t-2 border-transparent border-t-gray-900 dark:border-t-gray-100"></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Preset Modal */}
      {showPresetModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 w-full max-w-sm p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Save Universal Search Preset
              </h3>
              <button
                onClick={() => setShowPresetModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                title="Close"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Preset Name
                </label>
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Enter a name for this preset"
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && presetName.trim()) {
                      savePreset();
                    }
                  }}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {config.targetLanguages.length} languages, {config.sourceKeywords.length} keywords
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowPresetModal(false)}
                    className="px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={savePreset}
                    disabled={!presetName.trim()}
                    className="px-3 py-2 text-sm bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white rounded"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UniversalOraicleSearchSelector; 