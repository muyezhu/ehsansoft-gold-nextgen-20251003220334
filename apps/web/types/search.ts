/**
 * Type for search result items returned from the API
 */
export interface SearchResult {
  id: string;
  type: 'product' | 'blog' | 'faq' | 'page' | string;
  title: string;
  description?: string;
  url: string;
  imageUrl?: string;
  price?: number;
  relevanceScore?: number;
}

/**
 * Type for search filters
 */
export interface SearchFilter {
  id: string;
  name: string;
  count: number;
} 