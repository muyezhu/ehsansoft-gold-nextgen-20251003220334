import { useState, useEffect, useCallback } from 'react';

interface SSEOptions {
  withCredentials?: boolean;
  headers?: Record<string, string>;
  onOpen?: () => void;
  onError?: (error: Event) => void;
}

/**
 * Hook for handling Server-Sent Events (SSE)
 * @param url The URL to connect to
 * @param options Options for the EventSource
 * @returns An object containing the last event, connection status, and error
 */
export function useSSE<T = unknown>(url: string, options: SSEOptions = {}) {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<'connecting' | 'open' | 'closed'>('connecting');
  const [error, setError] = useState<Event | null>(null);

  // Reconnection logic
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 5;
  const retryDelay = 1000 * Math.pow(2, Math.min(retryCount, 4)); // Exponential backoff

  const connect = useCallback(() => {
    if (!url) {
      setStatus('closed');
      return;
    }

    setStatus('connecting');
    let eventSource: EventSource;

    try {
      // Create EventSource with credentials if specified
      if (options.withCredentials) {
        // @ts-ignore: The constructor exists but TypeScript doesn't know about the withCredentials option
        eventSource = new EventSource(url, { withCredentials: true });
      } else {
        eventSource = new EventSource(url);
      }

      // Event handlers
      eventSource.onopen = () => {
        setStatus('open');
        setRetryCount(0);
        if (options.onOpen) options.onOpen();
      };

      eventSource.onerror = (e: Event) => {
        setError(e);
        eventSource.close();
        setStatus('closed');
        
        if (options.onError) options.onError(e);
        
        // Try to reconnect if we haven't exceeded max retries
        if (retryCount < maxRetries) {
          setRetryCount(prev => prev + 1);
          setTimeout(connect, retryDelay);
        }
      };

      // Listen for message events
      eventSource.addEventListener('message', (event: MessageEvent) => {
        try {
          const parsedData = JSON.parse(event.data) as T;
          setData(parsedData);
        } catch (e) {
          // If not JSON, use raw data
          setData(event.data as unknown as T);
        }
      });

      // Cleanup function
      return () => {
        eventSource.close();
        setStatus('closed');
      };
    } catch (err) {
      console.error('Error creating EventSource:', err);
      setStatus('closed');
      setError(err as unknown as Event);
      
      // Try to reconnect if we haven't exceeded max retries
      if (retryCount < maxRetries) {
        setRetryCount(prev => prev + 1);
        setTimeout(connect, retryDelay);
      }
    }
  }, [url, options, retryCount, retryDelay]);

  useEffect(() => {
    const cleanup = connect();
    return () => {
      if (cleanup) cleanup();
    };
  }, [connect]);

  return {
    data,
    status,
    error,
    isConnecting: status === 'connecting',
    isConnected: status === 'open',
    isClosed: status === 'closed',
  };
} 