import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface Order {
  id: string;
  customer: string;
  amount: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt?: string;
}

interface OrderStats {
  pending: number;
  processing: number;
  completed: number;
  cancelled: number;
  total: number;
  totalValue: number;
}

interface RealTimeOrderFeedProps {
  maxItems?: number;
  className?: string;
  onStatsChange?: (stats: OrderStats) => void;
  onConnectionChange?: (connected: boolean) => void;
}

export function RealTimeOrderFeed({
  maxItems = 20,
  className,
  onStatsChange,
  onConnectionChange,
}: RealTimeOrderFeedProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<OrderStats>({
    pending: 0,
    processing: 0,
    completed: 0,
    cancelled: 0,
    total: 0,
    totalValue: 0,
  });
  
  const eventSourceRef = useRef<EventSource | null>(null);

  // Calculate stats whenever orders change
  useEffect(() => {
    const newStats = orders.reduce(
      (acc, order) => {
        acc[order.status]++;
        acc.total++;
        acc.totalValue += order.amount;
        return acc;
      },
      {
        pending: 0,
        processing: 0,
        completed: 0,
        cancelled: 0,
        total: 0,
        totalValue: 0,
      } as OrderStats
    );
    
    setStats(newStats);
    
    if (onStatsChange) {
      onStatsChange(newStats);
    }
  }, [orders, onStatsChange]);

  // Handle SSE connection
  useEffect(() => {
    // Connect to the SSE endpoint
    const connectSSE = () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
      
      const eventSource = new EventSource('/api/admin/orders/sse');
      eventSourceRef.current = eventSource;
      
      eventSource.addEventListener('connection', (e) => {
        const data = JSON.parse(e.data);
        setConnected(data.connected);
        setLoading(false);
        if (onConnectionChange) {
          onConnectionChange(data.connected);
        }
      });
      
      eventSource.addEventListener('order', (e) => {
        const order = JSON.parse(e.data);
        setOrders((currentOrders) => {
          // Check if this order already exists
          const exists = currentOrders.some((o) => o.id === order.id);
          
          if (exists) {
            // Update the existing order
            return currentOrders.map((o) => 
              o.id === order.id ? { ...o, ...order } : o
            );
          } else {
            // Add the new order to the beginning of the array and limit the total items
            return [order, ...currentOrders].slice(0, maxItems);
          }
        });
      });
      
      eventSource.addEventListener('update', (e) => {
        const update = JSON.parse(e.data);
        
        setOrders((currentOrders) => 
          currentOrders.map((order) => 
            order.id === update.id ? { ...order, ...update } : order
          )
        );
      });
      
      eventSource.onerror = (error) => {
        console.error('SSE Error:', error);
        setConnected(false);
        if (onConnectionChange) {
          onConnectionChange(false);
        }
        
        // Try to reconnect after a delay
        setTimeout(() => {
          connectSSE();
        }, 5000);
      };
    };
    
    connectSSE();
    
    // Clean up on unmount
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [maxItems, onConnectionChange]);
  
  // Status badge color mapping
  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      processing: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    
    return colors[status] || 'bg-gray-100 text-gray-800';
  };
  
  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };
  
  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    }).format(date);
  };
  
  return (
    <Card className={cn('w-full', className)}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Real-time Order Feed
          <Badge variant={connected ? 'default' : 'destructive'}>
            {connected ? 'Connected' : 'Disconnected'}
          </Badge>
        </CardTitle>
        <CardDescription>
          Live updates of orders as they come in
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[500px] pr-4">
          {loading ? (
            // Loading skeleton
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="mb-4 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))
          ) : orders.length === 0 ? (
            <div className="flex items-center justify-center h-40">
              <p className="text-muted-foreground">No orders received yet.</p>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="mb-4 rounded-md border p-4 transition-colors hover:bg-muted/50"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-medium">Order #{order.id}</h4>
                    <p className="text-sm text-muted-foreground">
                      {order.customer} - {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <Badge className={getStatusColor(order.status)}>
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </Badge>
                </div>
                <div className="mt-2">
                  <p className="font-semibold">{formatCurrency(order.amount)}</p>
                  {order.updatedAt && (
                    <p className="text-xs text-muted-foreground">
                      Updated: {formatDate(order.updatedAt)}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}