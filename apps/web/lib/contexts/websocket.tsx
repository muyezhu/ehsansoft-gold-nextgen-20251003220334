'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type { ReactNode } from 'react';
import { WebSocketClient, WebSocketEndpoint, ConnectionState } from '../services/websocket';
import type { WebSocketMessage, WebSocketOptions } from '../services/websocket';

// Mock auth hook until we have the real one
// Replace this with the actual import when auth context is available
interface AuthContext {
  token?: string;
}

const useAuth = (): AuthContext => {
  // Mock implementation - replace with actual implementation
  return { token: undefined };
};

// Context interface
interface WebSocketContextValue {
  // Connections
  pricesSocket: WebSocketClient | null;
  notificationsSocket: WebSocketClient | null;
  ordersSocket: WebSocketClient | null;
  
  // Connection states
  pricesState: ConnectionState;
  notificationsState: ConnectionState;
  ordersState: ConnectionState;
  
  // Latest messages
  latestPriceMessage: WebSocketMessage | null;
  latestNotificationMessage: WebSocketMessage | null;
  latestOrderMessage: WebSocketMessage | null;
  
  // Connect/disconnect methods
  connectPrices: () => void;
  disconnectPrices: () => void;
  connectNotifications: () => void;
  disconnectNotifications: () => void;
  connectOrders: () => void;
  disconnectOrders: () => void;
  
  // Connection status
  isAnyConnecting: boolean;
  isAnyConnected: boolean;
}

// Create context
const WebSocketContext = createContext<WebSocketContextValue | undefined>(undefined);

// Provider props
interface WebSocketProviderProps {
  children: ReactNode;
}

export const WebSocketProvider: React.FC<WebSocketProviderProps> = ({ children }) => {
  // Get auth token for authenticated connections
  const { token } = useAuth();
  
  // Socket clients
  const [pricesSocket, setPricesSocket] = useState<WebSocketClient | null>(null);
  const [notificationsSocket, setNotificationsSocket] = useState<WebSocketClient | null>(null);
  const [ordersSocket, setOrdersSocket] = useState<WebSocketClient | null>(null);
  
  // Connection states
  const [pricesState, setPricesState] = useState<ConnectionState>(ConnectionState.CLOSED);
  const [notificationsState, setNotificationsState] = useState<ConnectionState>(ConnectionState.CLOSED);
  const [ordersState, setOrdersState] = useState<ConnectionState>(ConnectionState.CLOSED);
  
  // Latest messages
  const [latestPriceMessage, setLatestPriceMessage] = useState<WebSocketMessage | null>(null);
  const [latestNotificationMessage, setLatestNotificationMessage] = useState<WebSocketMessage | null>(null);
  const [latestOrderMessage, setLatestOrderMessage] = useState<WebSocketMessage | null>(null);
  
  // Create WebSocket for prices
  const connectPrices = useCallback(() => {
    if (pricesSocket?.getState() !== ConnectionState.CLOSED) {
      return;
    }
    
    const options: WebSocketOptions = {
      onMessage: (message) => {
        setLatestPriceMessage(message);
      },
      onStateChange: (state) => {
        setPricesState(state);
      }
    };
    
    const socket = new WebSocketClient(WebSocketEndpoint.PRICES, undefined, options);
    setPricesSocket(socket);
    socket.connect();
  }, [pricesSocket]);
  
  // Disconnect prices WebSocket
  const disconnectPrices = useCallback(() => {
    if (pricesSocket) {
      pricesSocket.disconnect();
      setPricesSocket(null);
    }
  }, [pricesSocket]);
  
  // Create WebSocket for notifications
  const connectNotifications = useCallback(() => {
    if (!token || notificationsSocket?.getState() !== ConnectionState.CLOSED) {
      return;
    }
    
    const options: WebSocketOptions = {
      onMessage: (message) => {
        setLatestNotificationMessage(message);
      },
      onStateChange: (state) => {
        setNotificationsState(state);
      }
    };
    
    const socket = new WebSocketClient(WebSocketEndpoint.NOTIFICATIONS, token, options);
    setNotificationsSocket(socket);
    socket.connect();
  }, [token, notificationsSocket]);
  
  // Disconnect notifications WebSocket
  const disconnectNotifications = useCallback(() => {
    if (notificationsSocket) {
      notificationsSocket.disconnect();
      setNotificationsSocket(null);
    }
  }, [notificationsSocket]);
  
  // Create WebSocket for orders
  const connectOrders = useCallback(() => {
    if (!token || ordersSocket?.getState() !== ConnectionState.CLOSED) {
      return;
    }
    
    const options: WebSocketOptions = {
      onMessage: (message) => {
        setLatestOrderMessage(message);
      },
      onStateChange: (state) => {
        setOrdersState(state);
      }
    };
    
    const socket = new WebSocketClient(WebSocketEndpoint.ORDERS, token, options);
    setOrdersSocket(socket);
    socket.connect();
  }, [token, ordersSocket]);
  
  // Disconnect orders WebSocket
  const disconnectOrders = useCallback(() => {
    if (ordersSocket) {
      ordersSocket.disconnect();
      setOrdersSocket(null);
    }
  }, [ordersSocket]);
  
  // Update token for authenticated connections when it changes
  useEffect(() => {
    if (token) {
      if (notificationsSocket) {
        notificationsSocket.updateToken(token);
      }
      
      if (ordersSocket) {
        ordersSocket.updateToken(token);
      }
    } else {
      // Disconnect authenticated sockets if token is removed
      disconnectNotifications();
      disconnectOrders();
    }
  }, [token, notificationsSocket, ordersSocket, disconnectNotifications, disconnectOrders]);
  
  // Clean up on unmount
  useEffect(() => {
    return () => {
      disconnectPrices();
      disconnectNotifications();
      disconnectOrders();
    };
  }, [disconnectPrices, disconnectNotifications, disconnectOrders]);
  
  // Derived state
  const isAnyConnecting = 
    pricesState === ConnectionState.CONNECTING || 
    notificationsState === ConnectionState.CONNECTING || 
    ordersState === ConnectionState.CONNECTING;
    
  const isAnyConnected = 
    pricesState === ConnectionState.OPEN || 
    notificationsState === ConnectionState.OPEN || 
    ordersState === ConnectionState.OPEN;
  
  // Context value
  const value: WebSocketContextValue = {
    // Connections
    pricesSocket,
    notificationsSocket,
    ordersSocket,
    
    // Connection states
    pricesState,
    notificationsState,
    ordersState,
    
    // Latest messages
    latestPriceMessage,
    latestNotificationMessage,
    latestOrderMessage,
    
    // Connect/disconnect methods
    connectPrices,
    disconnectPrices,
    connectNotifications,
    disconnectNotifications,
    connectOrders,
    disconnectOrders,
    
    // Connection status
    isAnyConnecting,
    isAnyConnected
  };
  
  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
};

