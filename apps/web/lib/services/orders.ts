import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { BaseApiService } from '@/lib/api/base';

// Types
export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT';
export type OrderStatus = 'PENDING' | 'FILLED' | 'PARTIALLY_FILLED' | 'CANCELLED' | 'REJECTED';
export type GoldType = 'PHYSICAL' | 'DIGITAL';
export type Asset = 'XAU' | 'XAG';

export interface Order {
  order_id: string;
  user_id: string;
  order_type: OrderType;
  asset: Asset;
  quantity: number;
  price: number;
  total_amount: number;
  status: OrderStatus;
  created_at: string;
  completed_at: string | null;
  transaction_id: string | null;
}

export interface CreateOrderRequest {
  goldType: GoldType;
  side: OrderSide;
  orderType: OrderType;
  price?: number; // Required for LIMIT orders
  quantity: number;
}

export interface OrdersResponse {
  orders: Order[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface OrderUpdate {
  id: string;
  status: OrderStatus;
  filledQuantity?: number;
  updatedAt: string;
  message?: string;
}

export interface AutoOrderRequest {
  asset: Asset;
  frequency: 'daily' | 'weekly' | 'monthly';
  amount: number;
  start_date: string;
  end_date?: string;
  active: boolean;
}

export interface AutoOrder {
  auto_order_id: string;
  user_id: string;
  asset: Asset;
  frequency: string;
  amount: number;
  start_date: string;
  end_date: string | null;
  active: boolean;
  created_at: string;
  next_execution: string;
}

export interface AutoOrdersResponse {
  auto_orders: AutoOrder[];
  total: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

/**
 * Service for interacting with orders
 */
export class OrdersService extends BaseApiService {
  /**
   * Create a new order
   * @param orderData Order data
   */
  static async createOrder(orderData: CreateOrderRequest): Promise<Order> {
    return this.post<Order>('/api/v1/orders', orderData);
  }

  /**
   * Get a specific order by ID
   * @param orderId Order ID
   */
  static async getOrder(orderId: string): Promise<Order> {
    return this.get<Order>(`/api/v1/orders/${orderId}`);
  }

  /**
   * Get all orders for the authenticated user
   * @param page Page number (1-indexed)
   * @param pageSize Number of items per page
   * @param status Filter by order status
   * @param goldType Filter by gold type
   */
  static async getOrders(
    page = 1,
    pageSize = 10,
    status?: OrderStatus,
    goldType?: GoldType
  ): Promise<OrdersResponse> {
    const queryParams: Record<string, string> = {
      page: page.toString(),
      pageSize: pageSize.toString()
    };

    if (status) {
      queryParams.status = status;
    }

    if (goldType) {
      queryParams.goldType = goldType;
    }

    return this.get<OrdersResponse>('/api/v1/orders', queryParams);
  }

  /**
   * Cancel an order
   * @param orderId Order ID
   */
  static async cancelOrder(orderId: string): Promise<Order> {
    return this.post<Order>(`/api/v1/orders/${orderId}/cancel`, {});
  }
  
  /**
   * Format order status for display
   * @param status Order status
   */
  static formatStatus(status: OrderStatus): string {
    const statusMap: Record<OrderStatus, string> = {
      'PENDING': 'در انتظار',
      'FILLED': 'انجام شده',
      'PARTIALLY_FILLED': 'انجام شده جزئی',
      'CANCELLED': 'لغو شده',
      'REJECTED': 'رد شده'
    };
    
    return statusMap[status] || status;
  }
  
  /**
   * Get CSS class for order status
   * @param status Order status
   */
  static getStatusClass(status: OrderStatus): string {
    const statusClassMap: Record<OrderStatus, string> = {
      'PENDING': 'bg-yellow-100 text-yellow-800',
      'FILLED': 'bg-green-100 text-green-800',
      'PARTIALLY_FILLED': 'bg-blue-100 text-blue-800',
      'CANCELLED': 'bg-gray-100 text-gray-800',
      'REJECTED': 'bg-red-100 text-red-800'
    };
    
    return statusClassMap[status] || 'bg-gray-100 text-gray-800';
  }

  /**
   * Create a new automated order
   * @param autoOrder Automated order details
   * @returns Created automated order
   */
  static async createAutoOrder(autoOrder: AutoOrderRequest): Promise<AutoOrder> {
    return this.post<AutoOrder>('/api/v1/orders/auto', autoOrder);
  }
  
  /**
   * Get automated orders
   * @param activeOnly Filter to show only active orders
   * @returns List of automated orders
   */
  static async getAutoOrders(activeOnly: boolean = false): Promise<AutoOrdersResponse> {
    const queryParams: Record<string, string> = {};
    
    if (activeOnly) {
      queryParams.active_only = 'true';
    }
    
    return this.get<AutoOrdersResponse>('/api/v1/orders/auto', queryParams);
  }
} 