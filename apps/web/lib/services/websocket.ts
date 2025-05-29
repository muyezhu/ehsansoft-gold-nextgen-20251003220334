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

// Ping message
export interface PingMessage extends BaseMessage {
  type: 'ping';
  id: string;
  timestamp: number;
}

// Pong message
export interface PongMessage extends BaseMessage {
  type: 'pong';
  id: string; // Echo of ping id
  timestamp: number;
}

export type WebSocketMessage = 
  | PriceMessage 
  | NotificationMessage 
  | OrderMessage 
  | SystemMessage
  | ConnectionMessage
  | PingMessage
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
  pongTimeout?: number; // Milliseconds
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
  private pongTimeoutId?: number;
  private healthCheckIntervalId?: number;
  private reconnectTimeoutId?: number;
  private reconnectAttempts: number = 0;
  private options: Required<WebSocketOptions>;
  private lastPingId?: string;
  private lastPingSent: number = 0;
  private lastPongReceived: number = 0;

  // Default options
  private static defaultOptions: Required<WebSocketOptions> = {
    onMessage: () => {},
    onStateChange: () => {},
    pingInterval: 15000, // 15 seconds
    pongTimeout: 10000, // 10 seconds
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
    this.lastPongReceived = Date.now(); // Initialize with current time
    this.startHeartbeat();
  }

  /**
   * Handle incoming WebSocket messages
   */
  private handleMessage(event: MessageEvent): void {
    try {
      let data: WebSocketMessage;
      
      // Handle string messages for backward compatibility
      if (typeof event.data === 'string' && event.data === 'pong') {
        data = {
          type: 'pong',
          id: this.lastPingId || 'unknown',
          timestamp: Date.now()
        };
      } else {
        data = JSON.parse(event.data) as WebSocketMessage;
      }
      
      // Handle pong messages
      if (data.type === 'pong') {
        this.handlePong(data as PongMessage);
      }
      
      // Pass message to handler
      this.options.onMessage(data);
    } catch (error) {
      console.error('Failed to parse WebSocket message:', error);
    }
  }

  /**
   * Handle pong response
   */
  private handlePong(pong: PongMessage): void {
    // Clear pong timeout
    if (this.pongTimeoutId) {
      clearTimeout(this.pongTimeoutId);
      this.pongTimeoutId = undefined;
    }
    
    // Update last pong timestamp
    this.lastPongReceived = Date.now();
    
    // Log for debugging
    console.debug(`WebSocket pong received. Latency: ${this.lastPongReceived - this.lastPingSent}ms`);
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

    console.debug(`WebSocket closed. Code: ${event.code}, Reason: ${event.reason || 'No reason provided'}`);

    // Attempt to reconnect if enabled
    if (this.options.reconnect && this.reconnectAttempts < this.options.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const backoffTime = this.options.reconnectInterval * Math.pow(1.5, this.reconnectAttempts - 1);
      console.debug(`Attempting to reconnect in ${backoffTime}ms (attempt ${this.reconnectAttempts}/${this.options.maxReconnectAttempts})`);
      
      this.reconnectTimeoutId = window.setTimeout(() => {
        this.connect();
      }, backoffTime);
    } else if (this.reconnectAttempts >= this.options.maxReconnectAttempts) {
      console.warn(`Maximum reconnection attempts (${this.options.maxReconnectAttempts}) reached. Giving up.`);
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
   * Start the heartbeat mechanism to keep the connection alive and detect disconnects
   */
  private startHeartbeat(): void {
    this.clearTimers();
    
    // Start ping interval
    this.startPingInterval();
    
    // Start health check interval
    this.healthCheckIntervalId = window.setInterval(() => {
      this.checkConnectionHealth();
    }, this.options.pingInterval);
  }

  /**
   * Start the ping interval to keep the connection alive
   */
  private startPingInterval(): void {
    this.pingIntervalId = window.setInterval(() => {
      this.sendPing();
    }, this.options.pingInterval);
  }

  /**
   * Send a ping message and set up pong timeout
   */
  private sendPing(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }
    
    // Generate ping ID
    this.lastPingId = Math.random().toString(36).substring(2, 15);
    this.lastPingSent = Date.now();
    
    // Send ping message
    const pingMessage: PingMessage = {
      type: 'ping',
      id: this.lastPingId,
      timestamp: this.lastPingSent
    };
    
    this.send(pingMessage);
    console.debug(`WebSocket ping sent. ID: ${this.lastPingId}`);
    
    // Set pong timeout
    this.pongTimeoutId = window.setTimeout(() => {
      console.warn('WebSocket pong timeout - no response received');
      this.handlePongTimeout();
    }, this.options.pongTimeout);
  }

  /**
   * Handle pong timeout - no response received
   */
  private handlePongTimeout(): void {
    console.warn(`No pong response received within ${this.options.pongTimeout}ms`);
    
    // If connection is still open, force close and reconnect
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      console.debug('Closing zombie connection and reconnecting...');
      this.disconnect();
      
      if (this.options.reconnect) {
        this.reconnectAttempts = 0; // Reset attempts since this is an explicit reconnect
        this.connect();
      }
    }
  }

  /**
   * Check connection health based on last pong timestamp
   */
  private checkConnectionHealth(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }
    
    const now = Date.now();
    const timeSinceLastPong = now - this.lastPongReceived;
    
    // If no pong received for 2.5x ping interval, connection might be dead
    if (timeSinceLastPong > this.options.pingInterval * 2.5) {
      console.warn(`No WebSocket activity for ${timeSinceLastPong}ms, connection may be dead`);
      this.disconnect();
      
      if (this.options.reconnect) {
        this.reconnectAttempts = 0; // Reset attempts for health check reconnect
        this.connect();
      }
    }
  }

  /**
   * Clear all timers
   */
  private clearTimers(): void {
    if (this.pingIntervalId) {
      clearInterval(this.pingIntervalId);
      this.pingIntervalId = undefined;
    }
    
    if (this.pongTimeoutId) {
      clearTimeout(this.pongTimeoutId);
      this.pongTimeoutId = undefined;
    }
    
    if (this.healthCheckIntervalId) {
      clearInterval(this.healthCheckIntervalId);
      this.healthCheckIntervalId = undefined;
    }
    
    if (this.reconnectTimeoutId) {
      clearTimeout(this.reconnectTimeoutId);
      this.reconnectTimeoutId = undefined;
    }
  }
} 