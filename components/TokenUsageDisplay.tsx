import React, { useState, useEffect, useRef } from 'react';
import { 
  Zap, ChevronDown, ChevronUp, Database, BarChart2, 
  Shield, Search, Code, Cloud, Calculator, X, Cpu
} from 'lucide-react';
import { useChat } from '../contexts/ChatContext';
import { Button } from './ui/button';
import { useTranslation } from 'react-i18next';

// Add this type for usage data
interface UsageBreakdown {
  model: string;
  tokens: number;
  cost: number;
  calls: number;
}

interface OracleUsage {
  name: string;
  calls: number;
  tokens: number;
  cost: number;
}

// Add more meaningful oracle tracking types
interface OracleMetrics {
  name: string;
  calls: number;
  tokens: {
    input: number;
    output: number;
    total: number;
  };
  cost: {
    api: number;  // External API cost
    tokens: number;  // Token cost associated with this oracle
    total: number;
  };
  avgResponseTime: number;  // in ms
  successRate: number;  // percentage
  lastUsed: Date;
}

// Add this calculation helper type
interface CostEstimate {
  tokens: {
    input: number;
    output: number;
    total: number;
  };
  cost: {
    model: number;
    oracles: number;
    total: number;
  };
}

const TokenUsageDisplay = () => {
  const { tokenUsage, selectedModel, enabledOracles } = useChat();
  const [showCalculator, setShowCalculator] = useState(false);
  const [estimateModel, setEstimateModel] = useState("DeepSeek-R1-Distil-Llama-70B");
  const [estimateOracles, setEstimateOracles] = useState<string[]>([]);
  const [messageLength, setMessageLength] = useState("medium");
  const [estimatedResults, setEstimatedResults] = useState<CostEstimate | null>(null);
  const [showOracleDropdown, setShowOracleDropdown] = useState(false);
  const [showAutoCollapseNotice, setShowAutoCollapseNotice] = useState(false);
  const { t } = useTranslation();
  
  // Account balance - in a real app, this would come from your API
  const accountBalance = 50.00;
  const remainingBalance = accountBalance - tokenUsage.cost.total;
  
  // Actual oracle metrics - this data would come from API in production
  const oracleMetrics: OracleMetrics[] = [
    { 
      name: 'web-search', 
      calls: 12, 
      tokens: { input: 2240, output: 6000, total: 8240 },
      cost: { api: 0.0032, tokens: 0.0050, total: 0.0082 },
      avgResponseTime: 720,
      successRate: 98.5,
      lastUsed: new Date()
    },
    { 
      name: 'code-interpreter', 
      calls: 5, 
      tokens: { input: 840, output: 2700, total: 3540 },
      cost: { api: 0.0, tokens: 0.0042, total: 0.0042 },
      avgResponseTime: 450,
      successRate: 100,
      lastUsed: new Date(Date.now() - 600000)
    },
  ];
  
  // Calculate total oracle costs
  const totalOracleCalls = oracleMetrics.reduce((sum, oracle) => sum + oracle.calls, 0);
  const totalOracleCost = oracleMetrics.reduce((sum, oracle) => sum + oracle.cost.total, 0);
  
  const formatNumber = (num: number) => {
    return num.toLocaleString(undefined, { maximumFractionDigits: 2 });
  };
  
  const formatCurrency = (amount: number) => {
    // Use 4 decimal places for all values
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 4,
      maximumFractionDigits: 4
    }).format(amount);
  };
  
  // Get oracle icon
  const getOracleIcon = (oracleId: string) => {
    switch(oracleId) {
      case 'web-search': return <Search className="h-full w-full text-blue-500" />;
      case 'code-interpreter': return <Code className="h-full w-full text-green-500" />;
      case 'weather': return <Cloud className="h-full w-full text-sky-500" />;
      case 'stock-data': return <BarChart2 className="h-full w-full text-purple-500" />;
      case 'brave-search': return <Search className="h-full w-full text-orange-500" />;
      default: return <Shield className="h-full w-full text-gray-500" />;
    }
  };
  
  // Sample model pricing data
  const modelPricing = {
    "DeepSeek-R1-Distil-Llama-70B": { input: 0.0000015, output: 0.0000020 },
    "Llama-3.1-70B-Instruct": { input: 0.0000025, output: 0.0000030 },
    "Llama-3-8B": { input: 0.0000010, output: 0.0000012 },
  };
  
  // Sample oracle pricing
  const oraclePricing = {
    "web-search": { apiCost: 0.00025, tokenMultiplier: 1.5 },
    "code-interpreter": { apiCost: 0, tokenMultiplier: 1.8 },
    "weather": { apiCost: 0.0001, tokenMultiplier: 1.1 },
    "stock-data": { apiCost: 0.0004, tokenMultiplier: 1.3 },
    "brave-search": { apiCost: 0.00020, tokenMultiplier: 1.4 },
  };
  
  // Calculate cost estimate based on selected parameters
  const calculateEstimate = () => {
    // Token count estimation based on message length
    let baseInputTokens = 0;
    let baseOutputTokens = 0;
    
    switch(messageLength) {
      case "short":
        baseInputTokens = 100;
        baseOutputTokens = 250;
        break;
      case "medium":
        baseInputTokens = 300;
        baseOutputTokens = 750;
        break;
      case "long":
        baseInputTokens = 800;
        baseOutputTokens = 1500;
        break;
    }
    
    // Adjust token counts based on oracle usage
    let totalInputTokens = baseInputTokens;
    let totalOutputTokens = baseOutputTokens;
    let oracleCost = 0;
    
    // Log oracle selections to help debug
    console.log("Selected oracles:", estimateOracles);
    console.log("Selected model:", estimateModel);
    
    estimateOracles.forEach(oracle => {
      const pricing = oraclePricing[oracle as keyof typeof oraclePricing];
      if (pricing) {
        console.log(`Adding pricing for oracle ${oracle}:`, pricing);
        // Oracles increase token usage due to additional context
        totalOutputTokens += baseOutputTokens * (pricing.tokenMultiplier - 1);
        oracleCost += pricing.apiCost;
      }
    });
    
    // Calculate costs based on selected model
    const modelPrice = modelPricing[estimateModel as keyof typeof modelPricing];
    if (!modelPrice) {
      console.error(`Model pricing not found for ${estimateModel}`);
      return;
    }
    
    const inputCost = totalInputTokens * modelPrice.input;
    const outputCost = totalOutputTokens * modelPrice.output;
    const modelCost = inputCost + outputCost;
    
    const totalCost = modelCost + oracleCost;
    
    console.log("Calculation results:", {
      tokens: {
        input: totalInputTokens,
        output: totalOutputTokens
      },
      costs: {
        model: modelCost,
        oracles: oracleCost,
        total: totalCost
      }
    });
    
    // Set results
    setEstimatedResults({
      tokens: {
        input: Math.round(totalInputTokens),
        output: Math.round(totalOutputTokens),
        total: Math.round(totalInputTokens + totalOutputTokens)
      },
      cost: {
        model: modelCost,
        oracles: oracleCost,
        total: totalCost
      }
    });
    
    // Show auto-collapse notification
    setShowAutoCollapseNotice(true);
    
    // Auto-collapse the estimator after delay
    setTimeout(() => {
      setShowAutoCollapseNotice(false);
      setTimeout(() => {
        setShowCalculator(false);
      }, 500);
    }, 2500);
  };
  
  // Toggle oracle selection
  const toggleOracle = (oracleId: string) => {
    if (estimateOracles.includes(oracleId)) {
      setEstimateOracles(estimateOracles.filter(id => id !== oracleId));
    } else {
      setEstimateOracles([...estimateOracles, oracleId]);
    }
  };
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Create a more robust check to see if click is outside dropdown
      const dropdownElement = document.querySelector('.oracle-dropdown-container');
      if (showOracleDropdown && dropdownElement && !dropdownElement.contains(event.target as Node)) {
        setShowOracleDropdown(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showOracleDropdown]);
  
  // Add a safety check to avoid the "cannot read properties of undefined" error
  if (!tokenUsage || !tokenUsage.cost) {
    return (
      <div className="token-usage-container p-4 bg-gray-50 rounded-lg">
        <h3 className="text-sm font-medium mb-2">Token Usage</h3>
        <p className="text-xs text-gray-500">No usage data available yet</p>
      </div>
    );
  }
  
  // Normal rendering with existing data
  const { input, output, total } = tokenUsage;
  const cost = tokenUsage.cost?.total || 0;
  
  return (
    <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
      <h3 className="text-sm font-medium mb-2">
        {t('tokenUsage.tokenUsage')}
      </h3>
      
      <div className="grid grid-cols-3 gap-2 text-sm mb-2">
        <div>
          <div className="font-medium">{t('tokenUsage.input')}</div>
          <div>{input || 0}</div>
        </div>
        <div>
          <div className="font-medium">{t('tokenUsage.output')}</div>
          <div>{output || 0}</div>
        </div>
        <div>
          <div className="font-medium">{t('tokenUsage.total')}</div>
          <div>{total || 0}</div>
        </div>
      </div>
      <div className="text-xs mt-2">
        <span className="font-medium">{t('tokenUsage.estimatedCost', { cost: cost.toFixed(6) })}</span>
      </div>
    </div>
  );
};

export default TokenUsageDisplay; 