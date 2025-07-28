import React from 'react';
import { DollarSign, TrendingUp, Calendar } from 'lucide-react';

interface UserBalanceDisplayProps {
  balance?: {
    totalBalance: number;
    usageThisMonth: number;
    period?: string;
  };
}

const UserBalanceDisplay: React.FC<UserBalanceDisplayProps> = ({ 
  balance = {
    totalBalance: 48.51,
    usageThisMonth: 1.49,
    period: 'May 31 - May 31'
  }
}) => {
  // Calculate remaining balance
  const remainingBalance = balance.totalBalance - balance.usageThisMonth;
  
  // Calculate percentage used for progress bar
  const percentageUsed = (balance.usageThisMonth / balance.totalBalance) * 100;

  return (
    <div className="space-y-3">
      {/* Balance Amount */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            ${balance.totalBalance.toFixed(2)}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {balance.period || 'Current Period'}
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm font-medium text-gray-600 dark:text-gray-300">
            Used: ${balance.usageThisMonth.toFixed(2)}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {percentageUsed.toFixed(0)}%
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
        <div 
          className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-300" 
          style={{ width: `${Math.min(percentageUsed, 100)}%` }}
        />
      </div>

      {/* Available Credits */}
      <div className="text-xs text-gray-600 dark:text-gray-400">
        ${remainingBalance.toFixed(2)} of available credits
      </div>
    </div>
  );
};

export default UserBalanceDisplay; 