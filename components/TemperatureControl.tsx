import React from 'react';
import { Target, Zap, Compass, Thermometer } from 'lucide-react';

interface TemperatureControlProps {
  temperature: number;
  onTemperatureChange: (value: number) => void;
  selectedModel?: string;
}

const TemperatureControl: React.FC<TemperatureControlProps> = ({
  temperature,
  onTemperatureChange,
  selectedModel
}) => {
  const getTemperatureLabel = (temp: number): string => {
    if (temp <= 0.2) return 'Precise';
    if (temp <= 0.4) return 'Balanced';
    if (temp <= 0.7) return 'Creative';
    return 'Exploratory';
  };

  const presets = [
    { value: 0.1, label: 'Precise', icon: Target, description: 'Deterministic' },
    { value: 0.3, label: 'Balanced', icon: Zap, description: 'Reliable' },
    { value: 0.7, label: 'Creative', icon: Compass, description: 'Innovative' },
    { value: 1.0, label: 'Exploratory', icon: Thermometer, description: 'Experimental' }
  ];

  return (
    <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl p-3">
      {/* Compact Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <div className="p-1 rounded-md bg-blue-100 dark:bg-blue-900/50">
            <Thermometer className="w-3 h-3 text-blue-600 dark:text-blue-400" />
          </div>
          <h3 className="text-xs font-semibold text-gray-900 dark:text-white">Temperature</h3>
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400">
          {getTemperatureLabel(temperature)}
        </div>
      </div>

      {/* Compact Value Display */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-lg font-bold text-gray-900 dark:text-white">
          {temperature}
        </span>
        <div className="text-xs text-gray-500 dark:text-gray-400">
          {temperature <= 0.2 ? '🔒 Precise' : temperature <= 0.7 ? '⚖️ Balanced' : '🎨 Creative'}
        </div>
      </div>

      {/* Compact Slider */}
      <div className="mb-3">
        <input
          type="range"
          min="0"
          max="2"
          step="0.1"
          value={temperature}
          onChange={(e) => onTemperatureChange(parseFloat(e.target.value))}
          className="w-full h-1.5 bg-gray-200 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
          title={`Temperature: ${temperature} (${getTemperatureLabel(temperature)})`}
        />
        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
          <span>0.0</span>
          <span>1.0</span>
          <span>2.0</span>
        </div>
      </div>

      {/* Compact Presets Grid */}
      <div className="grid grid-cols-2 gap-1.5">
        {presets.map((preset) => {
          const IconComponent = preset.icon;
          const isSelected = Math.abs(temperature - preset.value) < 0.05;
          
          return (
            <button
              key={preset.value}
              onClick={() => onTemperatureChange(preset.value)}
              className={`p-2 rounded-lg border transition-all text-left ${
                isSelected
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
              }`}
            >
              <div className="flex items-center space-x-1.5">
                <IconComponent className={`w-3 h-3 ${
                  isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'
                }`} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-gray-900 dark:text-white truncate">
                    {preset.label}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {preset.description}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Compact Description */}
      <div className="mt-2 p-2 bg-gray-100 dark:bg-gray-600/50 rounded-lg">
        <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
          <div className="flex items-center space-x-1">
            <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
            <span>Lower: Precise, deterministic</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
            <span>Higher: Creative, innovative</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TemperatureControl; 