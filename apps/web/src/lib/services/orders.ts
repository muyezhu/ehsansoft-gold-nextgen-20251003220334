import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

// Types
export type OrderType = 'buy' | 'sell';
export type Asset = 'XAU' | 'XAG';
export type OrderStatus = 'pending' | 'completed' | 'cancelled' | 'failed';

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

export interface OrdersResponse {
  orders: Order[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateOrderRequest {
  order_type: OrderType;
  asset: Asset;
  quantity: number;
  price?: number;
  payment_method?: string;
  wallet_address?: string;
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

export const OrdersService = {
  /**
   * Create a new order
   * @param order Order details
   * @returns Created order
   */
  async createOrder(order: CreateOrderRequest): Promise<Order> {
    const supabase = createClientComponentClient();
    const { data: auth } = await supabase.auth.getSession();
    
    if (!auth.session) {
      throw new Error('User not authenticated');
    }
    
    const response = await fetch(`${API_URL}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${auth.session.access_token}`
      },
      body: JSON.stringify(order)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to create order');
    }
    
    return response.json();
  },
  
  /**
   * Get order history with pagination and filters
   * @param page Page number
   * @param pageSize Items per page
   * @param filters Optional filters
   * @returns Paginated order history
   */
  async getOrders(
    page: number = 1,
    pageSize: number = 10,
    filters?: {
      order_type?: OrderType;
      asset?: Asset;
      status?: OrderStatus;
      from_date?: string;
      to_date?: string;
    }
  ): Promise<OrdersResponse> {
    const supabase = createClientComponentClient();
    const { data: auth } = await supabase.auth.getSession();
    
    if (!auth.session) {
      throw new Error('User not authenticated');
    }
    
    const queryParams = new URLSearchParams({
      page: page.toString(),
      page_size: pageSize.toString()
    });
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          queryParams.append(key, value.toString());
        }
      });
    }
    
    const response = await fetch(`${API_URL}/orders?${queryParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${auth.session.access_token}`
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to fetch orders');
    }
    
    return response.json();
  },
  
  /**
   * Get a specific order by ID
   * @param orderId Order ID
   * @returns Order details
   */
  async getOrder(orderId: string): Promise<Order> {
    const supabase = createClientComponentClient();
    const { data: auth } = await supabase.auth.getSession();
    
    if (!auth.session) {
      throw new Error('User not authenticated');
    }
    
    const response = await fetch(`${API_URL}/orders/${orderId}`, {
      headers: {
        'Authorization': `Bearer ${auth.session.access_token}`
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to fetch order');
    }
    
    return response.json();
  },
  
  /**
   * Cancel a pending order
   * @param orderId Order ID
   * @returns Updated order
   */
  async cancelOrder(orderId: string): Promise<Order> {
    const supabase = createClientComponentClient();
    const { data: auth } = await supabase.auth.getSession();
    
    if (!auth.session) {
      throw new Error('User not authenticated');
    }
    
    const response = await fetch(`${API_URL}/orders/${orderId}/cancel`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${auth.session.access_token}`
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to cancel order');
    }
    
    return response.json();
  },
  
  /**
   * Create a new automated order
   * @param autoOrder Automated order details
   * @returns Created automated order
   */
  async createAutoOrder(autoOrder: AutoOrderRequest): Promise<AutoOrder> {
    const supabase = createClientComponentClient();
    const { data: auth } = await supabase.auth.getSession();
    
    if (!auth.session) {
      throw new Error('User not authenticated');
    }
    
    const response = await fetch(`${API_URL}/orders/auto`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${auth.session.access_token}`
      },
      body: JSON.stringify(autoOrder)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to create automated order');
    }
    
    return response.json();
  },
  
  /**
   * Get automated orders
   * @param activeOnly Filter to show only active orders
   * @returns List of automated orders
   */
  async getAutoOrders(activeOnly: boolean = false): Promise<AutoOrdersResponse> {
    const supabase = createClientComponentClient();
    const { data: auth } = await supabase.auth.getSession();
    
    if (!auth.session) {
      throw new Error('User not authenticated');
    }
    
    const queryParams = new URLSearchParams();
    if (activeOnly) {
      queryParams.append('active_only', 'true');
    }
    
    const response = await fetch(`${API_URL}/orders/auto?${queryParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${auth.session.access_token}`
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to fetch automated orders');
    }
    
    return response.json();
  }
}; 