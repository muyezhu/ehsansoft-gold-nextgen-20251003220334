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

  // For development purposes, we'll simulate API responses with mock data
  // In production, this would be a real API call
  if (process.env.NODE_ENV === 'development') {
    return mockGetOrders(params);
  }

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
  // For development purposes, we'll simulate API responses with mock data
  if (process.env.NODE_ENV === 'development') {
    return mockGetOrderById(id);
  }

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
  // For development purposes, we'll simulate API responses with mock data
  if (process.env.NODE_ENV === 'development') {
    return mockApproveOrder(id);
  }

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
  // For development purposes, we'll simulate API responses with mock data
  if (process.env.NODE_ENV === 'development') {
    return mockRejectOrder(id);
  }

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

// Mock data for development purposes
const mockOrders: Order[] = [
  {
    id: 'order-1',
    userId: 'user-1',
    userName: 'محمد احمدی',
    orderType: 'buy',
    goldType: '24k',
    amount: 125000000,
    weight: 5.2,
    price: 24500000,
    status: 'pending',
    createdAt: '2025-04-12T08:30:00Z',
  },
  {
    id: 'order-2',
    userId: 'user-2',
    userName: 'علی حسینی',
    orderType: 'sell',
    goldType: '24k',
    amount: 97500000,
    weight: 3.9,
    price: 25000000,
    status: 'completed',
    createdAt: '2025-04-11T15:45:00Z',
  },
  {
    id: 'order-3',
    userId: 'user-3',
    userName: 'زهرا کریمی',
    orderType: 'buy',
    goldType: '18k',
    amount: 150000000,
    weight: 7.5,
    price: 20000000,
    status: 'rejected',
    createdAt: '2025-04-11T12:20:00Z',
  },
  {
    id: 'order-4',
    userId: 'user-4',
    userName: 'رضا محمدی',
    orderType: 'buy',
    goldType: '24k',
    amount: 75000000,
    weight: 3.0,
    price: 25000000,
    status: 'pending',
    createdAt: '2025-04-10T09:15:00Z',
  },
  {
    id: 'order-5',
    userId: 'user-5',
    userName: 'مریم عباسی',
    orderType: 'sell',
    goldType: '18k',
    amount: 45000000,
    weight: 2.25,
    price: 20000000,
    status: 'completed',
    createdAt: '2025-04-09T14:30:00Z',
  },
];

// Mock implementation of getOrders for development
function mockGetOrders(params: any): Promise<{ orders: Order[]; total: number }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      let filteredOrders = [...mockOrders];

      // Apply filters
      if (params.status) {
        filteredOrders = filteredOrders.filter(order => order.status === params.status);
      }
      
      if (params.userId) {
        filteredOrders = filteredOrders.filter(order => order.userId === params.userId);
      }
      
      if (params.orderType) {
        filteredOrders = filteredOrders.filter(order => order.orderType === params.orderType);
      }

      // Apply sorting
      if (params.sortBy) {
        const sortField = params.sortBy as keyof Order;
        const sortOrder = params.sortOrder === 'desc' ? -1 : 1;
        
        filteredOrders.sort((a, b) => {
          if (a[sortField] < b[sortField]) return -1 * sortOrder;
          if (a[sortField] > b[sortField]) return 1 * sortOrder;
          return 0;
        });
      }

      // Apply pagination
      const page = params.page || 1;
      const limit = params.limit || 10;
      const start = (page - 1) * limit;
      const end = start + limit;
      const paginatedOrders = filteredOrders.slice(start, end);

      resolve({
        orders: paginatedOrders,
        total: filteredOrders.length,
      });
    }, 500); // Simulate network delay
  });
}

// Mock implementation of getOrderById for development
function mockGetOrderById(id: string): Promise<Order> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const order = mockOrders.find(order => order.id === id);
      
      if (order) {
        resolve(order);
      } else {
        reject(new Error('Order not found'));
      }
    }, 300);
  });
}

// Mock implementation of approveOrder for development
function mockApproveOrder(id: string): Promise<Order> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const orderIndex = mockOrders.findIndex(order => order.id === id);
      
      if (orderIndex !== -1) {
        const updatedOrder = {
          ...mockOrders[orderIndex],
          status: 'completed' as const,
        };
        
        // Update the mock data
        mockOrders[orderIndex] = updatedOrder;
        
        resolve(updatedOrder);
      } else {
        reject(new Error('Order not found'));
      }
    }, 300);
  });
}

// Mock implementation of rejectOrder for development
function mockRejectOrder(id: string): Promise<Order> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const orderIndex = mockOrders.findIndex(order => order.id === id);
      
      if (orderIndex !== -1) {
        const updatedOrder = {
          ...mockOrders[orderIndex],
          status: 'rejected' as const,
        };
        
        // Update the mock data
        mockOrders[orderIndex] = updatedOrder;
        
        resolve(updatedOrder);
      } else {
        reject(new Error('Order not found'));
      }
    }, 300);
  });
} 