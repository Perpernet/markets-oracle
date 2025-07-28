import React from 'react';
import { DollarSign, TrendingUp } from 'lucide-react';

interface CostDisplayProps {
  inputCost: number;
  outputCost: number;
  totalCost: number;
  formattedCost: string;
  tokens?: {
    input: number;
    output: number;
    total: number;
  };
}

const CostDisplay: React.FC<CostDisplayProps> = ({ 
  inputCost, 
  outputCost, 
  totalCost, 
  formattedCost,
  tokens 
}) => {
  return (
    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 mt-2">
      <div className="flex items-center space-x-2 mb-2">
        <DollarSign className="w-4 h-4 text-blue-600 dark:text-blue-400" />
        <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
          Usage Cost: {formattedCost}
        </span>
      </div>
      
      {tokens && (
        <div className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
          <div className="flex justify-between">
            <span>Input ({tokens.input.toLocaleString()} tokens):</span>
            <span>${inputCost.toFixed(4)}</span>
          </div>
          <div className="flex justify-between">
            <span>Output ({tokens.output.toLocaleString()} tokens):</span>
            <span>${outputCost.toFixed(4)}</span>
          </div>
          <div className="flex justify-between font-medium border-t border-blue-200 dark:border-blue-700 pt-1">
            <span>Total:</span>
            <span>{formattedCost}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default CostDisplay; 