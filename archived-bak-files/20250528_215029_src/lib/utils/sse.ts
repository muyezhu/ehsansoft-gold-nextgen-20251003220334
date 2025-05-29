/**
 * Utility functions for handling Server-Sent Events (SSE) in the frontend.
 */

/**
 * Options for SSE connection
 */
export type SSEOptions = {
  /** Handler for when the connection is established */
  onOpen?: () => void;
  /** Handler for when the connection is closed */
  onClose?: () => void;
  /** Handler for connection errors */
  onError?: (error: Event) => void;
  /** Default handler for events without specific handlers */
  onMessage?: (event: MessageEvent) => void;
  /** Whether to auto-reconnect on connection loss */
  autoReconnect?: boolean;
  /** Delay before reconnecting (milliseconds) */
  reconnectDelay?: number;
  /** Maximum number of reconnect attempts */
  maxReconnectAttempts?: number;
  /** Query parameters to add to the SSE URL */
  params?: Record<string, string>;
};

/**
 * Default options for SSE connection
 */
const defaultOptions: SSEOptions = {
  autoReconnect: true,
  reconnectDelay: 1000,
  maxReconnectAttempts: 5,
  params: {},
};

/**
 * Class for managing SSE connections
 */
export class SSEClient {
  private eventSource: EventSource | null = null;
  private url: string;
  private options: SSEOptions;
  private reconnectAttempts = 0;
  private eventHandlers: Record<string, (event: MessageEvent) => void> = {};
  private clientId: string | null = null;

  /**
   * Create a new SSE client
   * 
   * @param url Base URL for SSE endpoint
   * @param options SSE connection options
   */
  constructor(url: string, options: SSEOptions = {}) {
    this.url = url;
    this.options = { ...defaultOptions, ...options };
  }

  /**
   * Connect to the SSE endpoint
   */
  connect(): void {
    if (this.eventSource) {
      this.disconnect();
    }

    let queryParams = new URLSearchParams();
    
    // Add client ID if we have one from previous connection
    if (this.clientId) {
      queryParams.append('client_id', this.clientId);
    }
    
    // Add custom params
    if (this.options.params) {
      Object.entries(this.options.params).forEach(([key, value]) => {
        queryParams.append(key, value);
      });
    }
    
    // Build URL with query params
    const fullUrl = `${this.url}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    
    // Create event source
    this.eventSource = new EventSource(fullUrl);
    
    // Add event listeners
    this.eventSource.onopen = () => {
      this.reconnectAttempts = 0;
      if (this.options.onOpen) {
        this.options.onOpen();
      }
    };
    
    this.eventSource.onerror = (event) => {
      if (this.options.onError) {
        this.options.onError(event);
      }
      
      this.handleError();
    };
    
    // Add default message handler
    this.eventSource.onmessage = (event) => {
      if (this.options.onMessage) {
        this.options.onMessage(event);
      }
    };
    
    // Add handler for the connection event
    this.addEventListener('connected', (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.client_id) {
          this.clientId = data.client_id;
        }
      } catch (error) {
        console.error('Error parsing connected event data', error);
      }
    });
    
    // Add registered event handlers
    Object.entries(this.eventHandlers).forEach(([event, handler]) => {
      this.eventSource?.addEventListener(event, handler);
    });
  }

  /**
   * Disconnect from the SSE endpoint
   */
  disconnect(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
      
      if (this.options.onClose) {
        this.options.onClose();
      }
    }
  }

  /**
   * Add an event listener for a specific event type
   * 
   * @param event Event name
   * @param handler Event handler
   */
  addEventListener(event: string, handler: (event: MessageEvent) => void): void {
    this.eventHandlers[event] = handler;
    
    if (this.eventSource) {
      this.eventSource.addEventListener(event, handler);
    }
  }

  /**
   * Remove an event listener for a specific event type
   * 
   * @param event Event name
   */
  removeEventListener(event: string): void {
    const handler = this.eventHandlers[event];
    
    if (handler && this.eventSource) {
      this.eventSource.removeEventListener(event, handler);
    }
    
    delete this.eventHandlers[event];
  }

  /**
   * Handle connection errors
   */
  private handleError(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    
    if (this.options.autoReconnect && this.reconnectAttempts < (this.options.maxReconnectAttempts ?? 5)) {
      this.reconnectAttempts++;
      
      const delay = this.options.reconnectDelay ?? 1000;
      setTimeout(() => this.connect(), delay * this.reconnectAttempts);
    } else if (this.options.onClose) {
      this.options.onClose();
    }
  }
}

/**
 * Create a new SSE connection for the admin order feed
 * 
 * @param options SSE connection options
 * @returns SSE client for the admin order feed
 */
export function createAdminOrderFeed(options: SSEOptions = {}): SSEClient {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1';
  const feedUrl = `${apiUrl}/sse/admin/orders`;
  
  return new SSEClient(feedUrl, options);
} 