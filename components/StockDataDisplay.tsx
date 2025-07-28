import React, { useState } from 'react';
import { ChevronDown, ChevronRight, TrendingUp, TrendingDown, DollarSign, BarChart3, Users, Globe, Calendar, ExternalLink, Copy, Download } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface StockDataDisplayProps {
  data: any;
  symbol: string;
}

const StockDataDisplay: React.FC<StockDataDisplayProps> = ({ data, symbol }) => {
  const [showRawData, setShowRawData] = useState(false);
  const [showKeyStats, setShowKeyStats] = useState(false);
  
  const summary = data.summary || data;
  const raw = data.raw;

  // Add error detection for malformed/empty summary
  const isMalformed = !summary || !summary.symbol || (!summary.price && summary.price !== 0 && !summary.marketCap && !summary.companySummary);

  if (isMalformed) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-lg border border-red-300 dark:border-red-700 p-6 text-center">
        <h2 className="text-xl font-bold text-red-600 dark:text-red-400 mb-2">No stock data available</h2>
        <p className="text-gray-700 dark:text-gray-300 mb-2">We couldn't retrieve valid stock data for your query. Please check your ticker symbol and try again later.</p>
        {data && data.error && (
          <div className="mt-2 text-sm text-red-500">Error: {data.error}</div>
        )}
      </div>
    );
  }
  
  const formatCurrency = (value: number) => {
    if (!value) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };
  
  const formatNumber = (value: number) => {
    if (!value) return 'N/A';
    return new Intl.NumberFormat('en-US').format(value);
  };
  
  const formatPercent = (value: number) => {
    if (!value) return 'N/A';
    return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
  };
  
  const copyToClipboard = () => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    toast.success('Stock data copied to clipboard');
  };
  
  const downloadData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stock-data-${symbol}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Stock data downloaded');
  };
  
  const isPositive = summary.change > 0;
  const isNegative = summary.change < 0;
  
  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-blue-600 rounded-lg flex items-center justify-center">
              <BarChart3 className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {summary.symbol}
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                {summary.name}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={copyToClipboard}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              title="Copy data"
            >
              <Copy className="h-4 w-4" />
            </button>
            <button
              onClick={downloadData}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              title="Download data"
            >
              <Download className="h-4 w-4" />
            </button>
          </div>
        </div>
        
        {/* Price and Change */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mt-4 mb-2">
          <div className="flex-1">
            <p className="text-sm text-gray-600 dark:text-gray-400">Current Price</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(summary.price)}
            </p>
          </div>
          <div className="flex-1">
            <p className="text-sm text-gray-600 dark:text-gray-400">Change</p>
            <div className="flex items-center space-x-1">
              {isPositive ? (
                <TrendingUp className="h-4 w-4 text-green-500" />
              ) : isNegative ? (
                <TrendingDown className="h-4 w-4 text-red-500" />
              ) : null}
              <p className={`text-lg font-semibold ${
                isPositive ? 'text-green-600 dark:text-green-400' :
                isNegative ? 'text-red-600 dark:text-red-400' :
                'text-gray-900 dark:text-white'
              }`}>
                {formatCurrency(summary.change)} ({formatPercent(summary.changePercent)})
              </p>
            </div>
          </div>
          <div className="flex-1">
            <p className="text-sm text-gray-600 dark:text-gray-400">Market Cap</p>
            <p className="text-lg font-semibold text-gray-900 dark:text-white">
              {formatCurrency(summary.marketCap)}
            </p>
          </div>
          <div className="flex-1">
            <p className="text-sm text-gray-600 dark:text-gray-400">P/E Ratio</p>
            <p className="text-lg font-semibold text-gray-900 dark:text-white">
              {summary.peRatio ? summary.peRatio.toFixed(2) : 'N/A'}
            </p>
          </div>
        </div>
      </div>
      
      {/* Company Info */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Company Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Globe className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Sector:</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{summary.sector || 'N/A'}</span>
            </div>
            <div className="flex items-center space-x-2">
              <BarChart3 className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Industry:</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{summary.industry || 'N/A'}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Employees:</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{formatNumber(summary.employees)}</span>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <DollarSign className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Exchange:</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{summary.exchange || 'N/A'}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Currency:</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{summary.currency || 'N/A'}</span>
            </div>
            {summary.website && (
              <div className="flex items-center space-x-2">
                <ExternalLink className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-600 dark:text-gray-400">Website:</span>
                <a 
                  href={summary.website} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Visit
                </a>
              </div>
            )}
          </div>
        </div>
        
        {summary.companySummary && (
          <div className="mt-4">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Business Summary</p>
            <p className="text-sm text-gray-900 dark:text-white leading-relaxed">
              {summary.companySummary}
            </p>
          </div>
        )}
      </div>
      
      {/* Trading Data */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Trading Data</h3>
        <div className="w-full overflow-x-auto">
          <table className="min-w-full text-left">
            <thead>
              <tr>
                <th className="px-2 py-1 text-sm text-gray-600 dark:text-gray-400 font-normal">Volume</th>
                <th className="px-2 py-1 text-sm text-gray-600 dark:text-gray-400 font-normal">Avg Volume</th>
                <th className="px-2 py-1 text-sm text-gray-600 dark:text-gray-400 font-normal">Day Range</th>
                <th className="px-2 py-1 text-sm text-gray-600 dark:text-gray-400 font-normal">52-Week Range</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-2 py-1 text-lg font-semibold text-gray-900 dark:text-white whitespace-nowrap">{formatNumber(summary.volume)}</td>
                <td className="px-2 py-1 text-lg font-semibold text-gray-900 dark:text-white whitespace-nowrap">{formatNumber(summary.avgVolume)}</td>
                <td className="px-2 py-1 text-sm font-semibold text-gray-900 dark:text-white whitespace-nowrap">{formatCurrency(summary.dayRange?.low)} - {formatCurrency(summary.dayRange?.high)}</td>
                <td className="px-2 py-1 text-sm font-semibold text-gray-900 dark:text-white whitespace-nowrap">{formatCurrency(summary.yearRange?.low)} - {formatCurrency(summary.yearRange?.high)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      
      {/* Key Statistics Toggle */}
      {summary.keyStats && (
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setShowKeyStats(!showKeyStats)}
            className="flex items-center space-x-2 text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400"
          >
            {showKeyStats ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
            <span>Key Statistics</span>
          </button>
          
          {showKeyStats && (
            <div className="mt-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Object.entries(summary.keyStats).slice(0, 20).map(([key, value]) => (
                <div key={key}>
                  <p className="text-xs text-gray-600 dark:text-gray-400 capitalize">
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {typeof value === 'number' ? formatNumber(value) : 
                     typeof value === 'string' ? value : 
                     value && typeof value === 'object' ? JSON.stringify(value) : 'N/A'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      
      {/* Raw Data Toggle */}
      <div className="p-6">
        <button
          onClick={() => setShowRawData(!showRawData)}
          className="flex items-center space-x-2 text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400"
        >
          {showRawData ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
          <span>Raw Data</span>
        </button>
        
        {showRawData && (
          <div className="mt-4">
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 max-h-96 overflow-auto">
              <pre className="text-xs text-gray-900 dark:text-white whitespace-pre-wrap">
                {JSON.stringify(raw, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StockDataDisplay; 