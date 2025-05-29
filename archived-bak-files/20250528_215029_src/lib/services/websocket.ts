/**
 * WebSocket service for real-time data.
 * Handles connections to different WebSocket endpoints.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// WebSocket connection states
export enum ConnectionState {
  CONNECTING = 'connecting',
  OPEN = 'open',
  CLOSING = 'closing',
  CLOSED = 'closed',
  ERROR = 'error'
}

// Base WebSocket message interface
export interface BaseMessage {
  type: string;
  [key: string]: any;
}

// Price update message
export interface PriceMessage extends BaseMessage {
  type: 'price';
  asset: string;
  price: number;
  change_24h: number;
  change_percent_24h: number;
  timestamp: string;
}

// Notification message
export interface NotificationMessage extends BaseMessage {
  type: 'notification';
  title: string;
  message: string;
  level: 'info' | 'warning' | 'error' | 'success';
  timestamp: number;
}

// Order update message
export interface OrderMessage extends BaseMessage {
  type: 'order';
  order_id: string;
  status: string;
  updated_at: string;
}

// System message
export interface SystemMessage extends BaseMessage {
  type: 'system';
  event: string;
  timestamp: number;
}

// Connection message
export interface ConnectionMessage extends BaseMessage {
  type: 'connection';
  status: 'connected' | 'disconnected';
  channel: string;
}

// Pong message
export interface PongMessage extends BaseMessage {
  type: 'pong';
}

export type WebSocketMessage = 
  | PriceMessage 
  | NotificationMessage 
  | OrderMessage 
  | SystemMessage
  | ConnectionMessage
  | PongMessage;

// WebSocket endpoints
export enum WebSocketEndpoint {
  PRICES = 'prices',
  NOTIFICATIONS = 'notifications',
  ORDERS = 'orders',
  SYSTEM = 'system'
}

// WebSocket options
export interface WebSocketOptions {
  onMessage?: (message: WebSocketMessage) => void;
  onStateChange?: (state: ConnectionState) => void;
  pingInterval?: number; // Milliseconds
  reconnect?: boolean;
  reconnectInterval?: number; // Milliseconds
  maxReconnectAttempts?: number;
}

export class WebSocketClient {
  private ws: WebSocket | null = null;
  private endpoint: WebSocketEndpoint;
  private token?: string;
  private state: ConnectionState = ConnectionState.CLOSED;
  private pingIntervalId?: number;
  private reconnectTimeoutId?: number;
  private reconnectAttempts: number = 0;
  private options: Required<WebSocketOptions>;

  // Default options
  private static defaultOptions: Required<WebSocketOptions> = {
    onMessage: () => {},
    onStateChange: () => {},
    pingInterval: 15000, // 15 seconds
    reconnect: true,
    reconnectInterval: 5000, // 5 seconds
    maxReconnectAttempts: 5
  };

  constructor(endpoint: WebSocketEndpoint, token?: string, options: WebSocketOptions = {}) {
    this.endpoint = endpoint;
    this.token = token;
    this.options = { ...WebSocketClient.defaultOptions, ...options };
  }

  /**
   * Connect to the WebSocket server
   */
  public connect(): void {
    if (this.ws?.readyState === WebSocket.CONNECTING || this.ws?.readyState === WebSocket.OPEN) {
      return;
    }

    // Set state to connecting
    this.updateState(ConnectionState.CONNECTING);

    // Create URL
    let url = `${API_URL.replace('http', 'ws')}/ws/${this.endpoint}`;
    
    // Add token if provided
    if (this.token && this.endpoint !== WebSocketEndpoint.PRICES) {
      url += `?token=${this.token}`;
    }

    // Create WebSocket
    this.ws = new WebSocket(url);

    // Set up event listeners
    this.ws.onopen = this.handleOpen.bind(this);
    this.ws.onmessage = this.handleMessage.bind(this);
    this.ws.onerror = this.handleError.bind(this);
    this.ws.onclose = this.handleClose.bind(this);
  }

  /**
   * Disconnect from the WebSocket server
   */
  public disconnect(): void {
    if (!this.ws) {
      return;
    }

    this.updateState(ConnectionState.CLOSING);
    this.clearTimers();
    this.ws.close();
  }

  /**
   * Send a message to the server
   * @param message Message to send
   */
  public send(message: string | object): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('WebSocket is not connected');
      return;
    }

    const data = typeof message === 'string' ? message : JSON.stringify(message);
    this.ws.send(data);
  }

  /**
   * Get the current connection state
   */
  public getState(): ConnectionState {
    return this.state;
  }

  /**
   * Update the token used for authentication
   * @param token New authentication token
   */
  public updateToken(token: string): void {
    this.token = token;
    
    // Reconnect if already connected
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.disconnect();
      this.connect();
    }
  }

  /**
   * Handle WebSocket open event
   */
  private handleOpen(): void {
    this.updateState(ConnectionState.OPEN);
    this.reconnectAttempts = 0;
    this.startPingInterval();
  }

  /**
   * Handle incoming WebSocket messages
   */
  private handleMessage(event: MessageEvent): void {
    try {
      const data = JSON.parse(event.data) as WebSocketMessage;
      this.options.onMessage(data);
    } catch (error) {
      console.error('Failed to parse WebSocket message:', error);
    }
  }

  /**
   * Handle WebSocket errors
   */
  private handleError(error: Event): void {
    console.error('WebSocket error:', error);
    this.updateState(ConnectionState.ERROR);
  }

  /**
   * Handle WebSocket close event
   */
  private handleClose(event: CloseEvent): void {
    this.updateState(ConnectionState.CLOSED);
    this.clearTimers();

    // Attempt to reconnect if enabled
    if (this.options.reconnect && this.reconnectAttempts < this.options.maxReconnectAttempts) {
      this.reconnectAttempts++;
      this.reconnectTimeoutId = window.setTimeout(() => {
        this.connect();
      }, this.options.reconnectInterval);
    }
  }

  /**
   * Update the connection state and notify listeners
   */
  private updateState(state: ConnectionState): void {
    this.state = state;
    this.options.onStateChange(state);
  }

  /**
   * Start the ping interval to keep the connection alive
   */
  private startPingInterval(): void {
    this.clearTimers();
    this.pingIntervalId = window.setInterval(() => {
      this.send('ping');
    }, this.options.pingInterval);
  }

  /**
   * Clear all timers
   */
  private clearTimers(): void {
    if (this.pingIntervalId) {
      clearInterval(this.pingIntervalId);
      this.pingIntervalId = undefined;
    }
    
    if (this.reconnectTimeoutId) {
      clearTimeout(this.reconnectTimeoutId);
      this.reconnectTimeoutId = undefined;
    }
  }
} 