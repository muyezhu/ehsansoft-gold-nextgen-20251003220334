import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CreateOrderRequest,
  GoldType,
  Order,
  OrderStatus,
  OrdersResponse,
  cancelOrder,
  createOrder,
  getOrder,
  getOrders
} from '@/lib/api/orders';
import { useState } from 'react';
import { toast } from '@/components/ui/use-toast';

// Query keys
export const orderKeys = {
  all: ['orders'] as const,
  lists: () => [...orderKeys.all, 'list'] as const,
  list: (filters?: { status?: OrderStatus; goldType?: GoldType; page?: number; pageSize?: number }) => 
    [...orderKeys.lists(), filters] as const,
  details: () => [...orderKeys.all, 'detail'] as const,
  detail: (id: string) => [...orderKeys.details(), id] as const,
};

/**
 * Hook for fetching a specific order by ID
 */
export function useOrder(orderId: string) {
  return useQuery(
    orderKeys.detail(orderId),
    () => getOrder(orderId),
    {
      enabled: !!orderId,
      staleTime: 10000, // Consider data fresh for 10 seconds
    }
  );
}

/**
 * Hook for fetching orders with pagination and filters
 */
export function useOrders(
  page = 1, 
  pageSize = 10, 
  status?: OrderStatus, 
  goldType?: GoldType
) {
  const [totalPages, setTotalPages] = useState(1);
  
  const query = useQuery(
    orderKeys.list({ status, goldType, page, pageSize }),
    () => getOrders(page, pageSize, status, goldType),
    {
      keepPreviousData: true,
      staleTime: 30000, // Consider data fresh for 30 seconds
      onSuccess: (data: OrdersResponse) => {
        const total = Math.ceil(data.totalCount / pageSize);
        setTotalPages(total > 0 ? total : 1);
      },
    }
  );
  
  return {
    ...query,
    page,
    pageSize,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
    nextPage: () => Math.min(page + 1, totalPages),
    previousPage: () => Math.max(page - 1, 1),
  };
}

/**
 * Hook for creating a new order
 */
export function useCreateOrder() {
  const queryClient = useQueryClient();
  
  return useMutation(
    (orderData: CreateOrderRequest) => createOrder(orderData),
    {
      onSuccess: (data) => {
        // Invalidate orders list to refetch
        queryClient.invalidateQueries(orderKeys.lists());
        // Add the new order to the cache
        queryClient.setQueryData(orderKeys.detail(data.id), data);
        // Show success message
        toast({
          title: 'Order created',
          description: `Your ${data.side.toLowerCase()} order has been submitted.`,
          variant: 'default',
        });
      },
      onError: (error: Error) => {
        // Show error message
        toast({
          title: 'Order failed',
          description: error.message || 'Unable to create order. Please try again.',
          variant: 'destructive',
        });
      },
    }
  );
}

/**
 * Hook for cancelling an order
 */
export function useCancelOrder() {
  const queryClient = useQueryClient();
  
  return useMutation(
    (orderId: string) => cancelOrder(orderId),
    {
      onSuccess: (data) => {
        // Invalidate orders list to refetch
        queryClient.invalidateQueries(orderKeys.lists());
        // Update the order in the cache
        queryClient.setQueryData(orderKeys.detail(data.id), data);
        // Show success message
        toast({
          title: 'Order cancelled',
          description: 'Your order has been cancelled successfully.',
          variant: 'default',
        });
      },
      onError: (error: Error) => {
        // Show error message
        toast({
          title: 'Cancellation failed',
          description: error.message || 'Unable to cancel order. Please try again.',
          variant: 'destructive',
        });
      },
    }
  );
} 