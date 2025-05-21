import { Document } from 'flexsearch';
import { useState, useEffect, useMemo } from 'react';

export type SearchableDocument = {
  id: string;
  title: string;
  content: string;
  url: string;
  section?: string;
  version?: string;
  keywords?: string[];
  excerpt?: string;
};

export type SearchResult = {
  id: string;
  title: string;
  url: string;
  excerpt?: string;
  score?: number;
  section?: string;
  version?: string;
};

// In-memory index - will be recreated on server restart
let searchIndex: Document<SearchableDocument, ["title", "content", "keywords"]> | null = null;

/**
 * Initialize the search index with documents
 */
export async function initializeSearch(documents: SearchableDocument[]): Promise<void> {
  if (typeof Document === 'undefined') {
    console.error('FlexSearch Document not available. Search functionality will be limited.');
    return;
  }

  try {
    // Create a new index
    searchIndex = new Document({
      document: {
        id: 'id',
        index: ['title', 'content', 'keywords'],
        store: ['title', 'url', 'section', 'version', 'excerpt']
      },
      tokenize: 'forward',
      optimize: true,
    });

    // Add each document to the index
    documents.forEach((doc, idx) => {
      searchIndex!.add({
        id: doc.id,
        title: doc.title,
        content: doc.content,
        url: doc.url,
        section: doc.section,
        version: doc.version,
        keywords: doc.keywords?.join(' ') || '',
        excerpt: doc.excerpt || doc.content.substring(0, 200) + '...'
      });
    });

    console.log(`Search index initialized with ${documents.length} documents`);
  } catch (error) {
    console.error('Error initializing search index:', error);
  }
}

/**
 * Search for documents matching the query
 */
export async function searchDocuments(query: string): Promise<SearchResult[]> {
  if (!searchIndex || !query.trim()) {
    return [];
  }

  try {
    // Search across all indexed fields
    const titleResults = await searchIndex.search(query, { index: 'title', limit: 5, boost: 2 });
    const contentResults = await searchIndex.search(query, { index: 'content', limit: 10 });
    const keywordResults = await searchIndex.search(query, { index: 'keywords', limit: 5, boost: 1.5 });

    // Combine and deduplicate results
    const allResults = [...titleResults, ...contentResults, ...keywordResults];
    const uniqueIdsMap = new Map<string, SearchResult>();

    allResults.forEach(result => {
      if (result.result && result.result.length > 0) {
        result.result.forEach(id => {
          const doc = searchIndex!.get(id) as SearchableDocument;
          if (doc && !uniqueIdsMap.has(doc.id)) {
            uniqueIdsMap.set(doc.id, {
              id: doc.id,
              title: doc.title,
              url: doc.url,
              excerpt: doc.excerpt,
              section: doc.section,
              version: doc.version,
              score: result.score || 0
            });
          }
        });
      }
    });

    // Sort by score (descending)
    return Array.from(uniqueIdsMap.values()).sort((a, b) => (b.score || 0) - (a.score || 0));
  } catch (error) {
    console.error('Search error:', error);
    return [];
  }
}

export function useSearch(query: string) {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const trimmedQuery = query.trim();
    
    if (!trimmedQuery) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    const search = async () => {
      try {
        setIsSearching(true);
        setError(null);
        const searchResults = await searchDocuments(trimmedQuery);
        setResults(searchResults);
      } catch (err) {
        console.error('Search error:', err);
        setError(err instanceof Error ? err : new Error('Unknown search error'));
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    };

    // Debounce search
    const timeoutId = setTimeout(search, 300);
    return () => clearTimeout(timeoutId);
  }, [query]);

  return useMemo(() => ({
    results,
    isSearching,
    error,
  }), [results, isSearching, error]);
} 