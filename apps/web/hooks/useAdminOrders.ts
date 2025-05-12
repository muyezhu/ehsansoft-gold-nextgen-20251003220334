import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as adminOrdersApi from '../lib/api/adminOrders';
import type { Order, OrderFilters } from '../types/order';

/**
 * Hook to fetch orders with filtering, sorting and pagination
 */
export function useOrders(filters: OrderFilters = {}) {
  return useQuery({
    queryKey: ['orders', filters],
    queryFn: () => adminOrdersApi.getOrders(filters),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60, // 1 minute
  });
}

/**
 * Hook to fetch a single order by ID
 */
export function useOrder(id: string | null) {
  return useQuery({
    queryKey: ['order', id],
    queryFn: () => (id ? adminOrdersApi.getOrderById(id) : null),
    enabled: !!id,
    staleTime: 1000 * 60, // 1 minute
  });
}

/**
 * Hook to approve an order
 */
export function useApproveOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderId: string) => adminOrdersApi.approveOrder(orderId),
    onSuccess: (updatedOrder) => {
      queryClient.invalidateQueries({
        queryKey: ['order', updatedOrder.id]
      });
      
      queryClient.setQueryData<{ orders: Order[]; total: number } | undefined>(
        ['orders'],
        (oldData) => {
          if (!oldData) return undefined;
          
          return {
            ...oldData,
            orders: oldData.orders.map(order => 
              order.id === updatedOrder.id ? updatedOrder : order
            ),
          };
        }
      );
    },
  });
}

/**
 * Hook to reject an order
 */
export function useRejectOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderId: string) => adminOrdersApi.rejectOrder(orderId),
    onSuccess: (updatedOrder) => {
      queryClient.invalidateQueries({
        queryKey: ['order', updatedOrder.id]
      });
      
      queryClient.setQueryData<{ orders: Order[]; total: number } | undefined>(
        ['orders'],
        (oldData) => {
          if (!oldData) return undefined;
          
          return {
            ...oldData,
            orders: oldData.orders.map(order => 
              order.id === updatedOrder.id ? updatedOrder : order
            ),
          };
        }
      );
    },
  });
}

/**
 * Hook that polls for new pending orders
 */
export function usePendingOrdersPolling(enabled = true) {
  return useQuery({
    queryKey: ['orders', { status: 'pending' }],
    queryFn: () => adminOrdersApi.getOrders({ status: 'pending' }),
    refetchInterval: enabled ? 10000 : false, // Poll every 10 seconds if enabled
    staleTime: 5000, // Consider data stale after 5 seconds
  });
} 