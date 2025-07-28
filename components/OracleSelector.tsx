import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useChat } from 'contexts/ChatContext';
import { ChevronDown, Check, Code, Search, Globe, BarChart2, X, Shield, Database, Cloud, Sun, Cloudy, CloudRain } from 'lucide-react';
import { formatOracleName } from '../utils/modelFormatter';

// Define oracles array directly in the component
const oracles = [
  {
    id: 'web-oracle',
    name: 'Web Search',
    description: 'Search the web for real-time information',
    icon: 'Search',
    category: 'web',
    disabled: false
  },
  {
    id: 'weather-oracle',
    name: 'Weather Data',
    description: 'Get current weather and forecasts',
    icon: 'Cloud',
    category: 'weather',
    disabled: false
  },
  {
    id: 'stock-oracle',
    name: 'Stock Data',
    description: 'Get real-time stock prices and financial data',
    icon: 'BarChart3',
    category: 'finance',
    disabled: false
  },
  {
    id: 'code-interpreter',
    name: 'Code Interpreter',
    description: 'Execute and analyze code',
    icon: 'Code',
    category: 'code',
    disabled: false
  }
];

const OracleSelector = () => {
  const { t } = useTranslation();
  const { enabledOracles, toggleOracle } = useChat();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Handle clicks outside the dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Add type annotation
  const getOracleIcon = (iconName: string) => {
    switch(iconName) {
      case 'Search': return <Search className="h-4 w-4 text-blue-500" />;
      case 'Cloud': return <Cloud className="h-4 w-4 text-sky-500" />;
      case 'BarChart3': return <BarChart2 className="h-4 w-4 text-yellow-500" />;
      case 'Code': return <Code className="h-4 w-4 text-green-500" />;
      default: return <Shield className="h-4 w-4 text-gray-500" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'web':
        return 'text-blue-500';
      case 'weather':
        return 'text-sky-500';
      case 'code':
        return 'text-green-500';
      case 'data':
        return 'text-purple-500';
      default:
        return 'text-gray-500';
    }
  };

  return (
    <div className="w-full mb-4" ref={dropdownRef}>
      <div className="relative">
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="w-full p-2 text-left flex justify-between items-center border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          <span className="text-sm text-gray-700 dark:text-gray-300 flex items-center">
            <Shield className="h-4 w-4 mr-2 text-purple-500" />
            {enabledOracles?.length === 0 
              ? 'Select Oracle Services' 
              : enabledOracles.length === 1 
                ? oracles.find(o => o.id === enabledOracles[0])?.name || enabledOracles[0]
                : `${enabledOracles.length} Oracles Selected`}
          </span>
          <ChevronDown size={16} className={`text-gray-500 dark:text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>
        
        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border rounded-md dark:border-gray-700 shadow-lg max-h-60 overflow-y-auto">
            <div className="p-2 border-b border-gray-200 dark:border-gray-600 bg-purple-50 dark:bg-purple-900/20">
              <h4 className="text-xs font-semibold text-purple-700 dark:text-purple-300 uppercase tracking-wide">
                ✨ Oracle Services
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                Enhance responses with real-time data
              </p>
            </div>
            
            {oracles.map((oracle) => (
              <div
                key={oracle.id}
                className={`px-4 py-3 text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                  oracle.disabled 
                    ? "opacity-50 cursor-not-allowed"
                    : enabledOracles?.includes(oracle.id) 
                      ? "bg-blue-50 dark:bg-blue-900/30" 
                      : ""
                } ${oracle.disabled ? '' : 'border-l-2 ' + (enabledOracles?.includes(oracle.id) ? 'border-blue-500' : 'border-transparent')}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!oracle.disabled) {
                    toggleOracle(oracle.id);
                  }
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center flex-1">
                    <div className="flex items-center space-x-2">
                      <Check
                        className={`h-4 w-4 ${
                          enabledOracles?.includes(oracle.id) ? "opacity-100 text-blue-500 dark:text-blue-400" : "opacity-0"
                        }`}
                      />
                      {getOracleIcon(oracle.icon)}
                    </div>
                    <div className="ml-3 flex-1">
                      <div className="flex items-center space-x-2">
                        <span className={`font-medium ${oracle.disabled ? 'text-gray-400 dark:text-gray-500' : 'text-gray-900 dark:text-white'}`}>
                          {oracle.name}
                        </span>
                        <span className={`px-2 py-0.5 text-xs rounded-full ${
                          oracle.category === 'web' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' :
                          oracle.category === 'weather' ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300' :
                          oracle.category === 'code' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' :
                          'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                        }`}>
                          {oracle.category}
                        </span>
                        {oracle.disabled && (
                          <span className="px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                            Coming Soon
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {oracle.description}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            <div className="p-3 border-t border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50">
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                <span>
                  {enabledOracles?.length > 0 
                    ? `${enabledOracles.length} oracle${enabledOracles.length > 1 ? 's' : ''} active`
                    : 'No oracles selected'
                  }
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OracleSelector; 