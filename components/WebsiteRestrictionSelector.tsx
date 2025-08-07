import React, { useState, useEffect } from 'react';
import { Save, Trash2, Globe, Plus, X, ChevronDown, ChevronUp } from 'lucide-react';

interface WebsiteRestrictionSelectorProps {
  selectedSites: string[];
  onSitesChange: (sites: string[]) => void;
  disabled?: boolean;
}

const WebsiteRestrictionSelector: React.FC<WebsiteRestrictionSelectorProps> = ({
  selectedSites,
  onSitesChange,
  disabled = false
}) => {
  const [siteInput, setSiteInput] = useState('');
  const [presetName, setPresetName] = useState('');
  const [showPresetModal, setShowPresetModal] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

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
  };

  const getSavedPresets = () => {
    try {
      const saved = localStorage.getItem('oraicle-platform-presets');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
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
          <div className="mt-3 space-y-3">
            
            {/* Add Site Input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Add Website
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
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
                  {selectedSites.map(site => (
                    <span 
                      key={site} 
                      className="inline-flex items-center bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2 py-1 rounded border border-gray-200 dark:border-gray-600 text-xs"
                    >
                      <Globe className="w-3 h-3 mr-1 text-blue-500" />
                      {site}
                      <button
                        type="button"
                        className="ml-1 text-gray-400 hover:text-red-500"
                        onClick={() => removeSite(site)}
                        disabled={disabled}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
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
                      className="inline-flex items-center bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 px-2 py-1 rounded border border-green-200 dark:border-green-800 text-xs"
                    >
                      <Save className="w-3 h-3 mr-1 text-green-500" />
                      <button
                        type="button"
                        onClick={() => loadPreset(preset)}
                        className="hover:text-green-800 dark:hover:text-green-200"
                        disabled={disabled}
                      >
                        {preset}
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePreset(preset)}
                        className="ml-1 text-red-500 hover:text-red-700"
                        disabled={disabled}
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
                Save Preset
              </h3>
              <button
                onClick={() => setShowPresetModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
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