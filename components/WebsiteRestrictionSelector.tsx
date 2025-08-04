import React, { useState, useEffect } from 'react';
import { Save, Trash2, Globe, Settings } from 'lucide-react';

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
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-3 text-left bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        disabled={disabled}
      >
        <div className="flex items-center space-x-2">
          <Globe className="w-4 h-4 text-blue-500" />
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Website Restrictions
          </span>
          {selectedSites.length > 0 && (
            <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
              {selectedSites.length}
            </span>
          )}
        </div>
        <Settings className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
      </button>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="mt-2 p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg">
          <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
            Restrict web search to specific sites for more focused results
          </p>

          {/* Add Site Input */}
          <div className="flex items-center gap-2 mb-3">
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
              placeholder="Add site (e.g. example.com)"
              className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded dark:bg-gray-800 dark:text-white"
              disabled={disabled}
            />
            <button
              type="button"
              onClick={() => addSite(siteInput)}
              disabled={!siteInput.trim() || disabled}
              className="px-2 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600 disabled:bg-gray-400"
            >
              Add
            </button>
          </div>

          {/* Selected Sites */}
          {selectedSites.length > 0 && (
            <div className="mb-3">
              <div className="flex flex-wrap gap-2">
                {selectedSites.map(site => (
                  <span key={site} className="flex items-center bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                    {site}
                    <button
                      type="button"
                      className="ml-1 text-blue-600 hover:text-red-500"
                      onClick={() => removeSite(site)}
                      disabled={disabled}
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Only results from these sites will be shown
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={clearAllSites}
              className="px-2 py-1 bg-red-500 text-white rounded text-xs hover:bg-red-600 transition-colors"
              disabled={selectedSites.length === 0 || disabled}
            >
              <Trash2 className="w-3 h-3 mr-1" /> Clear All
            </button>
            <button
              type="button"
              onClick={() => setShowPresetModal(true)}
              className="px-2 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600 transition-colors"
              disabled={selectedSites.length === 0 || disabled}
            >
              <Save className="w-3 h-3 mr-1" /> Save Preset
            </button>
          </div>

          {/* Saved Presets */}
          {Object.keys(getSavedPresets()).length > 0 && (
            <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
              <h4 className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                Saved Presets:
              </h4>
              <div className="flex flex-wrap gap-1">
                {Object.keys(getSavedPresets()).map(preset => (
                  <div key={preset} className="flex items-center bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">
                    <button
                      type="button"
                      onClick={() => loadPreset(preset)}
                      className="hover:text-green-600"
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
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Preset Modal */}
      {showPresetModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 w-80">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Save Preset
            </h3>
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Enter preset name"
              className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded mb-3 dark:bg-gray-700 dark:text-white"
            />
            <div className="flex space-x-2">
              <button
                onClick={savePreset}
                disabled={!presetName.trim()}
                className="px-3 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
              >
                Save
              </button>
              <button
                onClick={() => setShowPresetModal(false)}
                className="px-3 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WebsiteRestrictionSelector; 