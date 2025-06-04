import { Order } from '../../types/order';

// Base URL for API requests
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

// Default fetch options including credentials and headers
const defaultOptions: RequestInit = {
  credentials: 'include',
  headers: {
    'Content-Type': 'application/json',
  },
};

/**
 * Fetches a list of orders with optional filters
 */
export async function getOrders(params: {
  status?: 'pending' | 'completed' | 'rejected' | 'canceled';
  userId?: string;
  orderType?: 'buy' | 'sell';
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
} = {}): Promise<{ orders: Order[]; total: number }> {
  const queryParams = new URLSearchParams();
  
  // Add all params to the query string
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) {
      queryParams.append(key, value.toString());
    }
  });


  const response = await fetch(
    `${API_BASE_URL}/admin/orders?${queryParams.toString()}`,
    {
      ...defaultOptions,
      method: 'GET',
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch orders');
  }

  return await response.json();
}

/**
 * Fetches a single order by ID
 */
export async function getOrderById(id: string): Promise<Order> {

  const response = await fetch(`${API_BASE_URL}/admin/orders/${id}`, {
    ...defaultOptions,
    method: 'GET',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch order');
  }

  return await response.json();
}

/**
 * Approves an order
 */
export async function approveOrder(id: string): Promise<Order> {

  const response = await fetch(`${API_BASE_URL}/admin/orders/${id}/approve`, {
    ...defaultOptions,
    method: 'POST',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to approve order');
  }

  return await response.json();
}

/**
 * Rejects an order
 */
export async function rejectOrder(id: string): Promise<Order> {

  const response = await fetch(`${API_BASE_URL}/admin/orders/${id}/reject`, {
    ...defaultOptions,
    method: 'POST',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to reject order');
  }

  return await response.json();
}
