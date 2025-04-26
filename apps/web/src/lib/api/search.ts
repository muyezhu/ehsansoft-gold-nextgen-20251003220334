import { fetchApi } from './fetchApi';
import type { SearchResult } from '@/components/ui/SearchBar';

export type SearchFilter = {
  type?: 'product' | 'article' | 'page';
  category?: string;
};

/**
 * Search for items based on a query string
 * @param query The search query string
 * @param filter Optional filters to apply to the search
 * @param limit Maximum number of results to return
 * @returns List of search results
 */
export async function searchItems(
  query: string,
  filter?: SearchFilter,
  limit?: number
): Promise<SearchResult[]> {
  try {
    const params = new URLSearchParams();
    
    if (query) {
      params.append('q', query);
    }
    
    if (filter?.type) {
      params.append('type', filter.type);
    }
    
    if (filter?.category) {
      params.append('category', filter.category);
    }
    
    if (limit) {
      params.append('limit', limit.toString());
    }
    
    const response = await fetchApi(`/api/search?${params.toString()}`);
    return response.results;
  } catch (error) {
    console.error('Error searching items:', error);
    return [];
  }
}

/**
 * Get search suggestions based on a partial query
 * @param query The partial search query
 * @param limit Maximum number of suggestions to return
 * @returns List of search suggestions
 */
export async function getSearchSuggestions(
  query: string,
  limit: number = 5
): Promise<string[]> {
  try {
    const params = new URLSearchParams({
      q: query,
      limit: limit.toString(),
    });
    
    const response = await fetchApi(`/api/search/suggestions?${params.toString()}`);
    return response.suggestions;
  } catch (error) {
    console.error('Error getting search suggestions:', error);
    return [];
  }
}

/**
 * Get trending search terms
 * @param limit Maximum number of trending terms to return
 * @returns List of trending search terms
 */
export async function getTrendingSearches(limit: number = 5): Promise<string[]> {
  try {
    const params = new URLSearchParams({
      limit: limit.toString(),
    });
    
    const response = await fetchApi(`/api/search/trending?${params.toString()}`);
    return response.trending;
  } catch (error) {
    console.error('Error getting trending searches:', error);
    return [];
  }
} 