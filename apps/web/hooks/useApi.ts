'use client';

import { useState } from 'react';
import { 
  useQuery, 
  useMutation, 
  useQueryClient,
  UseQueryOptions,
  UseMutationOptions
} from '@tanstack/react-query';

interface FetchOptions extends RequestInit {
  token?: string;
}

// Base API fetcher function that handles authentication and errors
async function fetchApi<T>(
  url: string, 
  options: FetchOptions = {}
): Promise<T> {
  const { token, ...fetchOptions } = options;
  
  // Add authorization header if token is provided
  const headers = new Headers(fetchOptions.headers || {});
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  // Add default headers
  if (!headers.has('Content-Type') && !options.body) {
    headers.set('Content-Type', 'application/json');
  }
  
  const response = await fetch(url, {
    ...fetchOptions,
    headers,
  });
  
  // Handle non-OK responses
  if (!response.ok) {
    // Try to parse error response
  let errorData: Record<string, unknown>;
    try {
      errorData = await response.json();
    } catch (e) {
      errorData = { message: response.statusText };
    }
    
    // Create custom error with additional properties
    const message = (errorData as { message?: string }).message;
    const error: Error & { status?: number; data?: Record<string, unknown> } = new Error(
      message || `API error ${response.status}`
    );
    error.status = response.status;
    error.data = errorData;
    
    throw error;
  }
  
  // Check if response is empty
  const contentType = response.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    return await response.json() as T;
  } else {
    // For non-JSON responses (like empty responses)
    return {} as T;
  }
}

/**
 * Custom hook for data fetching with React Query
 * @param queryKey Unique key for the query
 * @param url API URL to fetch
 * @param options Additional fetch options and React Query options
 */
export function useApiQuery<TData = unknown, TError = Error>(
  queryKey: string | string[],
  url: string,
  options: {
    fetchOptions?: FetchOptions;
    queryOptions?: Omit<UseQueryOptions<TData, TError, TData>, 'queryKey' | 'queryFn'>;
  } = {}
) {
  const { fetchOptions = {}, queryOptions = {} } = options;
  const key = Array.isArray(queryKey) ? queryKey : [queryKey];

  return useQuery<TData, TError>({
    queryKey: key,
    queryFn: () => fetchApi<TData>(url, fetchOptions),
    ...queryOptions
  });
}

/**
 * Custom hook for mutations (POST, PUT, DELETE) with React Query
 * @param url API URL for the mutation
 * @param options Additional fetch options and React Query options
 */
export function useApiMutation<TData = unknown, TVariables = unknown, TError = Error>(
  url: string,
  options: {
    method?: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    fetchOptions?: Omit<FetchOptions, 'body' | 'method'>;
    mutationOptions?: Omit<UseMutationOptions<TData, TError, TVariables>, 'mutationFn'>;
    invalidateQueries?: string[];
  } = {}
) {
  const { 
    method = 'POST', 
    fetchOptions = {}, 
    mutationOptions = {},
    invalidateQueries = [] 
  } = options;
  
  const queryClient = useQueryClient();
  
  return useMutation<TData, TError, TVariables>({
    mutationFn: async (variables) => {
      const body = variables ? JSON.stringify(variables) : undefined;
      return fetchApi<TData>(url, {
        ...fetchOptions,
        method,
        body,
      });
    },
    onSuccess: (data, variables, context) => {
      // Invalidate relevant queries to trigger refetching
      if (invalidateQueries.length > 0) {
        invalidateQueries.forEach(query => {
          queryClient.invalidateQueries({ queryKey: [query] });
        });
      }
      
      // Call the original onSuccess if it exists
      if (mutationOptions.onSuccess) {
        mutationOptions.onSuccess(data, variables, context);
      }
    },
    ...mutationOptions,
  });
}

/**
 * Hook for managing the loading, data, and error state of an API call
 * @param apiCall Function that makes the actual API call
 */
export function useApiCall<T, P = unknown>(
  apiCall: (params?: P) => Promise<T>
) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  const execute = async (params?: P) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await apiCall(params);
      setData(result);
      return result;
    } catch (err: unknown) {
      const error = err as Error;
      setError(error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return { 
    execute, 
    data, 
    isLoading, 
    error 
  };
} 