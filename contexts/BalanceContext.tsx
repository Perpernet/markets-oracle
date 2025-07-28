import React, { ReactNode, createContext, useContext, useState, useEffect } from 'react';
import { balanceApi } from '../services/api';
import { UserBalance } from '../types';

type BalanceContextType = {
  balance: UserBalance | null;
  isLoading: boolean;
  error: string | null;
  refreshBalance: () => Promise<void>;
  addCredits: (amount: number, paymentMethod: string) => Promise<boolean>;
};

const BalanceContext = createContext<BalanceContextType | undefined>(undefined);

export const useBalance = () => {
  const context = useContext(BalanceContext);
  if (context === undefined) {
    throw new Error('useBalance must be used within a BalanceProvider');
  }
  return context;
};

// Mock data for development
const mockBalance: UserBalance = {
  totalBalance: 50.00,
  freeCredits: 10.00,
  paidCredits: 40.00,
  usageThisMonth: 1.488,
  billingPeriod: {
    start: new Date(new Date().setDate(1)),
    end: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0),
  },
  lastUpdated: new Date(),
  lowBalanceWarning: false,
};

interface BalanceProviderProps {
  children: ReactNode;
}

export const BalanceProvider = ({ children }: BalanceProviderProps) => {
  const [balance, setBalance] = useState<UserBalance | null>(mockBalance);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshBalance = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // This would call the actual API in production
      // const response = await balanceApi.getUserBalance();
      // setBalance(response.data);
      
      // For now, just simulate an API call with mock data
      setTimeout(() => {
        setBalance(mockBalance);
        setIsLoading(false);
      }, 500);
    } catch (err) {
      setError('Failed to load balance information');
      setIsLoading(false);
    }
  };

  const addCredits = async (amount: number, paymentMethod: string) => {
    setIsLoading(true);
    try {
      // This would call the actual API in production
      // await balanceApi.addCredits(amount, paymentMethod);
      // await refreshBalance();
      
      // For now, just simulate an API call with mock data
      setTimeout(() => {
        setBalance({
          ...balance!,
          totalBalance: balance!.totalBalance + amount,
          paidCredits: balance!.paidCredits + amount,
          lastUpdated: new Date()
        });
        setIsLoading(false);
      }, 500);
      return true;
    } catch (err) {
      setError('Failed to add credits');
      setIsLoading(false);
      return false;
    }
  };

  // Load balance on initial mount
  useEffect(() => {
    refreshBalance();
  }, []);

  return (
    <BalanceContext.Provider
      value={{
        balance,
        isLoading,
        error,
        refreshBalance,
        addCredits
      }}
    >
      {children}
    </BalanceContext.Provider>
  );
}; 