import React, { createContext, useContext, useState, ReactNode } from 'react';
import { authApi } from '../services/api';

// Define types for better TypeScript support
interface AuthContextType {
  user: any | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const login = async (email: string, password: string) => {
    // For demo purposes, we'll just accept any credentials
    setUser({ email });
    setIsAuthenticated(true);
    // In a real app, you would make an API call here
  };

  const logout = async () => {
    setUser(null);
    setIsAuthenticated(false);
    // In a real app, you would make an API call here
  };

  const value = {
    user,
    login,
    logout,
    isAuthenticated
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}; 