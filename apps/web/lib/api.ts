import axios from 'axios';

// Base API URL from environment variables
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

// Create an axios instance
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, // 10 seconds
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

/**
 * Function to setup API auth interceptors
 * This should be called once during app initialization
 * It will automatically attach Auth0 tokens to requests
 */
export const setupApiAuthInterceptors = async (getToken: () => Promise<string>) => {
  // Request interceptor to add token to requests
  api.interceptors.request.use(async (config) => {
    try {
      // Get the access token from Auth0
      const token = await getToken();
      
      // Add the token to the Authorization header
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error getting access token for API request:', error);
      // Continue without token - the API will reject if it needs auth
    }
    
    return config;
  });
};

// Types for API responses
export interface ApiError {
  status: number;
  message: string;
  errors?: Record<string, string[]>;
}

// API endpoints and functions for specific features
export const apiEndpoints = {
  // Auth endpoints
  auth: {
    // Most auth endpoints are now handled by Auth0 directly
    getUser: () => 
      api.get('/auth/user'),
    getMfaStatus: () => 
      api.get('/auth/mfa/status'),
  },
  
  // Wallet endpoints
  wallet: {
    getWallets: () => 
      api.get('/wallet'),
    getTransactions: (currency: string, page = 1, limit = 20) => 
      api.get(`/wallet/transactions/${currency}?page=${page}&limit=${limit}`),
  },
  
  // Orders endpoints
  orders: {
    getOrders: (page = 1, limit = 20) => 
      api.get(`/orders?page=${page}&limit=${limit}`),
    getOrder: (id: string) => 
      api.get(`/orders/${id}`),
    createOrder: (data: { 
      order_type: 'buy' | 'sell'; 
      asset: string; 
      quantity: number; 
      price?: number;
      payment_method_id?: string;
      wallet_address?: string;
    }) => api.post('/orders', data),
    cancelOrder: (id: string) => 
      api.post(`/orders/${id}/cancel`),
  },
  
  // Admin endpoints
  admin: {
    getOrders: (params?: {
      status?: string;
      user_id?: string;
      asset?: string;
      order_type?: string;
      from_date?: string;
      to_date?: string;
      page?: number;
      per_page?: number;
    }) => {
      const query = new URLSearchParams();
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined) {
            query.append(key, String(value));
          }
        });
      }
      return api.get(`/admin/orders?${query.toString()}`);
    },
    getOrder: (id: string) => 
      api.get(`/admin/orders/${id}`),
    updateOrderStatus: (id: string, status: string) => 
      api.put(`/admin/orders/${id}/status`, { status }),
    getUserDetails: (userId: string) =>
      api.get(`/admin/users/${userId}`),
    updateUserStatus: (userId: string, isActive: boolean) =>
      api.patch(`/admin/users/${userId}/status`, { is_active: isActive }),
  },
};

// Error handling helper
export const handleApiError = (error: any): ApiError => {
  // Default error structure
  const apiError: ApiError = {
    status: 500,
    message: 'An unexpected error occurred',
  };
  
  if (axios.isAxiosError(error)) {
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      apiError.status = error.response.status;
      
      if (typeof error.response.data === 'object' && error.response.data !== null) {
        if ('detail' in error.response.data) {
          apiError.message = error.response.data.detail;
        } else if ('message' in error.response.data) {
          apiError.message = error.response.data.message;
        }
        
        if ('errors' in error.response.data) {
          apiError.errors = error.response.data.errors;
        }
      } else {
        apiError.message = error.message;
      }
    } else if (error.request) {
      // The request was made but no response was received
      apiError.status = 0;
      apiError.message = 'No response received from server';
    } else {
      // Something happened in setting up the request that triggered an Error
      apiError.message = error.message;
    }
  } else if (error instanceof Error) {
    apiError.message = error.message;
  }
  
  return apiError;
}; 