import { useState, useEffect, useCallback, useRef } from 'react';
import { useWebSocket } from './useWebSocket';
import { PriceData } from '@/lib/services/price';

export interface PriceUpdate {
  type: string;
  data: PriceData;
}

interface UsePriceStreamOptions {
  autoConnect?: boolean;
  onPriceUpdate?: (price: PriceData) => void;
  initialPrice?: PriceData | null;
  fallbackPollingInterval?: number | null;
}

/**
 * Hook for streaming real-time price updates via WebSocket
 * with fallback to API polling
 */
export function usePriceStream(
  url: string = 'wss://api.melligold-nextgen.com/ws/prices',
  options: UsePriceStreamOptions = {}
) {
  const {
    autoConnect = true,
    onPriceUpdate,
    initialPrice = null,
    fallbackPollingInterval = 15000, // 15 seconds
  } = options;

  // Price state
  const [currentPrice, setCurrentPrice] = useState<PriceData | null>(initialPrice);
  const [lastUpdate, setLastUpdate] = useState<number>(Date.now());
  const [priceHistory, setPriceHistory] = useState<PriceData[]>([]);
  
  // Status state
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  // Polling fallback reference
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // WebSocket connection for price updates
  const {
    lastMessage,
    connectionState,
    sendMessage,
    isConnected,
    reconnect,
    subscribe,
    unsubscribe,
    error: wsError
  } = useWebSocket<PriceUpdate>(url, {
    onError: (event) => {
      console.error('WebSocket error:', event);
      setError('Failed to connect to price feed. Using fallback polling.');
      startPolling();
    },
    onClose: () => {
      if (fallbackPollingInterval) {
        startPolling();
      }
    }
  });
  
  // Handle WebSocket errors
  useEffect(() => {
    if (wsError) {
      setError('WebSocket connection error. Using fallback polling.');
      startPolling();
    }
  }, [wsError]);

  // Fallback polling function
  const fetchPriceUpdate = useCallback(async () => {
    try {
      // This would be replaced with an actual API call
      const response = await fetch('/api/v1/prices/current');
      if (!response.ok) throw new Error('Failed to fetch price data');
      
      const data: PriceData = await response.json();
      handlePriceUpdate(data);
    } catch (err) {
      console.error('Error fetching price data:', err);
      setError('Failed to fetch price data');
    }
  }, []);

  // Start fallback polling
  const startPolling = useCallback(() => {
    if (!fallbackPollingInterval) return;
    
    // Clear any existing interval
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }
    
    // Fetch immediately
    fetchPriceUpdate();
    
    // Set up interval
    pollingIntervalRef.current = setInterval(fetchPriceUpdate, fallbackPollingInterval);
  }, [fallbackPollingInterval, fetchPriceUpdate]);

  // Handle price update from WebSocket or polling
  const handlePriceUpdate = useCallback((price: PriceData) => {
    setCurrentPrice(price);
    setLastUpdate(price.last_updated || Date.now());
    setIsLoading(false);
    
    // Add to history with max length of 100
    setPriceHistory(prev => {
      const newHistory = [...prev, price];
      return newHistory.slice(-100);
    });
    
    // Notify external handler if provided
    if (onPriceUpdate) {
      onPriceUpdate(price);
    }
  }, [onPriceUpdate]);

  // Process messages from WebSocket
  useEffect(() => {
    if (lastMessage && lastMessage.type === 'price_update' && lastMessage.data) {
      handlePriceUpdate(lastMessage.data);
      
      // If we're getting WebSocket updates, we can stop polling
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    }
  }, [lastMessage, handlePriceUpdate]);

  // Subscribe to price updates when connected
  useEffect(() => {
    if (isConnected && autoConnect) {
      subscribe('price:ticks');
      
      // Request latest price
      sendMessage({
        type: 'getLatestPrice',
        timestamp: Date.now()
      });
    }
    
    // Unsubscribe when unmounting
    return () => {
      if (isConnected) {
        unsubscribe('price:ticks');
      }
    };
  }, [isConnected, subscribe, unsubscribe, sendMessage, autoConnect]);

  // Cleanup polling interval when unmounting
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);
  
  // If not connected and we have a fallback polling interval, start polling
  useEffect(() => {
    if (!isConnected && fallbackPollingInterval && autoConnect) {
      startPolling();
    }
  }, [isConnected, fallbackPollingInterval, startPolling, autoConnect]);

  // Return price data and connection methods
  return {
    currentPrice,
    lastUpdate,
    priceHistory,
    isLoading,
    error,
    connectionState,
    isConnected,
    reconnect,
    refresh: fetchPriceUpdate
  };
} 