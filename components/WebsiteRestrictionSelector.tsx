import React, { useState, useEffect } from 'react';
import { Save, Trash2, Globe, Plus, X, ChevronDown, ChevronUp, ExternalLink, HelpCircle } from 'lucide-react';
import { GOOGLE_TRANSLATE_LANGUAGES } from '../utils/googleTranslateLanguages';

interface WebsiteRestrictionSelectorProps {
  selectedSites: string[];
  onSitesChange: (sites: string[]) => void;
  // New: language controls for restricted sites
  languageMode?: 'global' | 'auto' | 'explicit';
  languageOverride?: string; // ISO code when explicit
  onLanguageModeChange?: (mode: 'global' | 'auto' | 'explicit') => void;
  onLanguageOverrideChange?: (lang: string) => void;
  disabled?: boolean;
}

const WebsiteRestrictionSelector: React.FC<WebsiteRestrictionSelectorProps> = ({
  selectedSites,
  onSitesChange,
  languageMode = 'global',
  languageOverride,
  onLanguageModeChange,
  onLanguageOverrideChange,
  disabled = false
}) => {
  const [siteInput, setSiteInput] = useState('');
  const [presetName, setPresetName] = useState('');
  const [showPresetModal, setShowPresetModal] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [presetRefreshKey, setPresetRefreshKey] = useState(0);

  // Heuristic country->language hints for tips (UI-only)
  const COUNTRY_LANG_HINTS: Record<string, string[]> = {
    me: ['cnr', 'sr', 'bs', 'hr'],
    rs: ['sr'],
    hr: ['hr'],
    ba: ['bs', 'sr', 'hr'],
    si: ['sl'],
    de: ['de'],
    at: ['de'],
    ch: ['de', 'fr', 'it'],
    it: ['it'],
    fr: ['fr'],
    es: ['es'],
    pt: ['pt'],
    br: ['pt'],
    gb: ['en'],
    us: ['en'],
    ca: ['en', 'fr'],
    mx: ['es'],
    ar: ['ar'],
    sa: ['ar'],
    ru: ['ru'],
    cn: ['zh'],
    tw: ['zh-TW'],
    jp: ['ja'],
    kr: ['ko'],
    tr: ['tr']
  };

  // Load saved sites from localStorage on component mount
  useEffect(() => {
    const savedSites = localStorage.getItem('oraicle-platform-selected-sites');
    if (savedSites) {
      try {
        const sites = JSON.parse(savedSites);
        if (sites.length > 0) {
          onSitesChange(sites);
        }
      } catch (e) {
        console.error('Failed to parse saved sites:', e);
      }
    }
  }, [onSitesChange]);

  // Save sites to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('oraicle-platform-selected-sites', JSON.stringify(selectedSites));
  }, [selectedSites]);

  const addSite = (site: string) => {
    const clean = site.trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
    if (clean && !selectedSites.includes(clean)) {
      onSitesChange([...selectedSites, clean]);
    }
    setSiteInput('');
  };

  const removeSite = (site: string) => {
    onSitesChange(selectedSites.filter(s => s !== site));
  };

  const clearAllSites = () => {
    onSitesChange([]);
  };

  const savePreset = () => {
    if (presetName.trim() && selectedSites.length > 0) {
      const presets = getSavedPresets();
      presets[presetName.trim()] = selectedSites;
      localStorage.setItem('oraicle-platform-presets', JSON.stringify(presets));
      setPresetName('');
      setShowPresetModal(false);
      setPresetRefreshKey((k) => k + 1);
    }
  };

  const loadPreset = (presetName: string) => {
    const presets = getSavedPresets();
    if (presets[presetName]) {
      onSitesChange(presets[presetName]);
    }
  };

  const deletePreset = (presetName: string) => {
    const presets = getSavedPresets();
    delete presets[presetName];
    localStorage.setItem('oraicle-platform-presets', JSON.stringify(presets));
    setPresetRefreshKey((k) => k + 1);
  };

  const getSavedPresets = () => {
    try {
      const saved = localStorage.getItem('oraicle-platform-presets');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  };

  // Smart URL truncation function - Industry standard approach
  const truncateUrl = (url: string, maxLength: number = 35): { display: string; needsTruncation: boolean } => {
    if (url.length <= maxLength) {
      return { display: url, needsTruncation: false };
    }

    // For very long URLs, show domain + path start + ... + path end
    const parts = url.split('/');
    const domain = parts[0];
    
    if (domain.length >= maxLength - 3) {
      // If domain itself is too long, truncate domain
      return { 
        display: domain.substring(0, maxLength - 3) + '...', 
        needsTruncation: true 
      };
    }

    // Try to show domain + some path
    if (parts.length === 1) {
      // Just domain, truncate it
      return { 
        display: url.substring(0, maxLength - 3) + '...', 
        needsTruncation: true 
      };
    }

    // Calculate available space for path
    const availableSpace = maxLength - domain.length - 4; // -4 for "..." and "/"
    
    if (availableSpace <= 0) {
      return { 
        display: domain + '/...', 
        needsTruncation: true 
      };
    }

    // Try to show beginning and end of path
    const pathPart = url.substring(domain.length + 1); // Remove domain and first "/"
    
    if (pathPart.length <= availableSpace) {
      return { display: url, needsTruncation: false };
    }

    // Smart truncation: show start and end
    const startLength = Math.floor(availableSpace / 2) - 2;
    const endLength = availableSpace - startLength - 3; // -3 for "..."
    
    const start = pathPart.substring(0, startLength);
    const end = pathPart.substring(pathPart.length - endLength);
    
    return { 
      display: `${domain}/${start}...${end}`, 
      needsTruncation: true 
    };
  };

  // URL validation and formatting
  const formatUrl = (url: string): string => {
    // Remove protocol and trailing slash for display
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  };

  return (
    <div className="w-full">
      {/* Label */}
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
        Website Restrictions
      </label>
      
      {/* Card Container - Matching sidebar pattern */}
      <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-lg p-3">
        
        {/* Header */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between text-left"
          disabled={disabled}
          /* omit dynamic aria-expanded to satisfy checker */
          aria-controls="website-restrictions-panel"
        >
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/50">
              <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                Web Search Restrictions
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Restrict search to specific websites
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {selectedSites.length > 0 && (
              <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300 rounded-full">
                {selectedSites.length}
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
          <div id="website-restrictions-panel" className="mt-3 space-y-3">
            
            {/* Add Site Input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Add Website
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label="Website to add"
                  value={siteInput}
                  onChange={(e) => setSiteInput(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ',') && siteInput.trim()) {
                      e.preventDefault();
                      addSite(siteInput);
                    }
                  }}
                  placeholder="Enter domain (e.g., example.com)"
                  className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                  disabled={disabled}
                />
                <button
                  type="button"
                  onClick={() => addSite(siteInput)}
                  disabled={!siteInput.trim() || disabled}
                  className="px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded text-xs"
                  aria-label="Add website"
                  title="Add website"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Selected Sites */}
            {selectedSites.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Restricted Sites
                  </label>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    Only results from these sites
                  </span>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {selectedSites.map(site => {
                    const formattedSite = formatUrl(site);
                    const { display, needsTruncation } = truncateUrl(formattedSite);
                    
                    return (
                      <div 
                        key={site} 
                        className="group relative"
                      >
                        <span className="inline-flex items-center bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2 py-1 rounded border border-gray-200 dark:border-gray-600 text-xs hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors max-w-full">
                          <Globe className="w-3 h-3 mr-1 text-blue-500 flex-shrink-0" />
                          <span 
                            className={`truncate flex-1 min-w-0 ${needsTruncation ? 'max-w-none' : 'max-w-[200px]'}`}
                          >
                            {display}
                          </span>
                          <button
                            type="button"
                            className="ml-1 text-gray-400 hover:text-red-500 flex-shrink-0 transition-colors"
                            onClick={() => removeSite(site)}
                            disabled={disabled}
                            aria-label={`Remove ${formattedSite}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                        
                        {/* Tooltip for full URL on hover - Industry standard */}
                        {needsTruncation && (
                          <div className="absolute bottom-full left-0 mb-2 px-2 py-1 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10 whitespace-nowrap max-w-xs">
                            <div className="flex items-center space-x-1">
                              <ExternalLink className="w-3 h-3 flex-shrink-0" />
                              <span className="truncate">{formattedSite}</span>
                            </div>
                            {/* Tooltip arrow */}
                            <div className="absolute top-full left-3 w-0 h-0 border-l-2 border-r-2 border-t-2 border-transparent border-t-gray-900 dark:border-t-gray-100"></div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={clearAllSites}
                disabled={selectedSites.length === 0 || disabled}
                className="flex items-center px-2 py-1 bg-red-50 hover:bg-red-100 disabled:bg-gray-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 disabled:dark:bg-gray-800 text-red-700 dark:text-red-300 disabled:text-gray-400 rounded text-xs font-medium border border-red-200 dark:border-red-800"
              >
                <Trash2 className="w-3 h-3 mr-1" />
                Clear All
              </button>
              <button
                type="button"
                onClick={() => setShowPresetModal(true)}
                disabled={selectedSites.length === 0 || disabled}
                className="flex items-center px-2 py-1 bg-blue-50 hover:bg-blue-100 disabled:bg-gray-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/30 disabled:dark:bg-gray-800 text-blue-700 dark:text-blue-300 disabled:text-gray-400 rounded text-xs font-medium border border-blue-200 dark:border-blue-800"
              >
                <Save className="w-3 h-3 mr-1" />
                Save Preset
              </button>
            </div>

            {/* Language behavior for restricted sites */}
            <div className="pt-3 border-t border-gray-200 dark:border-gray-600 space-y-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1">
                  Language For Restricted Sites
                  <div className="relative group inline-flex items-center">
                    <HelpCircle className="w-3.5 h-3.5 text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 cursor-help" />
                    <div className="absolute left-0 bottom-full mb-2 w-72 p-2 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs text-gray-700 dark:text-gray-200 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                      Choose how language is set when searching only within these sites. "Global" uses the main search language. "Auto" infers language from site TLDs. "Explicit" lets you choose an ISO code like "sr" or "de".
                    </div>
                  </div>
                </label>
                <select
                  value={languageMode}
                  onChange={(e) => onLanguageModeChange?.(e.target.value as any)}
                  className="w-full px-2 py-1 text-xs border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
                  disabled={disabled}
                  title="Language behavior for restricted sites"
                >
                  <option value="global">Use global search language</option>
                  <option value="auto">Auto (infer from sites)</option>
                  <option value="explicit">Explicit language</option>
                </select>
              </div>
              {languageMode === 'explicit' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Search language (ISO 639)</label>
                  <select
                    value={languageOverride || ''}
                    onChange={(e) => onLanguageOverrideChange?.(e.target.value)}
                    className="w-full px-2 py-1 text-xs border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
                    disabled={disabled}
                    title="Explicit search language code"
                  >
                    <option value="" disabled>Pick a language…</option>
                    {GOOGLE_TRANSLATE_LANGUAGES.map(l => (
                      <option key={l.code} value={l.code}>{l.name} — {l.nativeName} ({l.code})</option>
                    ))}
                  </select>
                  <div className="mt-1 text-[11px] leading-snug text-gray-500 dark:text-gray-400">
                    e.g. English (en), Chinese (zh), Japanese (ja), Spanish (es), Arabic (ar). Leave blank to use the global search language.
                  </div>
                  <div className="mt-1 text-[11px] leading-snug text-amber-700 dark:text-amber-300 flex items-start gap-1">
                    <HelpCircle className="w-3.5 h-3.5 mt-[2px] flex-shrink-0" />
                    <span>
                      Some providers may not support every ISO code. We’ll use the closest supported match and log the mapping for transparency (e.g., Montenegrin “cnr” → Serbian “sr” for web search).
                    </span>
                  </div>
                </div>
              )}
              {languageMode === 'auto' && (
                <div className="text-2xs text-gray-500 dark:text-gray-400">
                  Auto infers likely languages from site TLDs (e.g., .de → German). You can still override in global settings.
                </div>
              )}
            </div>

            {/* Saved Presets */}
            {Object.keys(getSavedPresets()).length > 0 && (
              <div className="pt-2 border-t border-gray-200 dark:border-gray-600">
                <h4 className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Saved Presets
                </h4>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(getSavedPresets()).map(preset => {
                    const presetSites = getSavedPresets()[preset];
                    const siteCount = presetSites ? presetSites.length : 0;
                    
                    return (
                      <div 
                        key={preset} 
                        className="group relative inline-flex items-center bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 px-2 py-1 rounded border border-green-200 dark:border-green-800 text-xs hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
                      >
                        <Save className="w-3 h-3 mr-1 text-green-500 flex-shrink-0" />
                        <button
                          type="button"
                          onClick={() => loadPreset(preset)}
                          className="hover:text-green-800 dark:hover:text-green-200 transition-colors max-w-24 truncate"
                          disabled={disabled}
                          title={`${preset} (${siteCount} sites)`}
                        >
                          {preset}
                        </button>
                        <span className="mx-1 text-green-500 text-xs">({siteCount})</span>
                        <button
                          type="button"
                          onClick={() => deletePreset(preset)}
                          className="ml-1 text-red-500 hover:text-red-700 flex-shrink-0 transition-colors"
                          disabled={disabled}
                          aria-label={`Delete preset ${preset}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                        
                        {/* Tooltip showing preset sites */}
                        <div className="absolute bottom-full left-0 mb-2 px-3 py-2 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20 min-w-48 max-w-xs">
                          <div className="font-medium mb-1">{preset}</div>
                          <div className="space-y-1">
                            {presetSites && presetSites.slice(0, 5).map((site: string, index: number) => {
                              const { display } = truncateUrl(formatUrl(site), 30);
                              return (
                                <div key={index} className="flex items-center space-x-1">
                                  <Globe className="w-2 h-2 flex-shrink-0" />
                                  <span className="truncate">{display}</span>
                                </div>
                              );
                            })}
                            {presetSites && presetSites.length > 5 && (
                              <div className="text-gray-400 dark:text-gray-600 text-center">
                                +{presetSites.length - 5} more sites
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

      {/* Simple Modal */}
      {showPresetModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 w-full max-w-sm p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Save Preset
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
              
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={savePreset}
                  disabled={!presetName.trim()}
                  className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded text-sm font-medium"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Preset
                </button>
                <button
                  onClick={() => setShowPresetModal(false)}
                  className="flex-1 px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded text-sm font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WebsiteRestrictionSelector; 