// Types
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
  // This is a placeholder that should be replaced with your actual auth implementation
  try {
    // Check if window is defined (browser environment)
    if (typeof window !== 'undefined') {
      // Try to get token from localStorage or sessionStorage
      const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
      if (token) return token;
    }
    
    // Return null if no token found
    return null;
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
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