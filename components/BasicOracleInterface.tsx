import React, { useState, useEffect, useRef } from 'react';
import { Search, Cloud, Send, Download, Copy, Loader2, CheckCircle, AlertTriangle, DollarSign, Save, Trash2, LineChart } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Btc } from 'react-cryptocoins';
import StockDataDisplay from './StockDataDisplay';

interface BasicOracleResult {
  success: boolean;
  oracle: string;
  query: string;
  data: any;
  cost: number;
  timestamp: string;
  format: string;
  processing_time: number;
  error?: string;
}

// Add a static list of popular Yahoo Finance tickers (stocks and major cryptos)
const YAHOO_TICKERS = [
  { symbol: 'AAPL', name: 'Apple Inc.' },
  { symbol: 'MSFT', name: 'Microsoft Corporation' },
  { symbol: 'GOOG', name: 'Alphabet Inc. (Google)' },
  { symbol: 'AMZN', name: 'Amazon.com, Inc.' },
  { symbol: 'META', name: 'Meta Platforms, Inc.' },
  { symbol: 'TSLA', name: 'Tesla, Inc.' },
  { symbol: '^GSPC', name: 'S&P 500 Index' },
  { symbol: '^DJI', name: 'Dow Jones Industrial Average' },
  { symbol: '^IXIC', name: 'NASDAQ Composite' },
  { symbol: 'BTC-USD', name: 'Bitcoin (USD)' },
  { symbol: 'ETH-USD', name: 'Ethereum (USD)' },
  { symbol: 'EURUSD=X', name: 'Euro to USD FX' },
  { symbol: 'NVDA', name: 'NVIDIA Corporation' },
  { symbol: 'NFLX', name: 'Netflix, Inc.' },
  { symbol: 'BRK-B', name: 'Berkshire Hathaway Inc.' },
  { symbol: 'JPM', name: 'JPMorgan Chase & Co.' },
  { symbol: 'V', name: 'Visa Inc.' },
  { symbol: 'UNH', name: 'UnitedHealth Group Incorporated' },
  { symbol: 'XOM', name: 'Exxon Mobil Corporation' },
  { symbol: 'BABA', name: 'Alibaba Group Holding Limited' },
  { symbol: 'DOGE-USD', name: 'Dogecoin (USD)' },
  { symbol: 'SOL-USD', name: 'Solana (USD)' },
  { symbol: 'ADA-USD', name: 'Cardano (USD)' },
  { symbol: 'USDT-USD', name: 'Tether (USD)' },
  { symbol: 'MATIC-USD', name: 'Polygon (USD)' },
  { symbol: 'XRP-USD', name: 'XRP (USD)' },
  { symbol: 'LTC-USD', name: 'Litecoin (USD)' },
  { symbol: 'BNB-USD', name: 'Binance Coin (USD)' },
  { symbol: 'AAVE-USD', name: 'Aave (USD)' },
  { symbol: 'TRX-USD', name: 'TRON (USD)' },
];

