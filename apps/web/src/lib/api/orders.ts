/**
 * Orders API Client
 * Provides functions to interact with order endpoints
 */

import { fetchWithAuth } from '../utils/fetch';

export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT';
export type OrderStatus = 'PENDING' | 'FILLED' | 'PARTIALLY_FILLED' | 'CANCELLED' | 'REJECTED';
export type GoldType = 'PHYSICAL' | 'DIGITAL';

export interface Order {
  id: string;
  userId: string;
  goldType: GoldType;
  side: OrderSide;
  orderType: OrderType;
  price?: number; // Required for LIMIT orders
  quantity: number;
  filledQuantity: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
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

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

/**
 * Create a new order
 * @param orderData Order data
 */
export async function createOrder(orderData: CreateOrderRequest): Promise<Order> {
  const response = await fetchWithAuth(`${API_BASE}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(orderData),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to create order');
  }
  
  return response.json();
}

/**
 * Get a specific order by ID
 * @param orderId Order ID
 */
export async function getOrder(orderId: string): Promise<Order> {
  const response = await fetchWithAuth(`${API_BASE}/orders/${orderId}`);
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch order');
  }
  
  return response.json();
}

/**
 * Get all orders for the authenticated user
 * @param page Page number (1-indexed)
 * @param pageSize Number of items per page
 * @param status Filter by order status
 * @param goldType Filter by gold type
 */
export async function getOrders(
  page = 1,
  pageSize = 10,
  status?: OrderStatus,
  goldType?: GoldType
): Promise<OrdersResponse> {
  let url = `${API_BASE}/orders?page=${page}&pageSize=${pageSize}`;
  
  if (status) {
    url += `&status=${status}`;
  }
  
  if (goldType) {
    url += `&goldType=${goldType}`;
  }
  
  const response = await fetchWithAuth(url);
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch orders');
  }
  
  return response.json();
}

/**
 * Cancel an order
 * @param orderId Order ID
 */
export async function cancelOrder(orderId: string): Promise<Order> {
  const response = await fetchWithAuth(`${API_BASE}/orders/${orderId}/cancel`, {
    method: 'POST',
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to cancel order');
  }
  
  return response.json();
} 