import axios from 'axios';

// Define types for better TypeScript support
interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface Oracle {
  id: string;
  [key: string]: any;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.oraicle.me';

// Create axios instance with auth headers
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
apiClient.interceptors.request.use(
  (config) => {
    // Check if we're in a browser environment before accessing localStorage
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('oraicle_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Rest of the api.ts file remains the same
export const chatApi = {
  // Send message to the AI with optional oracle integrations
  sendMessage: async (messages: Message[], model: string, oracles: Oracle[] = []) => {
    try {
      const response = await apiClient.post('/chat/completions', {
        messages,
        model,
        oracles,
        stream: false,
      });
      return response.data;
    } catch (error: unknown) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'Unknown error occurred';
      console.error('Chat API Error:', errorMessage);
      throw error;
    }
  },
  
  // Get available models
  getModels: async () => {
    try {
      const response = await apiClient.get('/models');
      return response.data;
    } catch (error: unknown) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'Unknown error occurred';
      console.error('Models API Error:', errorMessage);
      throw error;
    }
  },

  // Oracle-specific endpoints
  oracles: {
    webSearch: async (query: string) => {
      try {
        const response = await apiClient.post('/oracles/web-search', { query });
        return response.data;
      } catch (error: unknown) {
        const errorMessage = error instanceof Error 
          ? error.message 
          : 'Unknown error occurred';
        console.error('Web Search Oracle Error:', errorMessage);
        throw error;
      }
    },

    codeInterpreter: async (code: string, language: string) => {
      try {
        const response = await apiClient.post('/oracles/code-interpreter', { code, language });
        return response.data;
      } catch (error: unknown) {
        const errorMessage = error instanceof Error 
          ? error.message 
          : 'Unknown error occurred';
        console.error('Code Interpreter Oracle Error:', errorMessage);
        throw error;
      }
    }
  }
};

export const authApi = {
  // Authentication endpoints
  login: async (email: string, password: string) => {
    try {
      const response = await apiClient.post('/auth/login', { email, password });
      return response.data;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  },
  
  logout: async () => {
    try {
      const response = await apiClient.post('/auth/logout');
      return response.data;
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  },
  
  getCurrentUser: async () => {
    try {
      const response = await apiClient.get('/auth/me');
      return response.data;
    } catch (error) {
      console.error('Get current user error:', error);
      throw error;
    }
  }
};

export const balanceApi = {
  // Get user balance information
  getUserBalance: async () => {
    try {
      const response = await apiClient.get('/user/balance');
      return response.data;
    } catch (error) {
      console.error('Error fetching user balance:', error);
      // Return mock data as fallback during development
      return {
        success: true,
        data: {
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
        }
      };
    }
  },
  
  // Add credits to account
  addCredits: async (amount: number, paymentMethod: string) => {
    try {
      const response = await apiClient.post('/user/balance/add', {
        amount,
        paymentMethod
      });
      return response.data;
    } catch (error) {
      console.error('Error adding credits:', error);
      throw error;
    }
  }
}; 