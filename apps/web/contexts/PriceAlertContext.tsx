'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth0 } from '@/lib/hooks/useAuth0';

// Types for price alerts
export interface PriceAlert {
  id: string;
  userId: string;
  asset: string;
  targetPrice: number;
  condition: 'ABOVE' | 'BELOW' | 'PERCENT_CHANGE_UP' | 'PERCENT_CHANGE_DOWN';
  percentThreshold?: number;
  status: 'ACTIVE' | 'TRIGGERED' | 'EXPIRED' | 'DELETED';
  notificationMethod: 'APP' | 'EMAIL' | 'SMS' | 'PUSH';
  isRepeating: boolean;
  cooldownMinutes: number;
  lastTriggered?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Input for creating price alerts
export interface CreatePriceAlertInput {
  asset: string;
  targetPrice: number;
  condition: 'ABOVE' | 'BELOW' | 'PERCENT_CHANGE_UP' | 'PERCENT_CHANGE_DOWN';
  percentThreshold?: number;
  notificationMethod?: 'APP' | 'EMAIL' | 'SMS' | 'PUSH';
  isRepeating?: boolean;
  cooldownMinutes?: number;
  expiresAt?: string;
}

// Input for updating price alerts
export interface UpdatePriceAlertInput {
  targetPrice?: number;
  condition?: 'ABOVE' | 'BELOW' | 'PERCENT_CHANGE_UP' | 'PERCENT_CHANGE_DOWN';
  percentThreshold?: number;
  notificationMethod?: 'APP' | 'EMAIL' | 'SMS' | 'PUSH';
  isRepeating?: boolean;
  cooldownMinutes?: number;
  expiresAt?: string | null;
  status?: 'ACTIVE' | 'TRIGGERED' | 'EXPIRED' | 'DELETED';
}

// Context interface
interface PriceAlertContextType {
  alerts: PriceAlert[];
  isLoading: boolean;
  error: Error | null;
  createAlert: (input: CreatePriceAlertInput) => Promise<PriceAlert | null>;
  updateAlert: (id: string, input: UpdatePriceAlertInput) => Promise<PriceAlert | null>;
  deleteAlert: (id: string) => Promise<boolean>;
  deleteAllAlerts: () => Promise<boolean>;
  refreshAlerts: () => Promise<void>;
}

// Create context with default values
const PriceAlertContext = createContext<PriceAlertContextType>({
  alerts: [],
  isLoading: false,
  error: null,
  createAlert: async () => null,
  updateAlert: async () => null,
  deleteAlert: async () => false,
  deleteAllAlerts: async () => false,
  refreshAlerts: async () => {},
});

// Hook to use the price alert context
export const usePriceAlerts = () => useContext(PriceAlertContext);

// Provider component
export const PriceAlertProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  
  const { isAuthenticated } = useAuth0();
  
  // Fetch alerts from API
  const fetchAlerts = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/price-alerts');
      
      if (!response.ok) {
        throw new Error('Failed to fetch price alerts');
      }
      
      const data = await response.json();
      setAlerts(data.data || []);
    } catch (err: unknown) {
      console.error('Error fetching price alerts:', err);
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);
  
  // Create a new alert
  const createAlert = async (input: CreatePriceAlertInput): Promise<PriceAlert | null> => {
    if (!isAuthenticated) {
      return null;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/price-alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(input),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create price alert');
      }
      
      const data = await response.json();
      const newAlert = data.data;
      
      setAlerts((prevAlerts) => [...prevAlerts, newAlert]);
      return newAlert;
    } catch (err: unknown) {
      console.error('Error creating price alert:', err);
      setError(err instanceof Error ? err : new Error(String(err)));
      return null;
    } finally {
      setIsLoading(false);
    }
  };
  
  // Update an existing alert
  const updateAlert = async (id: string, input: UpdatePriceAlertInput): Promise<PriceAlert | null> => {
    if (!isAuthenticated) {
      return null;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/price-alerts/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(input),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update price alert');
      }
      
      const data = await response.json();
      const updatedAlert = data.data;
      
      setAlerts((prevAlerts) =>
        prevAlerts.map((alert) => (alert.id === id ? updatedAlert : alert))
      );
      
      return updatedAlert;
    } catch (err: unknown) {
      console.error('Error updating price alert:', err);
      setError(err instanceof Error ? err : new Error(String(err)));
      return null;
    } finally {
      setIsLoading(false);
    }
  };
  
  // Delete an alert
  const deleteAlert = async (id: string): Promise<boolean> => {
    if (!isAuthenticated) {
      return false;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/price-alerts/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete price alert');
      }
      
      setAlerts((prevAlerts) => prevAlerts.filter((alert) => alert.id !== id));
      return true;
    } catch (err: unknown) {
      console.error('Error deleting price alert:', err);
      setError(err instanceof Error ? err : new Error(String(err)));
      return false;
    } finally {
      setIsLoading(false);
    }
  };
  
  // Delete all alerts
  const deleteAllAlerts = async (): Promise<boolean> => {
    if (!isAuthenticated) {
      return false;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/price-alerts?all=true', {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete all price alerts');
      }
      
      setAlerts([]);
      return true;
    } catch (err: unknown) {
      console.error('Error deleting all price alerts:', err);
      setError(err instanceof Error ? err : new Error(String(err)));
      return false;
    } finally {
      setIsLoading(false);
    }
  };
  
  // Refresh alerts
  const refreshAlerts = useCallback(async () => {
    await fetchAlerts();
  }, [fetchAlerts]);
  
  // Load alerts on mount or when authenticated state changes
  useEffect(() => {
    if (isAuthenticated) {
      fetchAlerts();
    }
  }, [isAuthenticated, fetchAlerts]);
  
  const contextValue: PriceAlertContextType = {
    alerts,
    isLoading,
    error,
    createAlert,
    updateAlert,
    deleteAlert,
    deleteAllAlerts,
    refreshAlerts,
  };
  
  return (
    <PriceAlertContext.Provider value={contextValue}>
      {children}
    </PriceAlertContext.Provider>
  );
}; 