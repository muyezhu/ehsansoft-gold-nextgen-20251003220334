import { getAuthToken } from '@/lib/utils';
import { tracedFetch, getRequestId } from '@/lib/utils/requestId';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * Base API service that handles common functionality like auth,
 * error handling, and request tracing
 */
export class BaseApiService {
  /**
   * Make an authenticated API request with tracing
   */
  protected static async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    try {
      const token = await getAuthToken();
      const requestId = getRequestId();
      
      const headers = new Headers(options.headers || {});
      headers.set('Authorization', `Bearer ${token}`);
      headers.set('Content-Type', 'application/json');
      headers.set('X-Request-ID', requestId);
      
      const response = await tracedFetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const error = new Error(
          errorData?.detail || `API error: ${response.status} ${response.statusText}`
        );
        (error as any).status = response.status;
        (error as any).data = errorData;
        throw error;
      }
      
      // For 204 No Content responses
      if (response.status === 204) {
        return {} as T;
      }
      
      return await response.json();
    } catch (error) {
      console.error(`API request error (${endpoint}):`, error);
      throw error;
    }
  }
  
  /**
   * Make a GET request
   */
  protected static async get<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
    const url = params 
      ? `${endpoint}?${new URLSearchParams(params)}`
      : endpoint;
      
    return this.request<T>(url, { method: 'GET' });
  }
  
  /**
   * Make a POST request
   */
  protected static async post<T>(
    endpoint: string, 
    data?: any,
    options: RequestInit = {}
  ): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
      ...options
    });
  }
  
  /**
   * Make a PUT request
   */
  protected static async put<T>(
    endpoint: string, 
    data?: any,
    options: RequestInit = {}
  ): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
      ...options
    });
  }
  
  /**
   * Make a DELETE request
   */
  protected static async delete<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'DELETE',
      ...options
    });
  }
} 