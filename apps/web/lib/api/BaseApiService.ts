import { createHeadersWithRequestId, getCurrentRequestId } from '@/lib/utils/requestId';
import { getTokenSilently } from '@/lib/auth/auth0Client';

// Global token cache
let cachedToken: string | null = null;
let tokenExpiryTime: number | null = null;

interface ApiResponse<T = any> {
  data: T;
  error?: string;
  status: number;
  requestId: string;
}

interface ApiError {
  message: string;
  status: number;
  requestId: string;
  code?: string;
  details?: any;
}

export class BaseApiService {
  protected baseUrl: string;
  
  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_API_URL || '/api';
  }
  
  /**
   * Get the authentication token from Auth0
   */
  protected async getAuthToken(): Promise<string | null> {
    if (typeof window === 'undefined') return null;
    
    try {
      // Use the new utility function to get the token
      return await getTokenSilently();
    } catch (error) {
      console.error('Failed to get Auth0 token:', error);
      
      // For development, return a mock token
      if (process.env.NODE_ENV === 'development') {
        return 'dev_mode_token';
      }
      
      return null;
    }
  }
  
  /**
   * Create default headers for API requests
   */
  protected async createHeaders(additionalHeaders: Record<string, string> = {}): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...createHeadersWithRequestId(additionalHeaders),
    };
    
    const token = await this.getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
  }
  
  /**
   * Handle API response, standardizing the format
   */
  protected async handleResponse<T>(response: Response): Promise<ApiResponse<T>> {
    const requestId = getCurrentRequestId();
    
    if (!response.ok) {
      let errorData: any = { message: 'Unknown error occurred' };
      
      try {
        errorData = await response.json();
      } catch (e) {
        // Response wasn't JSON, use status text
        errorData = { message: response.statusText };
      }
      
      const apiError: ApiError = {
        message: errorData.message || errorData.error || 'An error occurred',
        status: response.status,
        requestId,
        code: errorData.code,
        details: errorData.details,
      };
      
      // Log the error for debugging
      console.error(`API Error [${requestId}]:`, apiError);
      
      throw apiError;
    }
    
    // For 204 No Content responses
    if (response.status === 204) {
      return {
        data: {} as T,
        status: 204,
        requestId,
      };
    }
    
    const data = await response.json();
    
    return {
      data,
      status: response.status,
      requestId,
    };
  }
  
  /**
   * Make a GET request
   */
  protected async get<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = await this.createHeaders();
    
    const response = await fetch(url, {
      method: 'GET',
      headers,
      ...options,
    });
    
    return this.handleResponse<T>(response);
  }
  
  /**
   * Make a POST request
   */
  protected async post<T>(endpoint: string, data: any, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = await this.createHeaders();
    
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
      ...options,
    });
    
    return this.handleResponse<T>(response);
  }
  
  /**
   * Make a PUT request
   */
  protected async put<T>(endpoint: string, data: any, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = await this.createHeaders();
    
    const response = await fetch(url, {
      method: 'PUT',
      headers,
      body: JSON.stringify(data),
      ...options,
    });
    
    return this.handleResponse<T>(response);
  }
  
  /**
   * Make a PATCH request
   */
  protected async patch<T>(endpoint: string, data: any, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = await this.createHeaders();
    
    const response = await fetch(url, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(data),
      ...options,
    });
    
    return this.handleResponse<T>(response);
  }
  
  /**
   * Make a DELETE request
   */
  protected async delete<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = await this.createHeaders();
    
    const response = await fetch(url, {
      method: 'DELETE',
      headers,
      ...options,
    });
    
    return this.handleResponse<T>(response);
  }
} 