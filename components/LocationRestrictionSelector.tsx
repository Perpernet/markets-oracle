import React, { useState, useEffect } from 'react';
import { Save, Trash2, MapPin, Plus, X, ChevronDown, ChevronUp, AlertCircle, CheckCircle } from 'lucide-react';

interface LocationRestrictionSelectorProps {
  selectedLocations: string[];
  onLocationsChange: (locations: string[]) => void;
  disabled?: boolean;
}

const LocationRestrictionSelector: React.FC<LocationRestrictionSelectorProps> = ({
  selectedLocations,
  onLocationsChange,
  disabled = false
}) => {
  const [locationInput, setLocationInput] = useState('');
  const [presetName, setPresetName] = useState('');
  const [showPresetModal, setShowPresetModal] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [inputError, setInputError] = useState('');
  const [isValidating, setIsValidating] = useState(false);

  // Load saved locations from localStorage on component mount
  useEffect(() => {
    const savedLocations = localStorage.getItem('oraicle-platform-selected-locations');
    if (savedLocations) {
      try {
        const locations = JSON.parse(savedLocations);
        if (locations.length > 0) {
          onLocationsChange(locations);
        }
      } catch (e) {
        console.error('Failed to parse saved locations:', e);
      }
    }
  }, [onLocationsChange]);

  // Save locations to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('oraicle-platform-selected-locations', JSON.stringify(selectedLocations));
  }, [selectedLocations]);

  // Validate location format
  const validateLocation = (location: string): boolean => {
    const trimmed = location.trim();
    if (!trimmed) return false;
    
    // Basic validation: should have at least 2 characters and contain letters
    if (trimmed.length < 2) return false;
    if (!/[a-zA-Z]/.test(trimmed)) return false;
    
    // Check for common location patterns
    const hasComma = trimmed.includes(',');
    const hasSpace = trimmed.includes(' ');
    
    // Valid patterns: "City, Country", "City State", "City"
    if (hasComma) {
      const parts = trimmed.split(',').map(p => p.trim());
      if (parts.length !== 2 || parts[0].length < 2 || parts[1].length < 2) return false;
    }
    
    return true;
  };

  const addLocation = async (location: string) => {
    const clean = location.trim();
    
    // Clear previous errors
    setInputError('');
    
    if (!clean) {
      setInputError('Please enter a location');
      return;
    }
    
    if (!validateLocation(clean)) {
      setInputError('Please enter a valid location (e.g., "Bar, Montenegro" or "New York")');
      return;
    }
    
    if (selectedLocations.includes(clean)) {
      setInputError('This location is already added');
      return;
    }
    
    // Optional: Test if location is valid with WeatherAPI (if API key is available)
    if (process.env.NEXT_PUBLIC_WEATHER_API_KEY) {
      setIsValidating(true);
      try {
        const testResponse = await fetch('/api/oracles/weather', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `Test location: ${clean}`,
            locationRestrictions: [clean]
          })
        });
        
        if (!testResponse.ok) {
          setInputError('Location not found. Please check the spelling or try a different location.');
          setIsValidating(false);
          return;
        }
      } catch (error) {
        // If validation fails, still allow the location (might be network issue)
        console.warn('Location validation failed:', error);
      }
      setIsValidating(false);
    }
    
    onLocationsChange([...selectedLocations, clean]);
    setLocationInput('');
    setInputError('');
  };

  const removeLocation = (location: string) => {
    onLocationsChange(selectedLocations.filter(l => l !== location));
  };

  const clearAllLocations = () => {
    onLocationsChange([]);
  };

  const savePreset = () => {
    if (presetName.trim() && selectedLocations.length > 0) {
      const presets = getSavedPresets();
      presets[presetName.trim()] = selectedLocations;
      localStorage.setItem('oraicle-platform-location-presets', JSON.stringify(presets));
      setPresetName('');
      setShowPresetModal(false);
    }
  };

  const loadPreset = (presetName: string) => {
    const presets = getSavedPresets();
    if (presets[presetName]) {
      onLocationsChange(presets[presetName]);
    }
  };

  const deletePreset = (presetName: string) => {
    console.log('🗑️ Attempting to delete preset:', presetName);
    const presets = getSavedPresets();
    console.log('🗑️ Current presets before deletion:', presets);
    delete presets[presetName];
    console.log('🗑️ Presets after deletion:', presets);
    localStorage.setItem('oraicle-platform-location-presets', JSON.stringify(presets));
    console.log('🗑️ Preset deleted successfully');
  };

  const getSavedPresets = () => {
    try {
      const saved = localStorage.getItem('oraicle-platform-location-presets');
      const presets = saved ? JSON.parse(saved) : {};
      console.log('📋 Retrieved presets from localStorage:', presets);
      return presets;
    } catch (e) {
      console.error('❌ Error parsing presets:', e);
      return {};
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && locationInput.trim()) {
      e.preventDefault();
      addLocation(locationInput);
    } else if (e.key === ',') {
      e.preventDefault();
      if (locationInput.trim()) {
        addLocation(locationInput);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocationInput(e.target.value);
    // Clear error when user starts typing
    if (inputError) {
      setInputError('');
    }
  };

  return (
    <div className="w-full">
      {/* Label */}
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
        Location Restrictions
      </label>
      
      {/* Card Container - Matching sidebar pattern */}
      <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-lg p-3">
        
        {/* Header */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between text-left"
          disabled={disabled}
        >
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded-lg bg-green-100 dark:bg-green-900/50">
              <MapPin className="w-4 h-4 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                Weather Location Restrictions
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Restrict weather queries to specific locations
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {selectedLocations.length > 0 && (
              <span className="px-2 py-1 text-xs bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300 rounded-full">
                {selectedLocations.length}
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
            
            {/* Add Location Input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Add Location
              </label>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label="Location to add"
                    value={locationInput}
                    onChange={handleInputChange}
                    onKeyDown={handleInputKeyDown}
                    placeholder="Enter location (e.g., Bar, Montenegro)"
                    className={`flex-1 px-2 py-1 text-sm border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 ${
                      inputError 
                        ? 'border-red-300 dark:border-red-600 focus:border-red-500 dark:focus:border-red-400' 
                        : 'border-gray-300 dark:border-gray-600 focus:border-green-500 dark:focus:border-green-400'
                    }`}
                    disabled={disabled || isValidating}
                  />
                  <button
                    type="button"
                    onClick={() => addLocation(locationInput)}
                    disabled={!locationInput.trim() || disabled || isValidating}
                    className="px-2 py-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded text-xs flex items-center"
                    aria-label="Add location"
                    title="Add location"
                  >
                    {isValidating ? (
                      <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Plus className="w-3 h-3" />
                    )}
                  </button>
                </div>
                
                {/* Error Message */}
                {inputError && (
                  <div className="flex items-center text-xs text-red-600 dark:text-red-400">
                    <AlertCircle className="w-3 h-3 mr-1" />
                    {inputError}
                  </div>
                )}
                
                {/* Help Text */}
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  💡 Tip: Use format "City, Country" for best results. Press Enter or comma to add.
                </div>
              </div>
            </div>

            {/* Selected Locations */}
            {selectedLocations.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Restricted Locations
                  </label>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    Only weather data from these locations
                  </span>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {selectedLocations.map(location => (
                    <span 
                      key={location} 
                      className="inline-flex items-center bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2 py-1 rounded border border-gray-200 dark:border-gray-600 text-xs"
                    >
                      <CheckCircle className="w-3 h-3 mr-1 text-green-500" />
                      {location}
                      <button
                        type="button"
                        className="ml-1 text-gray-400 hover:text-red-500 transition-colors"
                        onClick={() => removeLocation(location)}
                        disabled={disabled}
                        title={`Remove ${location}`}
                        aria-label={`Remove ${location}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {selectedLocations.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={clearAllLocations}
                  disabled={selectedLocations.length === 0 || disabled}
                  className="flex items-center px-2 py-1 bg-red-50 hover:bg-red-100 disabled:bg-gray-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 disabled:dark:bg-gray-800 text-red-700 dark:text-red-300 disabled:text-gray-400 rounded text-xs font-medium border border-red-200 dark:border-red-800 transition-colors"
                >
                  <Trash2 className="w-3 h-3 mr-1" />
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setShowPresetModal(true)}
                  disabled={selectedLocations.length === 0 || disabled}
                  className="flex items-center px-2 py-1 bg-green-50 hover:bg-green-100 disabled:bg-gray-100 dark:bg-green-900/20 dark:hover:bg-green-900/30 disabled:dark:bg-gray-800 text-green-700 dark:text-green-300 disabled:text-gray-400 rounded text-xs font-medium border border-green-200 dark:border-green-800 transition-colors"
                >
                  <Save className="w-3 h-3 mr-1" />
                  Save Preset
                </button>
              </div>
            )}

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
                        className="hover:text-green-800 dark:hover:text-green-200 transition-colors"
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
                  {Object.keys(getSavedPresets()).length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        console.log('🧹 Clearing all presets');
                        localStorage.removeItem('oraicle-platform-location-presets');
                        window.location.reload();
                      }}
                      className="inline-flex items-center bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 px-2 py-1 rounded border border-red-200 dark:border-red-800 text-xs hover:bg-red-100 dark:hover:bg-red-900/30"
                    >
                      <Trash2 className="w-3 h-3 mr-1" />
                      Clear All
                    </button>
                  )}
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
                Save Location Preset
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
                  {selectedLocations.length} location{selectedLocations.length !== 1 ? 's' : ''} will be saved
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
                    className="px-3 py-2 text-sm bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded"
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

export default LocationRestrictionSelector; 