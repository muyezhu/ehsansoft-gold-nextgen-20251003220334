import { useState, useEffect, useRef, useCallback } from 'react';

// Define WebSocket connection states
type ConnectionState = 'connecting' | 'open' | 'closing' | 'closed';

// Define options for the WebSocket hook
interface WebSocketOptions {
  reconnectAttempts?: number;
  reconnectInterval?: number;
  pingInterval?: number;
  onOpen?: (event: Event) => void;
  onMessage?: (data: any) => void;
  onError?: (event: Event) => void;
  onClose?: (event: CloseEvent) => void;
}

/**
 * Hook for handling WebSocket connections with automatic reconnection
 * @param url The WebSocket URL to connect to
 * @param options Configuration options
 * @returns WebSocket state and methods
 */
export function useWebSocket<T = any>(url: string, options: WebSocketOptions = {}) {
  const [connectionState, setConnectionState] = useState<ConnectionState>('closed');
  const [lastMessage, setLastMessage] = useState<T | null>(null);
  const [error, setError] = useState<Event | null>(null);
  const [reconnectCount, setReconnectCount] = useState(0);

  // Default options
  const defaultOptions = {
    reconnectAttempts: 5,
    reconnectInterval: 1000,
    pingInterval: 30000,  // 30 seconds
  };

  // Merge default options with provided options
  const mergedOptions = { ...defaultOptions, ...options };
  
  // Refs to store WebSocket instance and timer IDs
  const socketRef = useRef<WebSocket | null>(null);
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Clean up timers
  const cleanupTimers = useCallback(() => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
    
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  // Send a message to the WebSocket server
  const sendMessage = useCallback((data: any) => {
    if (socketRef.current && connectionState === 'open') {
      socketRef.current.send(typeof data === 'string' ? data : JSON.stringify(data));
      return true;
    }
    return false;
  }, [connectionState]);

  // Send a ping message to keep the connection alive
  const sendPing = useCallback(() => {
    sendMessage({ type: 'ping', timestamp: Date.now() });
  }, [sendMessage]);

  // Connect to the WebSocket server
  const connect = useCallback(() => {
    // Clean up any existing connection
    if (socketRef.current) {
      socketRef.current.close();
    }

    // Clean up timers
    cleanupTimers();

    try {
      setConnectionState('connecting');
      
      // Create a new WebSocket connection
      const socket = new WebSocket(url);
      socketRef.current = socket;

      // Set up event handlers
      socket.onopen = (event) => {
        setConnectionState('open');
        setReconnectCount(0);
        setError(null);
        
        // Set up ping interval to keep connection alive
        pingIntervalRef.current = setInterval(sendPing, mergedOptions.pingInterval);
        
        // Call user-provided onOpen handler
        if (mergedOptions.onOpen) {
          mergedOptions.onOpen(event);
        }
      };

      socket.onmessage = (event) => {
        try {
          // Parse JSON message if possible
          const parsedData = JSON.parse(event.data);
          
          // Handle pong responses internally
          if (parsedData.type === 'pong') {
            return;
          }
          
          setLastMessage(parsedData);
          
          // Call user-provided onMessage handler
          if (mergedOptions.onMessage) {
            mergedOptions.onMessage(parsedData);
          }
        } catch (e) {
          // If not JSON, use raw data
          setLastMessage(event.data as unknown as T);
          
          // Call user-provided onMessage handler
          if (mergedOptions.onMessage) {
            mergedOptions.onMessage(event.data);
          }
        }
      };

      socket.onerror = (event) => {
        setError(event);
        
        // Call user-provided onError handler
        if (mergedOptions.onError) {
          mergedOptions.onError(event);
        }
      };

      socket.onclose = (event) => {
        setConnectionState('closed');
        
        // Call user-provided onClose handler
        if (mergedOptions.onClose) {
          mergedOptions.onClose(event);
        }
        
        // Try to reconnect if not at max reconnect attempts
        if (reconnectCount < mergedOptions.reconnectAttempts) {
          setReconnectCount((prev) => prev + 1);
          
          // Exponential backoff: base * 2^retryCount
          const delay = mergedOptions.reconnectInterval * Math.pow(2, Math.min(reconnectCount, 5));
          
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        }
      };

      return () => {
        if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
          socket.close();
        }
        cleanupTimers();
      };
    } catch (err) {
      console.error('Error creating WebSocket:', err);
      setConnectionState('closed');
      setError(err as unknown as Event);
      
      // Try to reconnect if not at max reconnect attempts
      if (reconnectCount < mergedOptions.reconnectAttempts) {
        setReconnectCount((prev) => prev + 1);
        
        // Exponential backoff
        const delay = mergedOptions.reconnectInterval * Math.pow(2, Math.min(reconnectCount, 5));
        
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, delay);
      }
    }
  }, [url, reconnectCount, mergedOptions, cleanupTimers, sendPing]);

  // Connect when the component mounts or URL changes
  useEffect(() => {
    const cleanup = connect();
    
    // Clean up when the component unmounts
    return () => {
      if (typeof cleanup === 'function') {
        cleanup();
      }
      
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      
      cleanupTimers();
    };
  }, [url, connect, cleanupTimers]);

  // Function to manually reconnect
  const reconnect = useCallback(() => {
    setReconnectCount(0);
    connect();
  }, [connect]);

  // Function to close the connection
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      setConnectionState('closing');
      socketRef.current.close();
      socketRef.current = null;
    }
    cleanupTimers();
  }, [cleanupTimers]);

  // Subscribe to a channel (for pub/sub pattern)
  const subscribe = useCallback((channel: string) => {
    return sendMessage({
      type: 'subscribe',
      channel,
      timestamp: Date.now()
    });
  }, [sendMessage]);

  // Unsubscribe from a channel
  const unsubscribe = useCallback((channel: string) => {
    return sendMessage({
      type: 'unsubscribe',
      channel,
      timestamp: Date.now()
    });
  }, [sendMessage]);

  return {
    connectionState,
    lastMessage,
    error,
    sendMessage,
    reconnect,
    disconnect,
    subscribe,
    unsubscribe,
    isConnecting: connectionState === 'connecting',
    isConnected: connectionState === 'open',
    isClosed: connectionState === 'closed' || connectionState === 'closing',
  };
} 