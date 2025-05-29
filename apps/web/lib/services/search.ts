// Types
import { getTokenSilently } from '@/lib/auth/auth0Client';

export interface SearchResult {
  type: string;
  id: string;
  slug?: string;
  title: string;
  highlight?: string;
  url?: string;
  relevance: number;
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  page: number;
  size: number;
  query: string;
}

export interface SearchParams {
  q: string;
  types?: string[];
  page?: number;
  size?: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

// Helper function to get auth token
async function getAuthToken(): Promise<string | null> {
  try {
    // Try to get token from Auth0 client utility
    return await getTokenSilently();
  } catch (error) {
    console.error('Error getting auth token:', error);
    
    // For development mode
    if (process.env.NODE_ENV === 'development') {
      return 'dev_mode_token';
    }
    
    // Return null if no token found
    return null;
  }
}

// Add this to the window interface for TypeScript
declare global {
  interface Window {
    __auth0Client?: {
      getTokenSilently(): Promise<string>;
    };
  }
}

export const SearchService = {
  /**
   * Search for content across the platform
   * @param params Search parameters
   * @returns Search results with pagination
   */
  async search(params: SearchParams): Promise<SearchResponse> {
    const { q, types, page = 1, size = 10 } = params;
    
    // Build query parameters
    const queryParams = new URLSearchParams({
      q,
      page: page.toString(),
      size: size.toString()
    });
    
    // Add types if provided
    if (types && types.length > 0) {
      types.forEach(type => queryParams.append('types', type));
    }
    
    // Set up headers
    const headers: HeadersInit = {
      'Content-Type': 'application/json'
    };
    
    // Add auth token if available
    const token = await getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    // Make the request
    const response = await fetch(`${API_URL}/search?${queryParams.toString()}`, {
      headers
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Search failed');
    }
    
    return await response.json();
  }
}; 