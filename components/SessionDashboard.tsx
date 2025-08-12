import React, { useMemo, useState } from 'react';
import { DollarSign, BarChart2, Clock, TrendingUp, ChevronDown, ChevronUp, Brain } from 'lucide-react';
import { models } from '../models/models';

interface SessionDashboardProps {
  selectedModel: string;
  sessionStats: {
    totalCost: number;
    totalTokens: number;
    requests: number;
    oraclesUsed: string[];
    modelsUsed: string[];
    oracleStats: Record<string, { calls: number; tokens: number; cost: number }>;
    modelStats: Record<string, { calls: number; tokens: number; cost: number }>;
    // Add PDF parsing and vision usage tracking
    pdfParsingCost: number;
    visionUsageCost: number;
    totalSessionCost: number;
    oracleTotalCost?: number;
    kbTotalCost?: number;
    hostingTotalCost?: number;
    kbTesting?: boolean;
    hostingTesting?: boolean;
  };
}

const SessionDashboard: React.FC<SessionDashboardProps> = ({ selectedModel, sessionStats }) => {
  const [showDetails, setShowDetails] = useState(false);

  const modelInfo = useMemo(() => {
    const modelId = typeof selectedModel === 'string' ? selectedModel : selectedModel?.id || selectedModel;
    return models.find(m => m.id === modelId) || models[0];
  }, [selectedModel]);

  // Calculate estimated response time based on model capabilities
  const estimatedResponseTime = useMemo(() => {
    const contextWindow = modelInfo.contextWindow || 32000;
    if (contextWindow > 100000) return '~5-10s';
    if (contextWindow > 32000) return '~3-7s';
    return '~1-3s';
  }, [modelInfo]);

  // Calculate cost efficiency rating
  const costEfficiency = useMemo(() => {
    const inputCost = modelInfo.cost?.input || 0.001;
    const outputCost = modelInfo.cost?.output || 0.002;
    const avgCost = (inputCost + outputCost) / 2;
    
    if (avgCost < 0.0005) return { rating: 'Excellent', color: 'text-green-600', bg: 'bg-green-100' };
    if (avgCost < 0.001) return { rating: 'Good', color: 'text-blue-600', bg: 'bg-blue-100' };
    if (avgCost < 0.002) return { rating: 'Fair', color: 'text-yellow-600', bg: 'bg-yellow-100' };
    return { rating: 'Premium', color: 'text-purple-600', bg: 'bg-purple-100' };
  }, [modelInfo]);

  // Get smart recommendations
  const recommendations = useMemo(() => {
    const recs = [];
    const contextWindow = modelInfo.contextWindow || 32000;
    const inputCost = modelInfo.cost?.input || 0.001;
    
    if (contextWindow < 16000) {
      recs.push('Consider larger model for complex tasks');
    }
    if (inputCost > 0.001) {
      recs.push('Switch to more cost-efficient model for simple tasks');
    }
    if (contextWindow > 100000) {
      recs.push('Great for large documents and complex analysis');
    }
    
    return recs.length > 0 ? recs : ['Optimal model for current task'];
  }, [modelInfo]);

  return (
    <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl p-3 max-w-full">
      {/* Compact Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2 min-w-0">
          <div className="p-1 rounded-md bg-blue-100 dark:bg-blue-900/50 flex-shrink-0">
            <BarChart2 className="w-3 h-3 text-blue-600 dark:text-blue-400" />
          </div>
          <h3 className="text-xs font-semibold text-gray-900 dark:text-white truncate">Session Dashboard</h3>
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
          {sessionStats.requests} requests
        </div>
      </div>

      {/* Model Info - Compact */}
      <div className="mb-3 p-2 bg-gray-100 dark:bg-gray-600/50 rounded-lg">
        <div className="flex items-center space-x-2">
          <Brain className="w-3 h-3 text-purple-600 dark:text-purple-400" />
          <span className="text-xs font-medium text-gray-900 dark:text-white">
            {modelInfo.name || selectedModel}
          </span>
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {modelInfo.contextWindow?.toLocaleString()} context • {costEfficiency.rating} efficiency
        </div>
      </div>

      {/* Key Metrics - Compact Grid */}
      <div className="grid grid-cols-3 gap-1.5 mb-3">
        {/* Session Cost */}
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-1.5 text-center min-w-0">
          <div className="flex items-center justify-center space-x-1 mb-1">
            <DollarSign className="w-2.5 h-2.5 text-green-600 dark:text-green-400 flex-shrink-0" />
            <span className="text-xs font-medium text-green-700 dark:text-green-300 truncate">Cost</span>
          </div>
          <div className="text-xs font-bold text-green-600 dark:text-green-400 truncate">
            ${sessionStats.totalSessionCost.toFixed(4)}
          </div>
        </div>

        {/* Tokens */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-1.5 text-center min-w-0">
          <div className="text-xs font-medium text-blue-700 dark:text-blue-300 mb-1 truncate">Tokens</div>
          <div className="text-xs font-bold text-blue-600 dark:text-blue-400 truncate">
            {sessionStats.totalTokens.toLocaleString()}
          </div>
        </div>

        {/* Response Time */}
        <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-1.5 text-center min-w-0">
          <div className="flex items-center justify-center space-x-1 mb-1">
            <Clock className="w-2.5 h-2.5 text-purple-600 dark:text-purple-400 flex-shrink-0" />
            <span className="text-xs font-medium text-purple-700 dark:text-purple-300 truncate">Time</span>
          </div>
          <div className="text-xs font-bold text-purple-600 dark:text-purple-400 truncate">
            {estimatedResponseTime}
          </div>
        </div>
      </div>

      {/* Cost Efficiency - Compact */}
      <div className="mb-3 p-2 bg-gray-100 dark:bg-gray-600/50 rounded-lg">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Cost Efficiency</span>
          <span className={`text-xs font-bold ${costEfficiency.color} ${costEfficiency.bg} px-2 py-0.5 rounded`}>
            {costEfficiency.rating}
          </span>
        </div>
        <div className="text-xs text-gray-600 dark:text-gray-400">
          ${modelInfo.cost?.input?.toFixed(4) || '0.0010'}/1K input • ${modelInfo.cost?.output?.toFixed(4) || '0.0020'}/1K output
        </div>
      </div>

      {/* Expandable Details */}
      <button
        onClick={() => setShowDetails(!showDetails)}
        className="w-full text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white flex items-center justify-center space-x-1 mb-2"
      >
        <span>{showDetails ? 'Hide' : 'Show'} details</span>
        {showDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
      </button>

      {showDetails && (
        <div className="space-y-3">
          {/* Detailed Cost Breakdown */}
          <div>
            <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Cost Breakdown
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-600 dark:text-gray-400">AI Model:</span>
                <span className="text-green-600 dark:text-green-400 font-medium">
                  ${sessionStats.totalCost.toFixed(4)}
                </span>
              </div>
              {typeof sessionStats.oracleTotalCost === 'number' && sessionStats.oracleTotalCost > 0 && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600 dark:text-gray-400">Oracles:</span>
                  <span className="text-amber-600 dark:text-amber-400 font-medium">
                    ${sessionStats.oracleTotalCost.toFixed(4)}
                  </span>
                </div>
              )}
              {typeof sessionStats.kbTotalCost === 'number' && sessionStats.kbTotalCost > 0 && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600 dark:text-gray-400">Knowledge Base:</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                    ${sessionStats.kbTotalCost.toFixed(4)}{sessionStats.kbTesting ? ' • testing epoch' : ''}
                  </span>
                </div>
              )}
              {typeof sessionStats.hostingTotalCost === 'number' && sessionStats.hostingTotalCost > 0 && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600 dark:text-gray-400">Hosting (estimate):</span>
                  <span className="text-teal-600 dark:text-teal-400 font-medium">
                    ${sessionStats.hostingTotalCost.toFixed(4)}{sessionStats.hostingTesting ? ' • testing epoch' : ''}
                  </span>
                </div>
              )}
              {sessionStats.pdfParsingCost > 0 && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600 dark:text-gray-400">PDF Parsing:</span>
                  <span className="text-orange-600 dark:text-orange-400 font-medium">
                    ${sessionStats.pdfParsingCost.toFixed(3)}
                  </span>
                </div>
              )}
              {sessionStats.visionUsageCost > 0 && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600 dark:text-gray-400">Vision Processing:</span>
                  <span className="text-purple-600 dark:text-purple-400 font-medium">
                    ${sessionStats.visionUsageCost.toFixed(6)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-xs border-t border-gray-200 dark:border-gray-600 pt-1">
                <span className="text-gray-700 dark:text-gray-300 font-medium">Total:</span>
                <span className="text-green-600 dark:text-green-400 font-bold">
                  ${sessionStats.totalSessionCost.toFixed(4)}
                </span>
              </div>
            </div>
          </div>

          {/* Services Used */}
          {(sessionStats.oraclesUsed.length > 0 || sessionStats.modelsUsed.length > 0) && (
            <div>
              <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                Services Used
              </div>
              <div className="space-y-1">
                {sessionStats.oraclesUsed.slice(0, 3).map(o => (
                  <div key={o} className="flex items-center justify-between text-xs">
                    <span className="text-gray-600 dark:text-gray-400 truncate mr-2">{o}</span>
                    <span className="text-green-600 dark:text-green-400 font-medium flex-shrink-0">
                      ${sessionStats.oracleStats[o]?.cost.toFixed(4) || '0.0000'}
                    </span>
                  </div>
                ))}
                {sessionStats.modelsUsed.slice(0, 3).map(m => (
                  <div key={m} className="flex items-center justify-between text-xs">
                    <span className="text-gray-600 dark:text-gray-400 truncate mr-2">{m}</span>
                    <span className="text-green-600 dark:text-green-400 font-medium flex-shrink-0">
                      ${sessionStats.modelStats[m]?.cost.toFixed(4) || '0.0000'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Smart Recommendations */}
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <TrendingUp className="w-3 h-3 text-purple-600 dark:text-purple-400" />
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Recommendations</span>
            </div>
            <div className="space-y-1">
              {recommendations.map((rec, index) => (
                <div key={index} className="text-xs text-gray-600 dark:text-gray-400 flex items-start space-x-2">
                  <div className="w-1 h-1 bg-purple-400 rounded-full mt-1.5 flex-shrink-0"></div>
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Budget Alert (if applicable) */}
      {sessionStats.totalCost > 0.01 && (
        <div className="mt-2 p-2 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
          <div className="flex items-center space-x-2">
            <DollarSign className="w-3 h-3 text-orange-600 dark:text-orange-400" />
            <span className="text-xs font-medium text-orange-700 dark:text-orange-300">
              Session cost: ${sessionStats.totalCost.toFixed(4)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default SessionDashboard; 