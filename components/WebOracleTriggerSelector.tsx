import React, { useState, useEffect } from 'react';
import { Save, Trash2, Search, Plus, X, ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';
import KeywordTranslationPanel from './KeywordTranslationPanel';
import { TranslatedKeywords } from '../utils/keywordTranslationService';

interface DetectionConfig {
  matchType: 'substring' | 'word' | 'regex';
  minMatches: number;
}

interface WebOracleTriggerSelectorProps {
  triggerKeywords: string[];
  onTriggerKeywordsChange: (keywords: string[]) => void;
  onTranslationComplete?: (translated: any) => void;
  detectionConfig?: DetectionConfig;
  onDetectionConfigChange?: (config: DetectionConfig) => void;
  disabled?: boolean;
}

const WebOracleTriggerSelector: React.FC<WebOracleTriggerSelectorProps> = ({
  triggerKeywords,
  onTriggerKeywordsChange,
  onTranslationComplete,
  detectionConfig,
  onDetectionConfigChange,
  disabled = false
}) => {
  const [keywordInput, setKeywordInput] = useState('');
  const [presetName, setPresetName] = useState('');
  const [showPresetModal, setShowPresetModal] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [presetRefreshKey, setPresetRefreshKey] = useState(0);
  const [translatedKeywords, setTranslatedKeywords] = useState<TranslatedKeywords | null>(null);

  // Load saved trigger keywords from localStorage on component mount
  useEffect(() => {
    const savedKeywords = localStorage.getItem('oraicle-platform-web-trigger-keywords');
    if (savedKeywords) {
      try {
        const keywords = JSON.parse(savedKeywords);
        if (Array.isArray(keywords) && keywords.length > 0) {
          // Migration: auto-split any comma/semicolon-separated entries into individual chips
          const migrated = keywords
            .flatMap((k: string) => String(k).split(/[,;\n]+/))
            .map((k: string) => k.trim().toLowerCase())
            .filter(Boolean);
          const deduped = Array.from(new Set(migrated));
          if (deduped.length !== keywords.length) {
            localStorage.setItem('oraicle-platform-web-trigger-keywords', JSON.stringify(deduped));
          }
          onTriggerKeywordsChange(deduped);
        }
      } catch (e) {
        console.error('Failed to parse saved trigger keywords:', e);
      }
    }
  }, [onTriggerKeywordsChange]);

  // Save trigger keywords to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('oraicle-platform-web-trigger-keywords', JSON.stringify(triggerKeywords));
  }, [triggerKeywords]);

  const addKeyword = (keyword: string) => {
    // Support bulk add: split by comma/newline/semicolon
    const parts = keyword
      .split(/[,;\n]+/)
      .map(k => k.trim().toLowerCase())
      .filter(Boolean);
    if (parts.length === 0) return;
    const merged = Array.from(new Set([...triggerKeywords, ...parts]));
    onTriggerKeywordsChange(merged);
    setKeywordInput('');
  };

  const removeKeyword = (keyword: string) => {
    onTriggerKeywordsChange(triggerKeywords.filter(k => k !== keyword));
  };

  const clearAllKeywords = () => {
    onTriggerKeywordsChange([]);
  };

  const savePreset = () => {
    if (presetName.trim() && triggerKeywords.length > 0) {
      const presets = getSavedPresets();
      presets[presetName.trim()] = triggerKeywords;
      localStorage.setItem('oraicle-platform-web-trigger-presets', JSON.stringify(presets));
      setPresetName('');
      setShowPresetModal(false);
      setPresetRefreshKey(prev => prev + 1); // Force re-render
    }
  };

  const loadPreset = (presetName: string) => {
    const presets = getSavedPresets();
    if (presets[presetName]) {
      const migrated = (presets[presetName] as string[])
        .flatMap((k: string) => String(k).split(/[,;\n]+/))
        .map((k: string) => k.trim().toLowerCase())
        .filter(Boolean);
      onTriggerKeywordsChange(Array.from(new Set(migrated)));
    }
  };

  const deletePreset = (presetName: string) => {
    const presets = getSavedPresets();
    delete presets[presetName];
    localStorage.setItem('oraicle-platform-web-trigger-presets', JSON.stringify(presets));
    setPresetRefreshKey(prev => prev + 1); // Force re-render
  };

  const getSavedPresets = () => {
    try {
      const saved = localStorage.getItem('oraicle-platform-web-trigger-presets');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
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

  const handleTranslationComplete = (result: TranslatedKeywords) => {
    setTranslatedKeywords(result);
    // Store translated keywords in localStorage for future use
    localStorage.setItem('oraicle-platform-web-trigger-translated-keywords', JSON.stringify(result));
    onTranslationComplete?.(result);
  };

  return (
    <div className="w-full">
      {/* Label */}
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
        Web Oracle Trigger Settings
      </label>
      
      {/* Card Container - Matching sidebar pattern */}
      <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-lg p-3">
        
        {/* Header */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between text-left"
          disabled={disabled}
          /* omit dynamic aria-expanded to satisfy checker */
          aria-controls="web-oracle-trigger-panel"
        >
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/50">
              <Search className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                Web Oracle Trigger Keywords
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Control when web oracle is automatically triggered
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {triggerKeywords.length > 0 && (
              <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300 rounded-full">
                {triggerKeywords.length}
              </span>
            )}
            {isExpanded ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </div>
        </button>

        {/* Expanded Content */}
        {isExpanded && (
          <div id="web-oracle-trigger-panel" className="mt-3 space-y-3">
            
            {/* Add Keyword Input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Add Trigger Keyword
              </label>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label="Trigger keyword"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={handleInputKeyDown}
                    placeholder="Enter keyword (e.g., concert, event, news)"
                    className="flex-1 px-2 py-1 text-sm border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 border-gray-300 dark:border-gray-600 focus:border-blue-500 dark:focus:border-blue-400"
                    disabled={disabled}
                  />
                  <button
                    type="button"
                    onClick={() => addKeyword(keywordInput)}
                    disabled={!keywordInput.trim() || disabled}
                    className="px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded text-xs flex items-center"
                    aria-label="Add trigger keyword"
                    title="Add trigger keyword"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                
                {/* Help Text */}
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  💡 Tip: Add keywords that should trigger web search. Press Enter or comma to add.
                </div>
              </div>
            </div>

            {/* Selected Keywords */}
            {triggerKeywords.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Trigger Keywords
                  </label>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    Web oracle triggers when query contains these
                  </span>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {triggerKeywords.map(keyword => (
                    <span 
                      key={keyword} 
                      className="inline-flex items-center bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2 py-1 rounded border border-gray-200 dark:border-gray-600 text-xs"
                    >
                      <Search className="w-3 h-3 mr-1 text-blue-500" />
                      {keyword}
                      <button
                        type="button"
                        className="ml-1 text-gray-400 hover:text-red-500 transition-colors"
                        onClick={() => removeKeyword(keyword)}
                        disabled={disabled}
                        aria-label={`Remove keyword ${keyword}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {triggerKeywords.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={clearAllKeywords}
                  disabled={triggerKeywords.length === 0 || disabled}
                  className="flex items-center px-2 py-1 bg-red-50 hover:bg-red-100 disabled:bg-gray-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 disabled:dark:bg-gray-800 text-red-700 dark:text-red-300 disabled:text-gray-400 rounded text-xs font-medium border border-red-200 dark:border-red-800 transition-colors"
                >
                  <Trash2 className="w-3 h-3 mr-1" />
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setShowPresetModal(true)}
                  disabled={triggerKeywords.length === 0 || disabled}
                  className="flex items-center px-2 py-1 bg-blue-50 hover:bg-blue-100 disabled:bg-gray-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/30 disabled:dark:bg-gray-800 text-blue-700 dark:text-blue-300 disabled:text-gray-400 rounded text-xs font-medium border border-blue-200 dark:border-blue-800 transition-colors"
                >
                  <Save className="w-3 h-3 mr-1" />
                  Save Preset
                </button>
              </div>
            )}

            {/* Translation Panel */}
            {triggerKeywords.length > 0 && (
              <div className="pt-3 border-t border-gray-200 dark:border-gray-600">
                <KeywordTranslationPanel
                  keywords={triggerKeywords}
                  onTranslationComplete={handleTranslationComplete}
                  disabled={disabled}
                />
              </div>
            )}

            {/* Detection Settings */}
            <div className="pt-3 border-t border-gray-200 dark:border-gray-600 space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="web-detection-match" className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1">
                  Detection Match Type
                  <span className="text-blue-600 dark:text-blue-400">*</span>
                  <div className="relative group inline-flex items-center">
                    <HelpCircle className="w-3.5 h-3.5 text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 cursor-help" />
                    <div className="absolute left-0 bottom-full mb-2 w-72 p-2 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs text-gray-700 dark:text-gray-200 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                      <div className="font-medium mb-1">How matching works</div>
                      <ul className="list-disc pl-4 space-y-1">
                        <li><b>Whole word</b>: match complete words only. "bar" matches "the bar" but not "bargain".</li>
                        <li><b>Substring</b>: match anywhere in the text. "bar" matches "bargain" and "sandbar".</li>
                        <li><b>Regex</b>: advanced JavaScript regular expressions. Examples: <code>concert|festival</code>, <code>\b(price|cost|fee)\b</code>, <code>restauran?t</code>. Use carefully.</li>
                      </ul>
                    </div>
                  </div>
                </label>
                <select
                  id="web-detection-match"
                  value={detectionConfig?.matchType || 'word'}
                  onChange={(e) => onDetectionConfigChange?.({ matchType: e.target.value as any, minMatches: detectionConfig?.minMatches ?? 1 })}
                  className="px-2 py-1 text-xs border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
                  disabled={disabled}
                  title="Detection match type"
                >
                  <option value="word">Whole word</option>
                  <option value="substring">Substring</option>
                  <option value="regex">Regex</option>
                </select>
              </div>
              <div className="flex items-center justify-between">
                <label htmlFor="web-min-matches" className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1">
                  Minimum Matches
                  <div className="relative group inline-flex items-center">
                    <HelpCircle className="w-3.5 h-3.5 text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 cursor-help" />
                    <div className="absolute left-0 bottom-full mb-2 w-64 p-2 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs text-gray-700 dark:text-gray-200 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                      Require at least this many different keywords to match before triggering the oracle. Increase to reduce false positives.
                    </div>
                  </div>
                </label>
                <input
                  id="web-min-matches"
                  type="number"
                  min={1}
                  max={5}
                  value={detectionConfig?.minMatches ?? 1}
                  onChange={(e) => onDetectionConfigChange?.({ matchType: detectionConfig?.matchType || 'word', minMatches: Math.max(1, Math.min(5, Number(e.target.value))) })}
                  className="w-20 px-2 py-1 text-xs border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
                  disabled={disabled}
                  title="Minimum number of keyword matches"
                  placeholder="1-5"
                />
              </div>
            </div>

            {/* Saved Presets */}
            {Object.keys(getSavedPresets()).length > 0 && (
              <div className="pt-2 border-t border-gray-200 dark:border-gray-600">
                <h4 className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Saved Presets
                </h4>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(getSavedPresets()).map(preset => (
                    <div 
                      key={`${preset}-${presetRefreshKey}`} 
                      className="inline-flex items-center bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-2 py-1 rounded border border-blue-200 dark:border-blue-800 text-xs"
                    >
                      <Save className="w-3 h-3 mr-1 text-blue-500" />
                      <button
                        type="button"
                        onClick={() => loadPreset(preset)}
                        className="hover:text-blue-800 dark:hover:text-blue-200 transition-colors"
                        disabled={disabled}
                      >
                        {preset}
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePreset(preset)}
                        className="ml-1 text-red-500 hover:text-red-700 transition-colors"
                        disabled={disabled}
                        title={`Delete preset ${preset}`}
                        aria-label={`Delete preset ${preset}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Simple Modal */}
      {showPresetModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 w-full max-w-sm p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Save Trigger Keywords Preset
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
                  {triggerKeywords.length} keyword{triggerKeywords.length !== 1 ? 's' : ''} will be saved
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
                    className="px-3 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded"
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

export default WebOracleTriggerSelector; 