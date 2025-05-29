import { useState, useEffect, useCallback } from 'react';
import { useWebSocket } from './useWebSocket';

export interface GoldPriceUpdate {
  timestamp: number;
  price: number;
  change: number;
  changePercent: number;
  type: string;
}

interface UseGoldPriceOptions {
  initialPrice?: number;
  historyLength?: number;
  autoConnect?: boolean;
}

/**
 * Custom hook for real-time gold price updates via WebSocket
 * 
 * @param url WebSocket URL for price updates
 * @param options Configuration options
 * @returns Gold price state and methods
 */
export const useGoldPrice = (
  url: string = 'wss://api.melligold-nextgen.com/ws/prices',
  options: UseGoldPriceOptions = {}
) => {
  // Default options
  const {
    initialPrice = 3750000,
    historyLength = 60,
    autoConnect = true
  } = options;
  
  // Current price state
  const [currentPrice, setCurrentPrice] = useState<number>(initialPrice);
  const [priceChange, setPriceChange] = useState<number>(0);
  const [priceChangePercent, setPriceChangePercent] = useState<number>(0);
  const [lastUpdate, setLastUpdate] = useState<number>(Date.now());
  const [priceHistory, setPriceHistory] = useState<GoldPriceUpdate[]>([]);
  
  // Use WebSocket hook for connection
  const {
    lastMessage,
    connectionState,
    sendMessage,
    subscribe,
    unsubscribe,
    isConnected,
    reconnect
  } = useWebSocket<GoldPriceUpdate>(url);
  
  // Handle new price message
  const handlePriceUpdate = useCallback((update: GoldPriceUpdate) => {
    // Save new price and calculate changes
    setCurrentPrice(update.price);
    setPriceChange(update.change);
    setPriceChangePercent(update.changePercent);
    setLastUpdate(update.timestamp);
    
    // Add to history and maintain max length
    setPriceHistory(prev => {
      const newHistory = [...prev, update];
      return newHistory.slice(-historyLength);
    });
  }, [historyLength]);
  
  // Process new messages from WebSocket
  useEffect(() => {
    if (lastMessage && lastMessage.type === 'price') {
      handlePriceUpdate(lastMessage);
    }
  }, [lastMessage, handlePriceUpdate]);
  
  // Subscribe to price updates when connected
  useEffect(() => {
    if (isConnected && autoConnect) {
      subscribe('price:ticks');
    }
    
    // Unsubscribe when unmounting
    return () => {
      if (isConnected) {
        unsubscribe('price:ticks');
      }
    };
  }, [isConnected, subscribe, unsubscribe, autoConnect]);
  
  // Request price history when first connected
  useEffect(() => {
    if (isConnected && autoConnect) {
      sendMessage({
        type: 'getPriceHistory',
        count: historyLength
      });
    }
  }, [isConnected, sendMessage, historyLength, autoConnect]);
  
  return {
    currentPrice,
    priceChange,
    priceChangePercent,
    lastUpdate,
    priceHistory,
    connectionState,
    isConnected,
    reconnect
  };
}; 