/**
 * Resilient WebSocket service for real-time data with fallback mechanisms.
 * 
 * Key improvements:
 * 1. REST API fallback when WebSockets are unavailable
 * 2. Enhanced reconnection with exponential backoff
 * 3. Offline message queue with replay
 * 4. Connection health monitoring
 * 5. Comprehensive error handling
 * 6. Event logging for debugging
 */

import { toast } from '@/components/ui/use-toast';

// Environment configuration
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const WS_URL = API_URL.replace(/^http/, 'ws');
const REST_FALLBACK_ENABLED = true;

// WebSocket connection states
export enum ConnectionState {
  CONNECTING = 'connecting',
  OPEN = 'open',
  CLOSING = 'closing',
  CLOSED = 'closed',
  ERROR = 'error',
  RECONNECTING = 'reconnecting',
  FALLBACK = 'fallback' // New state for when using REST fallback
}

// Base WebSocket message interface
export interface BaseMessage {
  type: string;
  [key: string]: any;
}

// Different message types
export interface PriceMessage extends BaseMessage {
  type: 'price';
  asset: string;
  price: number;
  change_24h: number;
  change_percent_24h: number;
  timestamp: string;
}

export interface NotificationMessage extends BaseMessage {
  type: 'notification';
  id: string;
  title: string;
  message: string;
  level: 'info' | 'warning' | 'error' | 'success';
  timestamp: number;
  read: boolean;
}

export interface OrderMessage extends BaseMessage {
  type: 'order';
  order_id: string;
  status: string;
  updated_at: string;
}

export interface SystemMessage extends BaseMessage {
  type: 'system';
  event: string;
  timestamp: number;
}

export interface ConnectionMessage extends BaseMessage {
  type: 'connection';
  status: 'connected' | 'disconnected';
  channel: string;
}

export type WebSocketMessage = 
  | PriceMessage 
  | NotificationMessage 
  | OrderMessage 
  | SystemMessage
  | ConnectionMessage;

// WebSocket endpoints
export enum WebSocketEndpoint {
  PRICES = 'prices/stream',
  NOTIFICATIONS = 'user/notifications',
  ORDERS = 'user/orders',
  SYSTEM = 'admin/system'
}

// REST API fallback endpoints
export const REST_ENDPOINTS = {
  [WebSocketEndpoint.PRICES]: '/api/prices',
  [WebSocketEndpoint.NOTIFICATIONS]: '/api/notifications',
  [WebSocketEndpoint.ORDERS]: '/api/orders',
  [WebSocketEndpoint.SYSTEM]: '/api/admin/system-events'
};

// WebSocket options
export interface WebSocketOptions {
  onMessage?: (message: WebSocketMessage) => void;
  onStateChange?: (state: ConnectionState) => void;
  pingInterval?: number; // Milliseconds
  reconnect?: boolean;
  reconnectInterval?: number; // Milliseconds
  maxReconnectAttempts?: number;
  fallbackPollingInterval?: number; // Milliseconds
  enableToasts?: boolean;
  logLevel?: 'debug' | 'info' | 'warn' | 'error' | 'none';
  offlineBufferSize?: number; // Max number of messages to queue when offline
}

/**
 * Client-side diagnostic event logging
 */
class Logger {
  private level: string;
  private context: string;

  constructor(context: string, level: string = 'info') {
    this.level = level;
    this.context = context;
  }

  debug(message: string, ...args: any[]): void {
    if (this.shouldLog('debug')) {
      console.debug(`[${this.context}] ${message}`, ...args);
    }
  }

  info(message: string, ...args: any[]): void {
    if (this.shouldLog('info')) {
      console.info(`[${this.context}] ${message}`, ...args);
    }
  }

  warn(message: string, ...args: any[]): void {
    if (this.shouldLog('warn')) {
      console.warn(`[${this.context}] ${message}`, ...args);
    }
  }

  error(message: string, ...args: any[]): void {
    if (this.shouldLog('error')) {
      console.error(`[${this.context}] ${message}`, ...args);
    }
  }

