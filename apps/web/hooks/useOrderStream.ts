import { useState, useEffect, useCallback, useRef } from 'react';
import { useWebSocket } from './useWebSocket';
import { Order, OrderStatus, OrderUpdate } from '@/lib/services/orders';
import { toast } from '@/components/ui/use-toast';

export interface OrderStreamUpdate {
  type: string;
  data: OrderUpdate;
}

interface UseOrderStreamOptions {
  autoConnect?: boolean;
  onOrderUpdate?: (update: OrderUpdate) => void;
  showToasts?: boolean;
}

/**
 * Hook for streaming real-time order updates via WebSocket
 */
export function useOrderStream(
  url: string = 'wss://api.melligold-nextgen.com/ws/orders',
  options: UseOrderStreamOptions = {}
) {
  const {
    autoConnect = true,
    onOrderUpdate,
    showToasts = true,
  } = options;

  // Order updates state
  const [orderUpdates, setOrderUpdates] = useState<OrderUpdate[]>([]);
  const [lastUpdate, setLastUpdate] = useState<number>(Date.now());
  
  // Status state
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // WebSocket connection for order updates
  const {
    lastMessage,
    connectionState,
    sendMessage,
    isConnected,
    reconnect,
    subscribe,
    unsubscribe,
    error: wsError
  } = useWebSocket<OrderStreamUpdate>(url, {
    onError: (event) => {
      console.error('WebSocket error:', event);
      setError('Failed to connect to order updates stream');
    }
  });

  // Handle WebSocket errors
  useEffect(() => {
    if (wsError) {
      setError('WebSocket connection error');
    }
  }, [wsError]);

  // Process messages from WebSocket
  useEffect(() => {
    if (lastMessage && lastMessage.type === 'order_update' && lastMessage.data) {
      const update = lastMessage.data;
      
      // Add to updates history
      setOrderUpdates(prev => {
        const newUpdates = [...prev, update];
        return newUpdates.slice(-20); // Keep last 20 updates
      });
      
      setLastUpdate(Date.now());
      
      // Notify external handler if provided
      if (onOrderUpdate) {
        onOrderUpdate(update);
      }
      
      // Show toast notification if enabled
      if (showToasts) {
        const statusMessage = getStatusMessage(update.status);
        toast({
          title: 'Order Status Update',
          description: `Order #${update.id.slice(0, 8)}: ${statusMessage}`,
          variant: update.status === 'FILLED' ? 'default' : 
                  update.status === 'REJECTED' || update.status === 'CANCELLED' ? 'destructive' : 
                  'default'
        });
      }
    }
  }, [lastMessage, onOrderUpdate, showToasts]);

  // Subscribe to order updates when connected
  useEffect(() => {
    if (isConnected && autoConnect) {
      subscribe('orders:updates');
      
      // Request latest order status
      sendMessage({
        type: 'getOrderUpdates',
        timestamp: Date.now()
      });
    }
    
    // Unsubscribe when unmounting
    return () => {
      if (isConnected) {
        unsubscribe('orders:updates');
      }
    };
  }, [isConnected, subscribe, unsubscribe, sendMessage, autoConnect]);

  // Helper function to get human-readable status message
  const getStatusMessage = (status: OrderStatus): string => {
    switch (status) {
      case 'PENDING':
        return 'Your order is now pending';
      case 'FILLED':
        return 'Your order has been filled';
      case 'PARTIALLY_FILLED':
        return 'Your order has been partially filled';
      case 'CANCELLED':
        return 'Your order has been cancelled';
      case 'REJECTED':
        return 'Your order has been rejected';
      default:
        return `Order status: ${status}`;
    }
  };

  // Return order data and connection methods
  return {
    orderUpdates,
    lastUpdate,
    isLoading,
    error,
    connectionState,
    isConnected,
    reconnect
  };
} 