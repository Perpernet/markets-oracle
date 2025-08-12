import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Zap, TrendingDown, Clock, DollarSign, Search, Cloud, BarChart, Bitcoin, Code, Image, AlertCircle, FileText } from 'lucide-react';
import { ORAICLE_SERVICES, OraicleService } from '../utils/pricing/OraicleServicesPricing';

interface OraicleServicesSelectorProps {
  selectedServices: string[];
  onServicesChange: (services: string[]) => void;
  disabled?: boolean;
}

const OraicleServicesSelector: React.FC<OraicleServicesSelectorProps> = ({
  selectedServices,
  onServicesChange,
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscapeKey);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, [isOpen]);

  const services = Object.values(ORAICLE_SERVICES);
  const availableServices = services.filter(s => s.available);
  const upcomingServices = services.filter(s => !s.available);

  const getServiceIcon = (serviceId: string) => {
    switch (serviceId) {
      case 'web-oracle': return <Search className="w-4 h-4 text-blue-500" />;
      case 'weather-oracle': return <Cloud className="w-4 h-4 text-gray-500" />;
      case 'stock-oracle': return <BarChart className="w-4 h-4 text-green-500" />;
      case 'crypto-oracle': return <Bitcoin className="w-4 h-4 text-orange-500" />;
      case 'code-oracle': return <Code className="w-4 h-4 text-purple-500" />;
      case 'image-oracle': return <Image className="w-4 h-4 text-pink-500" />;
      case 'pdf-parser': return <FileText className="w-4 h-4 text-orange-500" />;
      default: return <Zap className="w-4 h-4" />;
    }
  };

  const toggleService = (serviceId: string) => {
    if (!ORAICLE_SERVICES[serviceId].available) return;
    
    const newServices = selectedServices.includes(serviceId)
      ? selectedServices.filter(id => id !== serviceId)
      : [...selectedServices, serviceId];
    
    onServicesChange(newServices);
  };

  const selectedCount = selectedServices.length;
  const totalSavings = selectedServices.reduce((total, serviceId) => {
    const service = ORAICLE_SERVICES[serviceId];
    return total + (service ? service.savings : 0);
  }, 0);
  const avgSavings = selectedCount > 0 ? Math.round(totalSavings / selectedCount) : 0;

  // Build compact list of selected services for summary display
  const selectedServiceObjects = selectedServices
    .map((id) => ORAICLE_SERVICES[id])
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const MAX_CHIPS = 3;

  const oracleServices = [
    {
      id: 'web-oracle',
      name: 'Universal Web Search',
      description: 'Real-time web search for any topic - news, prices, information, guides, and more',
      icon: '🌐',
      pricing: { input: 0.001, searches: 0.01 },
      category: 'Universal',
      capabilities: [
        'Real-time information retrieval',
        'Multi-domain search (finance, health, commerce, etc.)',
        'Configurable search parameters',
        'Quality filtering and relevance ranking',
        'International content support'
      ]
    }
  ];

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        Oraicle Services
      </label>
      
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className="w-full flex items-center justify-between px-3 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-left focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed hover:border-gray-400 dark:hover:border-gray-500 transition-colors"
      >
        <div className="flex items-center space-x-3 overflow-hidden">
          <DollarSign className="w-4 h-4 text-blue-500 flex-shrink-0" />
          <div className="min-w-0">
            <div className="font-medium text-gray-900 dark:text-white truncate">
              {selectedCount} Service{selectedCount !== 1 ? 's' : ''} Selected
            </div>
            {selectedCount > 0 && (
              <div className="flex items-center gap-2 mt-1">
                <div className="text-xs text-green-600 dark:text-green-400 whitespace-nowrap">
                  {avgSavings}% savings
                </div>
                <div className="flex items-center gap-1 overflow-hidden">
                  {selectedServiceObjects.slice(0, MAX_CHIPS).map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-100 border border-gray-200 dark:border-gray-500 max-w-[8rem] truncate"
                      title={s.name}
                      aria-label={`Selected service: ${s.name}`}
                    >
                      {/* icon */}
                      {getServiceIcon(s.id)}
                      <span className="truncate">{s.name}</span>
                    </span>
                  ))}
                  {selectedCount > MAX_CHIPS && (
                    <span className="text-xs text-gray-500 dark:text-gray-300">+{selectedCount - MAX_CHIPS} more</span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-80 overflow-y-auto">
          {/* Available Services */}
          <div className="p-2">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide px-2 py-1">
              Available Now
            </div>
            {availableServices.map((service) => (
              <button
                key={service.id}
                onClick={() => toggleService(service.id)}
                className="w-full flex items-center justify-between px-3 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-md transition-colors"
              >
                <div className="flex items-center space-x-3">
                  {getServiceIcon(service.id)}
                  <div className="text-left">
                    <div className="font-medium text-gray-900 dark:text-white">
                      {service.name}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {service.description}
                    </div>
                    <div className="text-xs space-x-2">
                      <span className="text-blue-600 dark:text-blue-400 font-mono">
                        {service.priceFormatted}
                      </span>
                      <span className="text-green-600 dark:text-green-400">
                        {service.savings}% less than competitors
                      </span>
                    </div>
                  </div>
                </div>
                {selectedServices.includes(service.id) && (
                  <Check className="w-4 h-4 text-blue-500" />
                )}
              </button>
            ))}
          </div>

          {/* Coming Soon Services */}
          {upcomingServices.length > 0 && (
            <div className="border-t border-gray-200 dark:border-gray-700 p-2">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide px-2 py-1">
                Coming Soon
              </div>
              {upcomingServices.map((service) => (
                <div
                  key={service.id}
                  className="w-full flex items-center justify-between px-3 py-3 opacity-60"
                >
                  <div className="flex items-center space-x-3">
                    {getServiceIcon(service.id)}
                    <div className="text-left">
                      <div className="font-medium text-gray-900 dark:text-white">
                        {service.name}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {service.description}
                      </div>
                      <div className="text-xs space-x-2">
                        <span className="text-blue-600 dark:text-blue-400 font-mono">
                          {service.priceFormatted}
                        </span>
                        <span className="text-green-600 dark:text-green-400">
                          {service.savings}% less than competitors
                        </span>
                      </div>
                    </div>
                  </div>
                  <Clock className="w-4 h-4 text-gray-400" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default OraicleServicesSelector; 