  private shouldLog(msgLevel: string): boolean {
    const levels = { none: 0, error: 1, warn: 2, info: 3, debug: 4 };
    return levels[msgLevel as keyof typeof levels] <= levels[this.level as keyof typeof levels];
  }
}

/**
 * Enhanced WebSocket client with fallback mechanisms
 */
export class ResilientWebSocketClient {
  private ws: WebSocket | null = null;
  private endpoint: WebSocketEndpoint;
  private token?: string;
  private state: ConnectionState = ConnectionState.CLOSED;
  private pingIntervalId?: number;
  private reconnectTimeoutId?: number;
  private fallbackPollingId?: number;
  private reconnectAttempts: number = 0;
  private options: Required<WebSocketOptions>;
  private lastSuccessfulConnection: number = 0;
  private offlineQueue: WebSocketMessage[] = [];
  private logger: Logger;
  private lastMessageTime: number = 0;
  private healthCheckId?: number;

  // Default options
  private static defaultOptions: Required<WebSocketOptions> = {
    onMessage: () => {},
    onStateChange: () => {},
    pingInterval: 15000, // 15 seconds
    reconnect: true,
    reconnectInterval: 2000, // 2 seconds
    maxReconnectAttempts: 10,
    fallbackPollingInterval: 10000, // 10 seconds
    enableToasts: true,
    logLevel: 'info',
    offlineBufferSize: 50
  };

