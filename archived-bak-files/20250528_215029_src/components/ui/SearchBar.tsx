'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Input } from './input';
import { Button } from './button';
import { Badge } from './badge';
import { Loader2, Search, X } from 'lucide-react';
import useDebounce from '@/hooks/useDebounce';

type SearchResult = {
  id: string;
  title: string;
  description: string;
  image?: string | null;
  url: string;
  type: 'product' | 'chart' | 'tag' | 'user';
};

interface SearchBarProps {
  placeholder?: string;
  className?: string;
  maxResults?: number;
  showTypes?: boolean;
}

export function SearchBar({
  placeholder = 'Search...',
  className = '',
  maxResults = 5,
  showTypes = true,
}: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebounce(query, 300);

  // Handle clicks outside of dropdown to close it
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current && 
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Fetch results when debounced query changes
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      setShowDropdown(false);
      return;
    }

    const fetchResults = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}&limit=${maxResults}`);
        
        if (!response.ok) {
          throw new Error(`Search failed with status: ${response.status}`);
        }
        
        const data = await response.json();
        setResults(data.results);
        setShowDropdown(true);
      } catch (error) {
        console.error('Error fetching search results:', error);
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchResults();
  }, [debouncedQuery, maxResults]);

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      setShowDropdown(false);
    }
  };

  // Get badge color based on result type
  const getTypeBadgeColor = (type: string) => {
    switch(type) {
      case 'product': return 'bg-emerald-100 text-emerald-800';
      case 'chart': return 'bg-blue-100 text-blue-800';
      case 'tag': return 'bg-purple-100 text-purple-800';
      case 'user': return 'bg-amber-100 text-amber-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className={`relative ${className}`}>
      <form onSubmit={handleSubmit} className="relative">
        <Input
          ref={inputRef}
          type="search"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          className="pr-10"
        />
        
        <div className="absolute inset-y-0 right-0 flex items-center pr-3">
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          ) : query ? (
            <button 
              type="button" 
              onClick={() => {
                setQuery('');
                setResults([]);
                setShowDropdown(false);
                inputRef.current?.focus();
              }}
              className="hover:text-foreground text-muted-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <Search className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </form>

      {showDropdown && (
        <div 
          ref={dropdownRef}
          className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg max-h-80 overflow-y-auto"
        >
          {results.length > 0 ? (
            <div>
              <div className="p-2 space-y-1">
                {results.map((result) => (
                  <Link 
                    href={result.url}
                    key={`${result.type}-${result.id}`}
                    onClick={() => setShowDropdown(false)}
                    className="block p-2 hover:bg-muted rounded-md transition-colors"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{result.title}</div>
                        <div className="text-sm text-muted-foreground truncate">{result.description}</div>
                      </div>
                      {showTypes && (
                        <Badge className={`ml-2 shrink-0 ${getTypeBadgeColor(result.type)}`}>
                          {result.type}
                        </Badge>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
              
              {results.length >= maxResults && (
                <div className="border-t p-2 text-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      router.push(`/search?q=${encodeURIComponent(query)}`);
                      setShowDropdown(false);
                    }}
                    className="w-full text-sm text-muted-foreground hover:text-foreground"
                  >
                    View all results
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 text-center text-muted-foreground">
              No results found
            </div>
          )}
        </div>
      )}
    </div>
  );
}