import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Database, AlertCircle, CheckCircle, Clock } from 'lucide-react';

interface OracleDataDisplayProps {
  oracleData: {
    [oracleName: string]: {
      data: any;
      testing_info?: any;
      billing?: any;
      timestamp?: string;
    };
  };
}

const OracleDataDisplay: React.FC<OracleDataDisplayProps> = ({ oracleData }) => {
  // Debug oracle data in component
  console.log('🔮 ORACLEDATADISPLAY RECEIVED:', {
    hasOracleData: !!oracleData,
    oracleData: oracleData,
    keys: oracleData ? Object.keys(oracleData) : []
  });
  
  const [expandedOracles, setExpandedOracles] = useState<Set<string>>(new Set());

  const toggleOracle = (oracleName: string) => {
    const newExpanded = new Set(expandedOracles);
    if (newExpanded.has(oracleName)) {
      newExpanded.delete(oracleName);
    } else {
      newExpanded.add(oracleName);
    }
    setExpandedOracles(newExpanded);
  };

  const getOracleIcon = (oracleName: string) => {
    switch (oracleName) {
      case 'weather-oracle':
        return '🌤️';
      case 'web-oracle':
        return '🌐';
      case 'stock-oracle':
        return '📈';
      default:
        return '🔮';
    }
  };

  const getOracleStatus = (oracleData: any) => {
    if (oracleData.testing_info?.issue) {
      return { status: 'error', icon: <AlertCircle className="w-4 h-4 text-red-500" />, text: 'Error' };
    }
    if (oracleData.data) {
      return { status: 'success', icon: <CheckCircle className="w-4 h-4 text-green-500" />, text: 'Success' };
    }
    return { status: 'pending', icon: <Clock className="w-4 h-4 text-yellow-500" />, text: 'Pending' };
  };

  const formatData = (data: any): string => {
    try {
      return JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  };

  if (!oracleData || Object.keys(oracleData).length === 0) {
    return null;
  }

  return (
    <div className="mt-4 border-t border-gray-200 dark:border-gray-700 pt-4">
      <div className="flex items-center gap-2 mb-3">
        <Database className="w-4 h-4 text-blue-500" />
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Oracle Data ({Object.keys(oracleData).length} oracle{Object.keys(oracleData).length !== 1 ? 's' : ''})
        </span>
      </div>
      
      <div className="space-y-2">
        {Object.entries(oracleData).map(([oracleName, oracleInfo]) => {
          const status = getOracleStatus(oracleInfo);
          const isExpanded = expandedOracles.has(oracleName);
          
          return (
            <div key={oracleName} className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
              {/* Oracle Header */}
              <button
                onClick={() => toggleOracle(oracleName)}
                className="w-full px-4 py-3 flex items-center justify-between bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">{getOracleIcon(oracleName)}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {oracleName.replace('-oracle', ' Oracle')}
                    </span>
                    {status.icon}
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      status.status === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                      status.status === 'error' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                      'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                    }`}>
                      {status.text}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  {oracleInfo.billing && (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      ${oracleInfo.billing.cost_usd?.toFixed(3) || '0.000'}
                    </span>
                  )}
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-gray-500" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-gray-500" />
                  )}
                </div>
              </button>
              
              {/* Oracle Content */}
              {isExpanded && (
                <div className="px-4 py-3 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
                  <div className="space-y-4">
                    {/* Testing Info */}
                    {oracleInfo.testing_info && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Testing Information
                        </h4>
                        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                          <pre className="text-xs text-blue-800 dark:text-blue-200 whitespace-pre-wrap">
                            {formatData(oracleInfo.testing_info)}
                          </pre>
                        </div>
                      </div>
                    )}
                    
                    {/* Raw Data */}
                    {oracleInfo.data && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Raw Data
                        </h4>
                        <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3">
                          <pre className="text-xs text-gray-800 dark:text-gray-200 whitespace-pre-wrap overflow-x-auto">
                            {formatData(oracleInfo.data)}
                          </pre>
                        </div>
                      </div>
                    )}
                    
                    {/* Billing Info */}
                    {oracleInfo.billing && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Billing Information
                        </h4>
                        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                          <pre className="text-xs text-green-800 dark:text-green-200 whitespace-pre-wrap">
                            {formatData(oracleInfo.billing)}
                          </pre>
                        </div>
                      </div>
                    )}
                    
                    {/* Timestamp */}
                    {oracleInfo.timestamp && (
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Timestamp: {new Date(oracleInfo.timestamp).toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default OracleDataDisplay; 