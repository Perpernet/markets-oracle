import React, { useState, useEffect } from 'react';
import { Globe, Languages, DollarSign, AlertCircle, CheckCircle, Loader2, Download, FileText, Copy, ChevronDown, ChevronUp } from 'lucide-react';
import { translateKeywordsToLanguages, TranslatedKeywords } from '../utils/keywordTranslationService';
import { GOOGLE_TRANSLATE_LANGUAGES, GoogleLanguage } from '../utils/googleTranslateLanguages';

interface KeywordTranslationPanelProps {
  keywords: string[];
  onTranslationComplete?: (translatedKeywords: TranslatedKeywords) => void;
  disabled?: boolean;
}

const KeywordTranslationPanel: React.FC<KeywordTranslationPanelProps> = ({
  keywords,
  onTranslationComplete,
  disabled = false
}) => {
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationResult, setTranslationResult] = useState<TranslatedKeywords | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [costEstimate, setCostEstimate] = useState<number>(0);
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [showTranslations, setShowTranslations] = useState(false);
  const [showImporter, setShowImporter] = useState(false);
  const [importText, setImportText] = useState('');

  // Calculate cost estimate when keywords or languages change
  useEffect(() => {
    if (keywords.length > 0 && selectedLanguages.length > 0) {
      const totalChars = keywords.join(' ').length;
      const costPerChar = 0.00002; // $20 per 1M characters
      const estimatedCost = totalChars * selectedLanguages.length * costPerChar;
      setCostEstimate(estimatedCost);
    } else {
      setCostEstimate(0);
    }
  }, [keywords, selectedLanguages]);

  const handleLanguageToggle = (languageCode: string) => {
    setSelectedLanguages(prev => 
      prev.includes(languageCode) 
        ? prev.filter(lang => lang !== languageCode)
        : [...prev, languageCode]
    );
  };

  const handleTranslate = async () => {
    if (keywords.length === 0 || selectedLanguages.length === 0) {
      setError('Please add keywords and select target languages');
      return;
    }

    setIsTranslating(true);
    setError(null);

    try {
      const result = await translateKeywordsToLanguages(keywords, selectedLanguages, 'en');
      
        if (result.success) {
        setTranslationResult(result.translatedKeywords);
        // expose for download/copy helpers
        if (typeof window !== 'undefined') {
          (window as any).__lastTranslationPanelState = { result: result.translatedKeywords };
        }
        onTranslationComplete?.(result.translatedKeywords);
      } else {
        setError(result.errors?.join(', ') || 'Translation failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Translation failed');
    } finally {
      setIsTranslating(false);
    }
  };

  const getLanguageName = (code: string): string => {
    const language = GOOGLE_TRANSLATE_LANGUAGES.find(lang => lang.code === code);
    return language ? language.name : code;
  };

  const getLanguageCategory = (code: string): string => {
    const language = GOOGLE_TRANSLATE_LANGUAGES.find(lang => lang.code === code);
    return language ? language.category : 'Other';
  };

  const groupedLanguages = GOOGLE_TRANSLATE_LANGUAGES.reduce((acc, lang) => {
    if (!acc[lang.category]) {
      acc[lang.category] = [];
    }
    acc[lang.category].push(lang);
    return acc;
  }, {} as Record<string, GoogleLanguage[]>);

  // Build a TranslatedKeywords object from simple map
  function buildTranslatedFromMap(map: Record<string, string[]>): TranslatedKeywords {
    const targetLanguages = Object.keys(map);
    const translations: TranslatedKeywords['translations'] = {};
    targetLanguages.forEach(code => {
      translations[code] = {
        keywords: Array.from(new Set((map[code] || []).map(s => String(s).trim()).filter(Boolean))),
        confidence: 1.0,
        timestamp: Date.now()
      };
    });
    const original = translations['en']?.keywords || Array.from(new Set(Object.values(translations).flatMap(t => t.keywords))).slice(0, 500);
    return {
      originalKeywords: original,
      translations,
      sourceLanguage: 'en',
      targetLanguages,
      lastUpdated: Date.now()
    };
  }

  function parseJSONInput(jsonStr: string): TranslatedKeywords | null {
    try {
      const obj = JSON.parse(jsonStr);
      if (obj && obj.translations) return obj as TranslatedKeywords;
      if (obj && typeof obj === 'object') return buildTranslatedFromMap(obj as Record<string, string[]>);
    } catch {}
    return null;
  }

  function parseCSVOrText(input: string): TranslatedKeywords | null {
    const map: Record<string, string[]> = {};
    const lines = input.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return null;
    const header = lines[0].toLowerCase();
    if (header.includes('language_code') && header.includes('keyword')) {
      for (let i = 1; i < lines.length; i++) {
        const row = lines[i];
        const parts = row.split(',');
        const code = (parts[0] || '').trim();
        const keyword = (parts[1] || '').trim().replace(/^"|"$/g, '');
        if (!code || !keyword) continue;
        map[code] = map[code] || [];
        map[code].push(keyword);
      }
      return buildTranslatedFromMap(map);
    }
    for (const line of lines) {
      const [code, rest] = line.split(':');
      if (!code || !rest) continue;
      const lang = code.trim();
      const kws = rest.split(/[,;]+/).map(s => s.trim()).filter(Boolean);
      if (kws.length === 0) continue;
      map[lang] = map[lang] || [];
      map[lang].push(...kws);
    }
    if (Object.keys(map).length === 0) return null;
    return buildTranslatedFromMap(map);
  }

  return (
    <div className="space-y-3">
      {/* Translation Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Globe className="w-4 h-4 text-blue-600" />
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Multilingual Translation
          </h4>
        </div>
        <button
          type="button"
          onClick={() => setShowLanguageSelector(!showLanguageSelector)}
          className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          disabled={disabled}
          /* dynamic aria-expanded can be flagged; omit */
          aria-controls="translation-language-selector"
          aria-label="Toggle language selector"
        >
          {showLanguageSelector ? 'Hide' : 'Show'} Languages
        </button>
      </div>

      {/* Language Selector */}
      {showLanguageSelector && (
        <div id="translation-language-selector" className="space-y-3 p-3 bg-gray-50 dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-600">
          <div className="text-xs text-gray-600 dark:text-gray-400">
            Select target languages for translation:
          </div>
          
          {Object.entries(groupedLanguages).map(([category, languages]) => (
            <div key={category} className="space-y-2">
              <h5 className="text-xs font-medium text-gray-700 dark:text-gray-300 capitalize">
                {category}
              </h5>
              <div className="flex flex-wrap gap-2">
                {languages.map(lang => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handleLanguageToggle(lang.code)}
                    disabled={disabled}
                    className={`px-2 py-1 text-xs rounded border transition-colors ${
                      selectedLanguages.includes(lang.code)
                        ? 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-700'
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600'
                    }`}
                    aria-label={`${selectedLanguages.includes(lang.code) ? 'Deselect' : 'Select'} language ${lang.name}`}
                  >
                    {lang.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cost Estimate */}
      {selectedLanguages.length > 0 && (
        <div className="flex items-center justify-between p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded border border-yellow-200 dark:border-yellow-800">
          <div className="flex items-center space-x-2">
            <DollarSign className="w-4 h-4 text-yellow-600" />
            <span className="text-xs text-yellow-800 dark:text-yellow-200">
              Estimated cost: ${costEstimate.toFixed(4)}
            </span>
          </div>
          <span className="text-xs text-yellow-600 dark:text-yellow-400">
            {selectedLanguages.length} language{selectedLanguages.length !== 1 ? 's' : ''}
          </span>
        </div>
      )}

      {/* Import existing translations */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="text-xs text-gray-600 dark:text-gray-400">Already have translations?</div>
          <button
            type="button"
            onClick={() => setShowImporter(!showImporter)}
            className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            disabled={disabled}
          >
            {showImporter ? 'Hide import' : 'Import JSON/CSV/Text'}
          </button>
        </div>
        {showImporter && (
          <div className="space-y-2 p-2 rounded border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-800">
            <div className="text-2xs text-gray-500 dark:text-gray-400">Paste JSON (our format or {'{ code: [keywords] }'}), CSV with headers language_code,keyword, or lines like "sr: koncert, dogadjaj".</div>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="w-full h-28 text-xs px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200"
              disabled={disabled}
              title="Paste translations JSON/CSV/Text"
              placeholder="language_code,keyword or { code: [keywords] }"
            />
            <div className="flex items-center gap-2">
              <input
                type="file"
                accept=".json,.csv,.txt"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const text = await file.text();
                  setImportText(text);
                }}
                className="text-xs"
                disabled={disabled}
                title="Upload translations JSON/CSV/Text"
              />
              <button
                type="button"
                onClick={() => {
                  const parsed = parseJSONInput(importText) || parseCSVOrText(importText);
                  if (!parsed) { setError('Failed to parse import. Check format.'); return; }
                  setError(null);
                  setTranslationResult(parsed);
                  if (typeof window !== 'undefined') (window as any).__lastTranslationPanelState = { result: parsed };
                  onTranslationComplete?.(parsed);
                }}
                className="px-2 py-1 text-xs rounded bg-blue-600 hover:bg-blue-700 text-white"
                disabled={disabled || !importText.trim()}
              >
                Import
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Translate Button */}
      {selectedLanguages.length > 0 && keywords.length > 0 && (
        <button
          type="button"
          onClick={handleTranslate}
          disabled={isTranslating || disabled}
          className="w-full flex items-center justify-center space-x-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded text-sm font-medium transition-colors"
        >
          {isTranslating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Translating...</span>
            </>
          ) : (
            <>
              <Languages className="w-4 h-4" />
              <span>Translate to {selectedLanguages.length} Language{selectedLanguages.length !== 1 ? 's' : ''}</span>
            </>
          )}
        </button>
      )}

      {/* Error Display */}
      {error && (
        <div className="flex items-center space-x-2 p-2 bg-red-50 dark:bg-red-900/20 rounded border border-red-200 dark:border-red-800">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <span className="text-xs text-red-800 dark:text-red-200">{error}</span>
        </div>
      )}

      {/* Success Display */}
      {translationResult && (
        <div className="space-y-2">
          <div className="flex items-center space-x-2 p-2 bg-green-50 dark:bg-green-900/20 rounded border border-green-200 dark:border-green-800">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span className="text-xs text-green-800 dark:text-green-200">
              Translation completed successfully!
            </span>
          </div>
          
          {/* Translation Summary */}
          <div className="text-xs text-gray-600 dark:text-gray-400">
            Translated {keywords.length} keyword{keywords.length !== 1 ? 's' : ''} to {selectedLanguages.length} language{selectedLanguages.length !== 1 ? 's' : ''}
          </div>

          {/* Download & View controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTranslations(!showTranslations)}
              className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              {showTranslations ? <ChevronUp className="w-3 h-3"/> : <ChevronDown className="w-3 h-3"/>}
              {showTranslations ? 'Hide translations' : 'View translations'}
            </button>
            <button
              type="button"
              onClick={() => handleDownload('json')}
              className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              <FileText className="w-3 h-3"/> JSON
            </button>
            <button
              type="button"
              onClick={() => handleDownload('csv')}
              className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              <Download className="w-3 h-3"/> CSV
            </button>
            <button
              type="button"
              onClick={handleCopyToClipboard}
              className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              <Copy className="w-3 h-3"/> Copy JSON
            </button>
          </div>

          {/* Translation list (collapsible) */}
          {showTranslations && (
            <div className="max-h-56 overflow-auto border border-gray-200 dark:border-gray-700 rounded p-2 bg-gray-50 dark:bg-gray-800/40 text-xs space-y-2">
              {Object.entries(translationResult.translations).sort(([a],[b]) => a.localeCompare(b)).map(([code, data]) => (
                <div key={code} className="">
                  <div className="font-medium text-gray-700 dark:text-gray-300">{getLanguageName(code)} <span className="text-gray-400">({code})</span> — {data.keywords.length} keywords</div>
                  <div className="text-gray-600 dark:text-gray-400 break-words">
                    {data.keywords.join(', ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Helpers for downloads & clipboard
function toCSV(translated: TranslatedKeywords): string {
  const rows: string[] = [];
  rows.push('language_code,language_name,keyword');
  for (const [code, data] of Object.entries(translated.translations)) {
    const langName = (GOOGLE_TRANSLATE_LANGUAGES.find(l => l.code === code)?.name || code).replace(/"/g, '""');
    for (const kw of data.keywords) {
      const safeKw = kw.replace(/"/g, '""');
      rows.push(`${code},"${langName}","${safeKw}"`);
    }
  }
  return rows.join('\n');
}


// Attach helpers in module scope
function downloadBlob(filename: string, mime: string, content: string) {
  if (typeof window === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function handleDownload(format: 'json' | 'csv') {
  const panel = (window as any).__lastTranslationPanelState as { result?: TranslatedKeywords } | undefined;
  const result = panel?.result;
  if (!result) return;
  if (format === 'json') {
    downloadBlob('translated_keywords.json', 'application/json', JSON.stringify(result, null, 2));
  } else {
    downloadBlob('translated_keywords.csv', 'text/csv', toCSV(result));
  }
}

async function handleCopyToClipboard() {
  const panel = (window as any).__lastTranslationPanelState as { result?: TranslatedKeywords } | undefined;
  const result = panel?.result;
  if (!result) return;
  await navigator.clipboard.writeText(JSON.stringify(result, null, 2));
}


export default KeywordTranslationPanel;
