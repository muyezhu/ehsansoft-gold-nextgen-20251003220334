/**
 * Order type representing a gold buy or sell order
 */
export interface Order {
  id: string;
  userId: string;
  userName: string;
  orderType: 'buy' | 'sell';
  goldType: string;
  amount: number;
  weight: number;
  price: number;
  status: 'pending' | 'completed' | 'rejected' | 'canceled';
  createdAt: string;
}

/**
 * Order filters for API queries
 */
export interface OrderFilters {
  status?: 'pending' | 'completed' | 'rejected' | 'canceled';
  userId?: string;
  orderType?: 'buy' | 'sell';
  page?: number;
  limit?: number;
  sortBy?: keyof Order;
  sortOrder?: 'asc' | 'desc';
}

/**
 * Order creation dto
 */
export interface CreateOrderDto {
  orderType: 'buy' | 'sell';
  goldType: string;
  weight: number;
  price: number;
} 