  constructor(endpoint: WebSocketEndpoint, token?: string, options: WebSocketOptions = {}) {
    this.endpoint = endpoint;
    this.token = token;
    this.options = { ...ResilientWebSocketClient.defaultOptions, ...options };
    this.logger = new Logger(`WebSocket:${endpoint}`, this.options.logLevel);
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
    let url = `${WS_URL}/ws/${this.endpoint}`;
    
    // Add token if provided
    if (this.token && this.endpoint !== WebSocketEndpoint.PRICES) {
      // The token should be added as a query parameter
      url += `?token=${this.token}`;
    }

    this.logger.info(`Connecting to ${url}`);

    try {
      // Create WebSocket
      this.ws = new WebSocket(url);

      // Set up event listeners
      this.ws.onopen = this.handleOpen.bind(this);
      this.ws.onmessage = this.handleMessage.bind(this);
      this.ws.onerror = this.handleError.bind(this);
      this.ws.onclose = this.handleClose.bind(this);
    } catch (error) {
      this.logger.error('Failed to create WebSocket:', error);
      this.handleConnectionFailure();
    }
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
   * @returns True if sent, false if queued or failed
   */
  public send(message: WebSocketMessage | string | object): boolean {
    // If not connected, queue the message for later if it's a WebSocketMessage
    if (
      !this.ws || 
      this.ws.readyState !== WebSocket.OPEN || 
      this.state !== ConnectionState.OPEN
    ) {
      if (typeof message !== 'string' && 'type' in message) {
        this.queueMessageForLaterSending(message as WebSocketMessage);
        return false;
      }
      return false;
    }

    try {
      const data = typeof message === 'string' 
        ? message 
        : JSON.stringify(message);
      
      this.ws.send(data);
      return true;
    } catch (error) {
      this.logger.error('Error sending message:', error);
      return false;
    }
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
   * Force a reconnection attempt
   */
  public forceReconnect(): void {
    this.disconnect();
    this.reconnectAttempts = 0;
    setTimeout(() => {
      this.connect();
    }, 500);
  }

  /**
   * Handle WebSocket open event
   */
  private handleOpen(): void {
    this.updateState(ConnectionState.OPEN);
    this.reconnectAttempts = 0;
    this.lastSuccessfulConnection = Date.now();
    this.lastMessageTime = Date.now();
    
    this.startPingInterval();
    this.startHealthCheck();
    
    this.logger.info('Connection established');
    
    // Process any queued messages
    this.processOfflineQueue();
    
    // Notify user if coming back from a fallback state
    if (this.options.enableToasts && this.fallbackPollingId) {
      toast({
        title: 'Connection Restored',
        description: 'Real-time updates resumed',
        variant: 'default',
      });
    }
    
    // Stop fallback polling if it was active
    this.stopFallbackPolling();
  }

  /**
   * Handle incoming WebSocket messages
   */
  private handleMessage(event: MessageEvent): void {
    try {
      const data = JSON.parse(event.data) as WebSocketMessage;
      this.lastMessageTime = Date.now();
      this.options.onMessage(data);
    } catch (error) {
      this.logger.error('Failed to parse WebSocket message:', error);
    }
  }

  /**
   * Handle WebSocket errors
   */
  private handleError(event: Event): void {
    this.logger.error('WebSocket error:', event);
    // Don't change state here, wait for the close event
  }

  /**
   * Handle WebSocket close event
   */
  private handleClose(event: CloseEvent): void {
    this.logger.warn(`WebSocket closed: ${event.code} ${event.reason}`);
    this.updateState(ConnectionState.CLOSED);
    this.clearTimers();

    // Check if we should attempt to reconnect
    if (this.shouldAttemptReconnect()) {
      this.scheduleReconnect();
    } else {
      this.switchToFallbackMode();
    }
  }

  /**
   * Determine if we should attempt to reconnect
   */
  private shouldAttemptReconnect(): boolean {
    // Don't reconnect if explicitly disabled
    if (!this.options.reconnect) {
      return false;
    }
    
    // Don't exceed max reconnect attempts
    if (this.reconnectAttempts >= this.options.maxReconnectAttempts) {
      return false;
    }
    
    return true;
  }

  /**
   * Schedule a reconnection attempt with exponential backoff
   */
  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    this.updateState(ConnectionState.RECONNECTING);
    
    // Calculate backoff delay: base * (2^attempt) with max of 30 seconds
    const baseDelay = this.options.reconnectInterval;
    const maxDelay = 30000; // 30 seconds
    const exponentialDelay = baseDelay * Math.pow(2, Math.min(this.reconnectAttempts - 1, 4));
    const delay = Math.min(exponentialDelay, maxDelay);
    
    this.logger.info(`Scheduling reconnect in ${delay}ms (attempt ${this.reconnectAttempts}/${this.options.maxReconnectAttempts})`);
    
    // Schedule reconnect
    this.reconnectTimeoutId = window.setTimeout(() => {
      this.connect();
    }, delay);
  }

  /**
   * Handle a complete connection failure by switching to REST API fallback
   */
  private handleConnectionFailure(): void {
    this.logger.warn('Connection failed, switching to fallback mode');
    this.switchToFallbackMode();
  }

  /**
   * Switch to REST API polling fallback mode
   */
  private switchToFallbackMode(): void {
    // Only if fallback is enabled and we have a fallback endpoint
    if (!REST_FALLBACK_ENABLED || !REST_ENDPOINTS[this.endpoint]) {
      this.logger.warn('Fallback not available for this endpoint');
      return;
    }
    
    this.updateState(ConnectionState.FALLBACK);
    
    // Show toast notification
    if (this.options.enableToasts) {
      toast({
        title: 'Connection Issue',
        description: 'Switched to backup connection mode',
        variant: 'default',
      });
    }
    
    // Start polling for updates
    this.startFallbackPolling();
  }

  /**
   * Start polling fallback
   */
  private startFallbackPolling(): void {
    if (this.fallbackPollingId) {
      return; // Already polling
    }
    
    this.pollFallbackEndpoint(); // Poll immediately
    
    // Set up interval for continued polling
    this.fallbackPollingId = window.setInterval(() => {
      this.pollFallbackEndpoint();
    }, this.options.fallbackPollingInterval);
  }

  /**
   * Stop fallback polling
   */
  private stopFallbackPolling(): void {
    if (this.fallbackPollingId) {
      clearInterval(this.fallbackPollingId);
      this.fallbackPollingId = undefined;
    }
  }

  /**
   * Poll the REST API fallback endpoint
   */
  private async pollFallbackEndpoint(): Promise<void> {
    const fallbackUrl = REST_ENDPOINTS[this.endpoint];
    if (!fallbackUrl) return;
    
    try {
      // Construct request URL
      const url = `${API_URL}${fallbackUrl}`;
      
      // Create headers with token if needed
      const headers: HeadersInit = {};
      if (this.token && this.endpoint !== WebSocketEndpoint.PRICES) {
        headers['Authorization'] = `Bearer ${this.token}`;
      }
      
      // Fetch data
      const response = await fetch(url, { headers });
      
      if (response.ok) {
        const data = await response.json();
        
        // Process the data based on the endpoint
        if (Array.isArray(data)) {
          // For endpoints that return arrays of items (notifications, orders)
          data.forEach(item => {
            this.options.onMessage(item);
          });
        } else {
          // For endpoints that return a single object (price data)
          this.options.onMessage(data);
        }
      } else {
        this.logger.error(`Fallback API error: ${response.status} ${response.statusText}`);
      }
    } catch (error) {
      this.logger.error('Error polling fallback API:', error);
    }
  }

  /**
   * Start the ping interval to keep the connection alive
   */
  private startPingInterval(): void {
    if (this.pingIntervalId) {
      clearInterval(this.pingIntervalId);
    }
    
    this.pingIntervalId = window.setInterval(() => {
      this.sendPing();
    }, this.options.pingInterval);
  }

  /**
   * Start health check monitoring
   */
  private startHealthCheck(): void {
    if (this.healthCheckId) {
      clearInterval(this.healthCheckId);
    }
    
    // Check connection health every 30 seconds
    this.healthCheckId = window.setInterval(() => {
      this.checkConnectionHealth();
    }, 30000);
  }

  /**
   * Check if connection is still healthy
   */
  private checkConnectionHealth(): void {
    const now = Date.now();
    
    // If no message received for over 2 minutes, connection might be dead
    if (now - this.lastMessageTime > 120000) {
      this.logger.warn('No messages received for 2 minutes, connection may be dead');
      
      // Force reconnect
      this.forceReconnect();
    }
  }

  /**
   * Send a ping message to keep the connection alive
   */
  private sendPing(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ type: 'ping', timestamp: Date.now() }));
        this.logger.debug('Ping sent');
      } catch (error) {
        this.logger.error('Error sending ping:', error);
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
    
    if (this.reconnectTimeoutId) {
      clearTimeout(this.reconnectTimeoutId);
      this.reconnectTimeoutId = undefined;
    }
    
    if (this.healthCheckId) {
      clearInterval(this.healthCheckId);
      this.healthCheckId = undefined;
    }
  }

  /**
   * Update the connection state and notify listeners
   */
  private updateState(state: ConnectionState): void {
    if (this.state !== state) {
      this.logger.info(`State changed: ${this.state} -> ${state}`);
      this.state = state;
      this.options.onStateChange(state);
    }
  }

  /**
   * Queue a message to be sent when connection is restored
   */
  private queueMessageForLaterSending(message: WebSocketMessage): void {
    // Only queue if we have space
    if (this.offlineQueue.length < this.options.offlineBufferSize) {
      this.offlineQueue.push(message);
      this.logger.debug(`Message queued (queue size: ${this.offlineQueue.length})`);
    } else {
      this.logger.warn('Offline queue full, message discarded');
    }
  }

  /**
   * Process the queue of messages that were sent while offline
   */
  private processOfflineQueue(): void {
    if (this.offlineQueue.length === 0) {
      return;
    }
    
    this.logger.info(`Processing ${this.offlineQueue.length} queued messages`);
    
    // Process each message in order
    while (this.offlineQueue.length > 0) {
      const message = this.offlineQueue.shift();
      if (message) {
        this.send(message);
      }
    }
  }
}

/**
 * Hook-friendly factory function to create a WebSocket connection
 */
export function createWebSocketClient(
  endpoint: WebSocketEndpoint,
  token?: string,
  options: WebSocketOptions = {}
): ResilientWebSocketClient {
  return new ResilientWebSocketClient(endpoint, token, options);
} 