"use client";

import { useState, useEffect } from 'react';

interface User {
  id: string;
  name: string;
  email: string;
  // Add other user properties as needed
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Check if user is already authenticated on mount
    checkAuthStatus();
  }, []);

  // Check authentication status
  const checkAuthStatus = async () => {
    try {
      setIsLoading(true);
      
      // In a real implementation, call API endpoint to verify session/token
      // For now, simulating with mock data and local storage check
      const mockUser = localStorage.getItem('mockUser');
      
      if (mockUser) {
        setUser(JSON.parse(mockUser));
      } else {
        // For demo purposes, create a mock user
        const demoUser = {
          id: "user_123",
          name: "کاربر آزمایشی",
          email: "user@example.com"
        };
        
        localStorage.setItem('mockUser', JSON.stringify(demoUser));
        setUser(demoUser);
      }
      
      setError(null);
    } catch (err) {
      console.error("Auth check failed:", err);
      setError("خطا در بررسی وضعیت احراز هویت");
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Login function
  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      
      // In a real implementation, call login API endpoint
      // For now, simulating successful login with mock data
      const mockUser = {
        id: "user_123",
        name: "کاربر آزمایشی",
        email
      };
      
      localStorage.setItem('mockUser', JSON.stringify(mockUser));
      localStorage.setItem('mockToken', 'mock_jwt_token_123');
      
      setUser(mockUser);
      setError(null);
      
      return true;
    } catch (err) {
      console.error("Login failed:", err);
      setError("ورود ناموفق بود. لطفا مجدد تلاش کنید");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    try {
      setIsLoading(true);
      
      // In a real implementation, call logout API endpoint
      // For now, just clear local storage
      localStorage.removeItem('mockUser');
      localStorage.removeItem('mockToken');
      
      setUser(null);
      setError(null);
      
      return true;
    } catch (err) {
      console.error("Logout failed:", err);
      setError("خروج ناموفق بود");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Get authentication token
  const getToken = async (): Promise<string> => {
    // In a real implementation, retrieve token from secure storage or refresh if needed
    // For now, just return mock token from local storage
    return localStorage.getItem('mockToken') || '';
  };

  // Register new user
  const register = async (name: string, email: string, password: string) => {
    try {
      setIsLoading(true);
      
      // In a real implementation, call register API endpoint
      // For now, simulating successful registration with mock data
      const mockUser = {
        id: "user_" + Date.now(),
        name,
        email
      };
      
      localStorage.setItem('mockUser', JSON.stringify(mockUser));
      localStorage.setItem('mockToken', 'mock_jwt_token_' + Date.now());
      
      setUser(mockUser);
      setError(null);
      
      return true;
    } catch (err) {
      console.error("Registration failed:", err);
      setError("ثبت نام ناموفق بود. لطفا مجدد تلاش کنید");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    user,
    isLoading,
    error,
    login,
    logout,
    register,
    getToken,
    checkAuthStatus
  };
} 