const BasicOracleInterface: React.FC = () => {
  const [selectedOracle, setSelectedOracle] = useState<'web-oracle' | 'weather-oracle' | 'stock-oracle'>('web-oracle');
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<BasicOracleResult | null>(null);
  const [totalCost, setTotalCost] = useState(0);
  const [selectedSites, setSelectedSites] = useState<string[]>([]);
  const [siteInput, setSiteInput] = useState('');
  const [presetName, setPresetName] = useState('');
  const [showPresetModal, setShowPresetModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const tickerInputRef = useRef<HTMLInputElement>(null);
  // State for multiple tickers
  const [selectedTickers, setSelectedTickers] = useState<{symbol: string, name: string}[]>([]);
  const [tickerSearch, setTickerSearch] = useState('');
  const [showTickerDropdown, setShowTickerDropdown] = useState(false);

  // Add state for live ticker suggestions
  const [tickerSuggestions, setTickerSuggestions] = useState<{symbol: string, name: string}[]>([]);
  const [selectedTicker, setSelectedTicker] = useState<{symbol: string, name: string} | null>(null);

  // Load saved sites from localStorage on component mount
  useEffect(() => {
    const savedSites = localStorage.getItem('oraicle-selected-sites');
    if (savedSites) {
      try {
        setSelectedSites(JSON.parse(savedSites));
      } catch (e) {
        console.error('Failed to parse saved sites:', e);
        setSelectedSites([]);
      }
    }
  }, []);

  // Save sites to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('oraicle-selected-sites', JSON.stringify(selectedSites));
  }, [selectedSites]);

  function addSite(site: string) {
    const clean = site.trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
    if (clean && !selectedSites.includes(clean)) {
      setSelectedSites([...selectedSites, clean]);
    }
    setSiteInput('');
  }

  function removeSite(site: string) {
    setSelectedSites(selectedSites.filter(s => s !== site));
  }

  function clearAllSites() {
    setSelectedSites([]);
    toast.success('All sites cleared');
  }

  function savePreset() {
    if (!presetName.trim()) {
      toast.error('Please enter a preset name');
      return;
    }
    
    const presets = JSON.parse(localStorage.getItem('oraicle-site-presets') || '{}');
    presets[presetName.trim()] = [...selectedSites];
    localStorage.setItem('oraicle-site-presets', JSON.stringify(presets));
    
    setShowPresetModal(false);
    setPresetName('');
    toast.success(`Preset "${presetName.trim()}" saved`);
  }

  function loadPreset(presetName: string) {
    const presets = JSON.parse(localStorage.getItem('oraicle-site-presets') || '{}');
    if (presets[presetName]) {
      setSelectedSites(presets[presetName]);
      toast.success(`Loaded preset "${presetName}"`);
    }
  }

  function deletePreset(presetName: string) {
    const presets = JSON.parse(localStorage.getItem('oraicle-site-presets') || '{}');
    delete presets[presetName];
    localStorage.setItem('oraicle-site-presets', JSON.stringify(presets));
    toast.success(`Preset "${presetName}" deleted`);
  }

  function getSavedPresets() {
    return Object.keys(JSON.parse(localStorage.getItem('oraicle-site-presets') || '{}'));
  }

  function buildQuery(userQuery: string, selectedSites: string[]) {
    if (!selectedSites.length) return userQuery;
    const sitePart = selectedSites.map(site => `site:${site}`).join(' OR ');
    return `${sitePart} ${userQuery}`;
  }

  const oracles = {
    'web-oracle': {
      id: 'web-oracle',
      name: 'Web Search',
      description: 'Search the web for real-time information',
      price: '$0.00025',
      color: 'blue',
      icon: Search,
      comingSoon: false
    },
    'weather-oracle': {
      id: 'weather-oracle',
      name: 'Weather Data',
      description: 'Get current weather and forecasts',
      price: '$0.00010',
      color: 'sky',
      icon: Cloud,
      comingSoon: false
    },
    'stock-oracle': {
      id: 'stock-oracle',
      name: 'Stock Data',
      description: 'Get real-time stock prices and financial data',
      price: '$0.00040',
      color: 'yellow',
      icon: LineChart,
      comingSoon: false
    },
    'crypto-oracle': {
      id: 'crypto-oracle',
      name: 'Crypto Data',
      description: 'Get cryptocurrency prices and market data',
      price: '$0.00030',
      color: 'purple',
      icon: Btc,
      comingSoon: true
    }
  };

  // Function to fetch ticker suggestions from Yahoo
  const fetchTickerSuggestions = async (query: string) => {
    if (!query || query.length < 1) {
      setTickerSuggestions([]);
      return;
    }
    try {
      const response = await fetch(`/api/yahoo-search?q=${encodeURIComponent(query)}`);
      const data = await response.json();
      if (data && data.quotes) {
        setTickerSuggestions(data.quotes.map((q: any) => ({ symbol: q.symbol, name: q.shortname || q.longname || q.symbol })));
      } else {
        setTickerSuggestions([]);
      }
    } catch (err) {
      setTickerSuggestions([]);
    }
  };

  // Update ticker suggestions as user types
  useEffect(() => {
    if (tickerSearch) {
      fetchTickerSuggestions(tickerSearch);
    } else {
      setTickerSuggestions([]);
    }
  }, [tickerSearch]);

  // Add ticker to selection
  const addTicker = (ticker: {symbol: string, name: string}) => {
    if (!selectedTickers.some(t => t.symbol === ticker.symbol)) {
      setSelectedTickers([...selectedTickers, ticker]);
    }
    setTickerSearch('');
    setShowTickerDropdown(false);
  };

  // Remove ticker from selection
  const removeTicker = (symbol: string) => {
    setSelectedTickers(selectedTickers.filter(t => t.symbol !== symbol));
  };

  // Handle input change
  const handleTickerInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTickerSearch(e.target.value);
    setShowTickerDropdown(true);
  };

  // Handle Enter key to add typed ticker
  const handleTickerInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tickerSearch.trim()) {
      addTicker({ symbol: tickerSearch.trim().toUpperCase(), name: tickerSearch.trim().toUpperCase() });
    }
  };

  // Update handleSubmit to use selectedTicker
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const tickerSymbols = selectedTickers.map(t => t.symbol);
    if (tickerSearch.trim()) {
      // Add the typed ticker if not already present
      addTicker({ symbol: tickerSearch.trim().toUpperCase(), name: tickerSearch.trim().toUpperCase() });
      return; // Wait for state update, user can submit again
    }
    if (tickerSymbols.length === 0) {
      toast.error('Please select or enter at least one ticker');
      return;
    }
    setIsLoading(true);
    setResult(null);
    setErrorMessage(null);
    try {
      const finalQuery = tickerSymbols.join(',');
      const response = await fetch('/api/oracle/raw', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          oracle: selectedOracle,
          query: finalQuery,
          userTier: 'basic'
        }),
      });
      if (response.ok) {
        const data = await response.json();
        setResult(data);
        setTotalCost(prev => prev + data.cost);
        if (data.error || !data.data || (selectedOracle === 'stock-oracle' && (!data.data.summary && !data.data.symbol))) {
          setErrorMessage(data.error || 'No stock data available. Please check your ticker symbol and try again.');
          toast.error(data.error || 'No stock data available.');
        } else {
          toast.success('✅ Raw provider data received');
        }
      } else {
        const errorData = await response.json();
        setResult(errorData);
        setErrorMessage(errorData.error || 'Oracle request failed.');
        toast.error(errorData.error || '❌ Oracle request failed');
      }
    } catch (error) {
      console.error('Oracle request failed:', error);
      setErrorMessage('❌ Failed to get oracle response');
      toast.error('❌ Failed to get oracle response');
    } finally {
      setIsLoading(false);
    }
  };

  const copyResult = () => {
    if (result) {
      navigator.clipboard.writeText(JSON.stringify(result.data, null, 2));
      toast.success('Raw provider data copied to clipboard');
    }
  };

  const downloadResult = () => {
    if (result) {
      const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `oracle-raw-data-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Raw provider data downloaded');
    }
  };

  const insertExample = (example: string) => {
    setQuery(example);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white dark:bg-gray-900">
      {/* Page Title & Subtitle */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Oracle Playground
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 mb-4">
          Test and compare real-time data oracles.
        </p>
        <div className="flex items-center justify-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
          <div className="flex items-center">
            <DollarSign className="h-4 w-4 mr-1" />
            <span>Fixed low pricing</span>
          </div>
          <div className="flex items-center">
            <CheckCircle className="h-4 w-4 mr-1 text-green-500" />
            <span>No complex setup</span>
          </div>
        </div>
      </div>

      {/* Oracle Selection Section */}
      <div className="mb-8 border-b pb-8">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Choose Your Oracle
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.values(oracles).map((oracle) => {
            const IconComponent = oracle.icon;
            const isSelected = selectedOracle === oracle.id;
            const isDisabled = oracle.comingSoon;
            return (
              <div
                key={oracle.id}
                className={`relative p-6 rounded-lg border-2 cursor-pointer transition-all select-none ${
                  isSelected && !isDisabled
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : isDisabled
                    ? 'border-gray-200 dark:border-gray-700 opacity-60 cursor-not-allowed'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                }`}
                onClick={() => {
                  if (!isDisabled) setSelectedOracle(oracle.id as any);
                }}
                aria-disabled={isDisabled}
              >
                {isSelected && !isDisabled && (
                  <div className="absolute top-4 right-4 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                    <CheckCircle className="h-4 w-4 text-white" />
                  </div>
                )}
                {isDisabled && (
                  <span className="absolute top-4 right-4 px-2 py-1 bg-gray-400 text-white text-xs rounded-full">Soon</span>
                )}
                <div className="flex items-start space-x-4">
                  {oracle.id === 'crypto-oracle' ? (
                    <Btc color="#a78bfa" size={32} />
                  ) : oracle.id === 'stock-oracle' ? (
                    <LineChart className="h-8 w-8 text-yellow-500" />
                  ) : (
                    <IconComponent className={`h-8 w-8 text-${oracle.color}-500`} />
                  )}
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                      {oracle.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {oracle.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className={`text-sm font-medium ${isDisabled ? 'text-gray-400' : `text-${oracle.color}-600 dark:text-${oracle.color}-400`}`}>
                        {oracle.price} {isDisabled && <span className="ml-1">(Soon)</span>}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Question Input Section */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Ask Your Question
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {selectedOracle === 'stock-oracle' && (
            <div className="mb-2 relative">
              <input
                ref={tickerInputRef}
                type="text"
                value={tickerSearch}
                onChange={handleTickerInputChange}
                onFocus={() => setShowTickerDropdown(true)}
                onBlur={() => setTimeout(() => setShowTickerDropdown(false), 150)}
                placeholder="Search for a ticker (e.g., AAPL, BTC-USD, ^GSPC)"
                className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg mb-1 dark:bg-gray-800 dark:text-white"
                autoComplete="off"
                disabled={isLoading}
                onKeyDown={handleTickerInputKeyDown}
              />
              {showTickerDropdown && tickerSuggestions.length > 0 && (
                <ul className="absolute z-10 w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg mt-1 max-h-60 overflow-y-auto shadow-lg">
                  {tickerSuggestions.map((suggestion, idx) => (
                    <li
                      key={suggestion.symbol}
                      className="px-4 py-2 cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900"
                      onMouseDown={() => addTicker(suggestion)}
                    >
                      <span className="font-semibold">{suggestion.symbol}</span> <span className="text-gray-500">{suggestion.name}</span>
                    </li>
                  ))}
                </ul>
              )}
              {/* Show selected tickers as chips below the input */}
              {selectedTickers.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {selectedTickers.map(ticker => (
                    <span key={ticker.symbol} className="flex items-center bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                      {ticker.symbol}
                      <button
                        type="button"
                        className="ml-1 text-blue-600 hover:text-red-500"
                        onClick={() => removeTicker(ticker.symbol)}
                        tabIndex={-1}
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* Remove the Question textarea for stock-oracle mode */}
          {selectedOracle !== 'stock-oracle' && (
            <div>
              <label htmlFor="query" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Question
              </label>
              <textarea
                id="query"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Ask ${oracles[selectedOracle].name} anything...`}
                className="w-full h-32 p-4 border border-gray-300 dark:border-gray-600 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-800 dark:text-white"
                disabled={isLoading}
              />
            </div>
          )}

          {/* Advanced Options */}
          {selectedOracle === 'web-oracle' && (
            <details className="mb-4 group">
              <summary className="font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none flex items-center">
                <span className="mr-2">Advanced Options</span>
                <span className="text-xs text-gray-400 ml-2">(Restrict search to specific sites)</span>
                <span className="ml-2 group-open:rotate-90 transition-transform">▶</span>
              </summary>
              <div className="mt-3 pl-2 border-l-2 border-blue-200 dark:border-blue-800">
                <label className="block font-medium mb-1">Restrict search to these sites (optional)</label>
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="text"
                    value={siteInput}
                    onChange={e => setSiteInput(e.target.value)}
                    onKeyDown={e => {
                      if ((e.key === 'Enter' || e.key === ',') && siteInput.trim()) {
                        e.preventDefault();
                        addSite(siteInput);
                      }
                    }}
                    placeholder="Add custom site (e.g. example.com)"
                    className="border rounded px-2 py-1 text-sm w-64"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    className="px-2 py-1 bg-blue-500 text-white rounded text-xs"
                    onClick={() => addSite(siteInput)}
                    disabled={!siteInput.trim()}
                  >Add</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedSites.map(site => (
                    <span key={site} className="flex items-center bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                      {site}
                      <button type="button" className="ml-1 text-blue-600 hover:text-red-500" onClick={() => removeSite(site)}>&times;</button>
                    </span>
                  ))}
                </div>
                {selectedSites.length > 0 && (
                  <p className="text-xs text-gray-500 mt-1">Only results from these sites will be shown.</p>
                )}
                <div className="flex items-center space-x-2 mt-4">
                  <button
                    type="button"
                    onClick={clearAllSites}
                    className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                    disabled={selectedSites.length === 0}
                  >
                    <Trash2 className="h-4 w-4 mr-1" /> Clear All Sites
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPresetModal(true)}
                    className="px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                    disabled={selectedSites.length === 0}
                  >
                    <Save className="h-4 w-4 mr-1" /> Save Preset
                  </button>
                </div>
                {/* Saved Presets */}
                {getSavedPresets().length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Saved Presets:</h4>
                    <div className="flex flex-wrap gap-2">
                      {getSavedPresets().map(preset => (
                        <div key={preset} className="flex items-center bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                          <button
                            type="button"
                            onClick={() => loadPreset(preset)}
                            className="hover:text-green-600"
                          >
                            {preset}
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePreset(preset)}
                            className="ml-2 text-red-500 hover:text-red-700"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {/* Preset Modal */}
                {showPresetModal && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-96">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Save Preset</h3>
                      <input
                        type="text"
                        value={presetName}
                        onChange={(e) => setPresetName(e.target.value)}
                        placeholder="Enter preset name"
                        className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded mb-4 dark:bg-gray-700 dark:text-white"
                      />
                      <div className="flex space-x-2">
                        <button
                          onClick={savePreset}
                          disabled={!presetName.trim()}
                          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setShowPresetModal(false)}
                          className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </details>
          )}

          <button
            type="submit"
            disabled={isLoading || selectedTickers.length === 0}
            className="w-full flex items-center justify-center space-x-2 py-3 px-6 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Getting answer...</span>
              </>
            ) : (
              <>
                <Send className="h-5 w-5" />
                <span>Ask Oracle ({oracles[selectedOracle].price})</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Results Section */}
      {result && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Oracle Response
            </h2>
            <div className="flex space-x-2">
              <button
                onClick={copyResult}
                className="flex items-center space-x-1 px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <Copy className="h-4 w-4" />
                <span>Copy</span>
              </button>
              <button
                onClick={downloadResult}
                className="flex items-center space-x-1 px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <Download className="h-4 w-4" />
                <span>Download</span>
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm p-4 border-b border-gray-200 dark:border-gray-700">
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Oracle:</span>
                <p className="text-gray-900 dark:text-white">{result.oracle}</p>
              </div>
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Cost:</span>
                <p className="text-gray-900 dark:text-white">${result.cost.toFixed(4)}</p>
              </div>
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Timestamp:</span>
                <p className="text-gray-900 dark:text-white">{new Date(result.timestamp).toLocaleString()}</p>
              </div>
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Processing Time:</span>
                <p className="text-gray-900 dark:text-white">{result.processing_time}ms</p>
              </div>
            </div>

            {errorMessage && selectedOracle === 'stock-oracle' && result.data && typeof result.data === 'object' && !Array.isArray(result.data) ? (
              // For multi-ticker, only show error if all tickers are missing/invalid
              Object.values(result.data).every((stockData: any) => {
                const summary = stockData.summary || stockData;
                return !summary || !summary.symbol || (!summary.price && summary.price !== 0 && !summary.marketCap && !summary.companySummary);
              }) ? (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
                  <span className="block sm:inline">{errorMessage}</span>
                </div>
              ) : null
            ) : errorMessage && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
                <span className="block sm:inline">{errorMessage}</span>
              </div>
            )}

            {/* Display stock data in a user-friendly format if it's stock-oracle */}
            {selectedOracle === 'stock-oracle' && result.data && typeof result.data === 'object' && !Array.isArray(result.data) ? (
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                {Object.entries(result.data).map(([symbol, stockData]: [string, any]) => (
                  <StockDataDisplay
                    key={symbol}
                    data={stockData}
                    symbol={symbol}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-900 rounded-lg p-4 max-h-96 overflow-auto">
                <pre className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap">
                  {JSON.stringify(result.data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Total Cost Display */}
      {totalCost > 0 && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <DollarSign className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <span className="font-medium text-blue-900 dark:text-blue-100">
              Total session cost: ${totalCost.toFixed(4)}
            </span>
          </div>
        </div>
      )}

      {/* Help Section */}
      <div className="mt-8 bg-gray-50 dark:bg-gray-800 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          How to Use Basic Oracle
        </h3>
        <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
          <div className="flex items-start space-x-3">
            <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center text-xs font-bold">1</div>
            <p>Choose your oracle (Web Search or Weather Data)</p>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center text-xs font-bold">2</div>
            <p>Type your question in simple, clear language</p>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center text-xs font-bold">3</div>
            <p>Click "Ask Oracle" - you'll get raw data results in JSON format</p>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center text-xs font-bold">4</div>
            <p>Copy or download the results for your use</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BasicOracleInterface;
