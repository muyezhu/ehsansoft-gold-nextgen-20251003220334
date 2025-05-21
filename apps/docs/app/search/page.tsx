'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import SearchBar from '../../components/search/SearchBar';
import { SearchResult } from '../../lib/search';

export default function SearchPage() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!query) return;

    async function fetchSearchResults() {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(`/search/api?q=${encodeURIComponent(query)}`);
        
        if (!response.ok) {
          throw new Error(`Search request failed with status ${response.status}`);
        }
        
        const data = await response.json();
        setResults(data.results);
      } catch (err) {
        console.error('Search error:', err);
        setError(err instanceof Error ? err : new Error('An unknown error occurred'));
      } finally {
        setIsLoading(false);
      }
    }

    fetchSearchResults();
  }, [query]);

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-2">
              <span className="text-xl font-bold text-primary-600 dark:text-primary-400">MelliGold</span>
              <span className="text-sm font-semibold text-gray-600 dark:text-gray-400">Docs</span>
            </Link>
            <div className="w-full max-w-lg mx-auto">
              <SearchBar className="w-full" placeholder="Search documentation..." />
            </div>
            <div className="w-24"></div> {/* Spacer for balance */}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {query ? `Search results for "${query}"` : 'Search Documentation'}
          </h1>
          {results.length > 0 && (
            <p className="text-gray-600 dark:text-gray-400">
              Found {results.length} result{results.length !== 1 ? 's' : ''}
            </p>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-pulse text-center">
              <p className="text-gray-500 dark:text-gray-400">Searching...</p>
            </div>
          </div>
        ) : error ? (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-center">
            <h2 className="text-lg font-medium text-red-800 dark:text-red-300 mb-2">Error</h2>
            <p className="text-red-700 dark:text-red-400">{error.message}</p>
          </div>
        ) : results.length === 0 && query ? (
          <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 text-center">
            <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No results found</h2>
            <p className="text-gray-600 dark:text-gray-400">
              We couldn't find any documents matching your search query.
            </p>
            <div className="mt-4">
              <p className="text-gray-700 dark:text-gray-300 text-sm">Try:</p>
              <ul className="text-sm text-gray-600 dark:text-gray-400 mt-2 space-y-1">
                <li>• Checking your spelling</li>
                <li>• Using more general keywords</li>
                <li>• Using fewer keywords</li>
                <li>• Try searching for related terms</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {results.map((result) => (
              <Link 
                key={result.id}
                href={result.url}
                className="block bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:border-gray-300 dark:hover:border-gray-600 transition-colors"
              >
                <h2 className="text-lg font-medium text-primary-600 dark:text-primary-400 mb-1">
                  {result.title}
                </h2>
                
                {(result.section || result.version) && (
                  <div className="mb-2 flex items-center">
                    {result.version && (
                      <span className="text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full px-2 py-1 mr-2">
                        {result.version.toUpperCase()}
                      </span>
                    )}
                    {result.section && (
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {result.section}
                      </span>
                    )}
                  </div>
                )}
                
                {result.excerpt && (
                  <p className="text-gray-600 dark:text-gray-300 text-sm line-clamp-2">
                    {result.excerpt}
                  </p>
                )}
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
} 