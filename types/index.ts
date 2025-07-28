// Update the Message type definition to include optional metadata
interface Message {
  id?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  oracles?: string[]; // Make oracles optional
  metadata?: {
    model?: string;
    timestamp?: string;
    tokens?: number;
    // other metadata properties
  };
}

// Add these interfaces to your types file
export interface UserBalance {
  totalBalance: number;
  freeCredits: number;
  paidCredits: number;
  usageThisMonth: number;
  billingPeriod: {
    start: Date;
    end: Date;
  };
  lastUpdated: Date;
  lowBalanceWarning: boolean;
}

export interface BalanceResponse {
  success: boolean;
  data: UserBalance;
  error?: string;
} 