// Custom hook to use the WebSocket context
export const useWebSocket = (): WebSocketContextValue => {
  const context = useContext(WebSocketContext);
  
  if (context === undefined) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  
  return context;
};

// Helper hook to use price updates
export const usePriceUpdates = (
  onMessage?: (message: WebSocketMessage) => void,
  autoConnect: boolean = true
) => {
  const { 
    connectPrices, 
    disconnectPrices, 
    pricesState, 
    latestPriceMessage 
  } = useWebSocket();
  
  // Call onMessage callback when a new price message is received
  useEffect(() => {
    if (latestPriceMessage && onMessage) {
      onMessage(latestPriceMessage);
    }
  }, [latestPriceMessage, onMessage]);
  
  // Auto-connect if enabled
  useEffect(() => {
    if (autoConnect) {
      connectPrices();
    }
    
    return () => {
      if (autoConnect) {
        disconnectPrices();
      }
    };
  }, [autoConnect, connectPrices, disconnectPrices]);
  
  return {
    isConnected: pricesState === ConnectionState.OPEN,
    isConnecting: pricesState === ConnectionState.CONNECTING,
    connect: connectPrices,
    disconnect: disconnectPrices,
    connectionState: pricesState,
    latestMessage: latestPriceMessage
  };
};

// Helper hook to use notification updates
export const useNotificationUpdates = (
  onMessage?: (message: WebSocketMessage) => void,
  autoConnect: boolean = true
) => {
  const {
    connectNotifications,
    disconnectNotifications,
    notificationsState,
    latestNotificationMessage
  } = useWebSocket();
  
  // Call onMessage callback when a new notification message is received
  useEffect(() => {
    if (latestNotificationMessage && onMessage) {
      onMessage(latestNotificationMessage);
    }
  }, [latestNotificationMessage, onMessage]);
  
  // Auto-connect if enabled
  useEffect(() => {
    if (autoConnect) {
      connectNotifications();
    }
    
    return () => {
      if (autoConnect) {
        disconnectNotifications();
      }
    };
  }, [autoConnect, connectNotifications, disconnectNotifications]);
  
  return {
    isConnected: notificationsState === ConnectionState.OPEN,
    isConnecting: notificationsState === ConnectionState.CONNECTING,
    connect: connectNotifications,
    disconnect: disconnectNotifications,
    connectionState: notificationsState,
    latestMessage: latestNotificationMessage
  };
};

// Helper hook to use order updates
export const useOrderUpdates = (
  onMessage?: (message: WebSocketMessage) => void,
  autoConnect: boolean = true
) => {
  const {
    connectOrders,
    disconnectOrders,
    ordersState,
    latestOrderMessage
  } = useWebSocket();
  
  // Call onMessage callback when a new order message is received
  useEffect(() => {
    if (latestOrderMessage && onMessage) {
      onMessage(latestOrderMessage);
    }
  }, [latestOrderMessage, onMessage]);
  
  // Auto-connect if enabled
  useEffect(() => {
    if (autoConnect) {
      connectOrders();
    }
    
    return () => {
      if (autoConnect) {
        disconnectOrders();
      }
    };
  }, [autoConnect, connectOrders, disconnectOrders]);
  
  return {
    isConnected: ordersState === ConnectionState.OPEN,
    isConnecting: ordersState === ConnectionState.CONNECTING,
    connect: connectOrders,
    disconnect: disconnectOrders,
    connectionState: ordersState,
    latestMessage: latestOrderMessage
  };
}; 