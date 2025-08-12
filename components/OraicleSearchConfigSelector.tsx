import React, { useState, useEffect } from 'react';
import Switch from './ui/Switch';
import { Save, Trash2, Search, Plus, X, ChevronDown, ChevronUp, Settings, Globe } from 'lucide-react';

interface OraicleSearchConfig {
  count: number;
  offset: number;
  safesearch: 'off' | 'moderate' | 'strict';
  search_lang: string;
  country: string;
  result_filter: 'web' | 'news' | 'discussions' | 'all';
  text_decorations: boolean;
  spellcheck: boolean;
  freshness?: string;
}

interface OraicleSearchConfigSelectorProps {
  config: OraicleSearchConfig;
  onConfigChange: (config: OraicleSearchConfig) => void;
  disabled?: boolean;
}

const OraicleSearchConfigSelector: React.FC<OraicleSearchConfigSelectorProps> = ({
  config,
  onConfigChange,
  disabled = false
}) => {
  const [presetName, setPresetName] = useState('');
  const [showPresetModal, setShowPresetModal] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);



  // Load saved config from localStorage on component mount
  useEffect(() => {
    const savedConfig = localStorage.getItem('oraicle-platform-oraicle-search-config');
    if (savedConfig) {
      try {
        const parsedConfig = JSON.parse(savedConfig);
        onConfigChange(parsedConfig);
      } catch (e) {
        console.error('Failed to parse saved Oraicle Search config:', e);
      }
    }
  }, [onConfigChange]);

  // Save config to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('oraicle-platform-oraicle-search-config', JSON.stringify(config));
  }, [config]);

  const updateConfig = (updates: Partial<OraicleSearchConfig>) => {
    onConfigChange({ ...config, ...updates });
  };



  const resetToDefaults = () => {
    const defaultConfig: OraicleSearchConfig = {
      count: 10,
      offset: 0,
      safesearch: 'moderate',
      search_lang: 'en',
      country: 'us',
      result_filter: 'web',
      text_decorations: true,
      spellcheck: true
    };
    onConfigChange(defaultConfig);
  };

  const savePreset = () => {
    if (presetName.trim()) {
      const presets = getSavedPresets();
      presets[presetName.trim()] = config;
      localStorage.setItem('oraicle-platform-oraicle-search-presets', JSON.stringify(presets));
      setPresetName('');
      setShowPresetModal(false);
    }
  };

  const loadPreset = (presetName: string) => {
    const presets = getSavedPresets();
    if (presets[presetName]) {
      onConfigChange(presets[presetName]);
    }
  };

  const deletePreset = (presetName: string) => {
    const presets = getSavedPresets();
    delete presets[presetName];
    localStorage.setItem('oraicle-platform-oraicle-search-presets', JSON.stringify(presets));
  };

  const getSavedPresets = () => {
    try {
      const saved = localStorage.getItem('oraicle-platform-oraicle-search-presets');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  };



  return (
    <div className="w-full">
      {/* Label */}
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
        Oraicle Search Configuration
      </label>
      
      {/* Card Container */}
      <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-lg p-3">
        
        {/* Header */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between text-left"
          disabled={disabled}
          aria-controls="oraicle-search-config-panel"
        >
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded-lg bg-purple-100 dark:bg-purple-900/50">
              <Globe className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                Oraicle Search API Settings
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Fine-tune web search behavior for your AI agent
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <span className="px-2 py-1 text-xs bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300 rounded-full">
              8 settings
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
          <div id="oraicle-search-config-panel" className="mt-3 space-y-4">
            

            
            {/* Results Count */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Results Count
              </label>
              <input
                type="number"
                min="1"
                max="20"
                value={config.count}
                onChange={(e) => updateConfig({ count: parseInt(e.target.value) || 10 })}
                className="w-full px-2 py-1 text-sm border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400"
                disabled={disabled}
                title="Results count"
                placeholder="1-20"
              />
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Number of search results to return (1-20)
              </div>
            </div>

            {/* Offset */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Offset
              </label>
              <input
                type="number"
                min="0"
                value={config.offset}
                onChange={(e) => updateConfig({ offset: parseInt(e.target.value) || 0 })}
                className="w-full px-2 py-1 text-sm border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400"
                disabled={disabled}
                title="Offset"
                placeholder="0"
              />
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Number of results to skip (for pagination)
              </div>
            </div>

            {/* Safe Search */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Safe Search
              </label>
              <select
                value={config.safesearch}
                onChange={(e) => updateConfig({ safesearch: e.target.value as any })}
                className="w-full px-2 py-1 text-sm border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400"
                disabled={disabled}
                title="Safe Search"
              >
                <option value="off">Off</option>
                <option value="moderate">Moderate</option>
                <option value="strict">Strict</option>
              </select>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Content filtering level
              </div>
            </div>

            {/* Search Language */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Search Language
              </label>
              <select
                value={config.search_lang}
                onChange={(e) => updateConfig({ search_lang: e.target.value })}
                className="w-full px-2 py-1 text-sm border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400"
                disabled={disabled}
                title="Search language"
              >
                <option value="en">English</option>
                <option value="es">Spanish</option>
                <option value="fr">French</option>
                <option value="de">German</option>
                <option value="it">Italian</option>
                <option value="pt">Portuguese</option>
                <option value="ru">Russian</option>
                <option value="ja">Japanese</option>
                <option value="ko">Korean</option>
                <option value="zh">Chinese</option>
                <option value="ar">Arabic</option>
                <option value="sr">Serbian</option>
                <option value="hr">Croatian</option>
                <option value="bs">Bosnian</option>
                <option value="cnr">Montenegrin</option>
                <option value="sl">Slovenian</option>
                <option value="mk">Macedonian</option>
              </select>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Language for search results
              </div>
            </div>

            {/* Country */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Country
              </label>
              <select
                value={config.country}
                onChange={(e) => updateConfig({ country: e.target.value })}
                className="w-full px-2 py-1 text-sm border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400"
                disabled={disabled}
                title="Country"
              >
                <option value="us">United States</option>
                <option value="gb">United Kingdom</option>
                <option value="ca">Canada</option>
                <option value="au">Australia</option>
                <option value="de">Germany</option>
                <option value="fr">France</option>
                <option value="es">Spain</option>
                <option value="it">Italy</option>
                <option value="jp">Japan</option>
                <option value="kr">South Korea</option>
                <option value="cn">China</option>
                <option value="in">India</option>
                <option value="br">Brazil</option>
                <option value="mx">Mexico</option>
                <option value="rs">Serbia</option>
                <option value="hr">Croatia</option>
                <option value="ba">Bosnia & Herzegovina</option>
                <option value="me">Montenegro</option>
                <option value="si">Slovenia</option>
                <option value="mk">North Macedonia</option>
              </select>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Regional search preferences
              </div>
            </div>

            {/* Result Filter */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Result Filter
              </label>
              <select
                value={config.result_filter}
                onChange={(e) => updateConfig({ result_filter: e.target.value as any })}
                className="w-full px-2 py-1 text-sm border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400"
                disabled={disabled}
                title="Result filter"
              >
                <option value="web">Web Results</option>
                <option value="news">News Results</option>
                <option value="discussions">Discussions</option>
                <option value="all">All Results</option>
              </select>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Type of results to include
              </div>
            </div>

            {/* Text Decorations */}
            <div className="space-y-1.5">
              <Switch
                checked={config.text_decorations}
                onChange={(value) => updateConfig({ text_decorations: value })}
                label={<span className="text-xs font-medium text-gray-700 dark:text-gray-300">Text Decorations</span>}
                className=""
                size="md"
                ariaLabel="Toggle text decorations"
                disabled={disabled}
              />
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Include rich snippets and formatting
              </div>
            </div>

            {/* Spellcheck */}
            <div className="space-y-1.5">
              <Switch
                checked={config.spellcheck}
                onChange={(value) => updateConfig({ spellcheck: value })}
                label={<span className="text-xs font-medium text-gray-700 dark:text-gray-300">Spellcheck</span>}
                className=""
                size="md"
                ariaLabel="Toggle spellcheck"
                disabled={disabled}
              />
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Enable query correction and suggestions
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
              <div className="pt-2 border-t border-gray-200 dark:border-gray-600">
                <h4 className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Saved Presets
                </h4>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(getSavedPresets()).map(preset => (
                    <div 
                      key={preset} 
                      className="inline-flex items-center bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 px-2 py-1 rounded border border-purple-200 dark:border-purple-800 text-xs"
                    >
                      <Globe className="w-3 h-3 mr-1 text-purple-500" />
                      <button
                        type="button"
                        onClick={() => loadPreset(preset)}
                        className="hover:text-purple-800 dark:hover:text-purple-200 transition-colors"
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

      {/* Preset Modal */}
      {showPresetModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 w-full max-w-sm p-4">
                         <div className="flex items-center justify-between mb-4">
               <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                 Save Oraicle Search Config Preset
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
                  {Object.keys(config).length} settings will be saved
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

export default OraicleSearchConfigSelector; 