"use client";

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { SearchService, type SearchResult, type SearchResponse } from '@/lib/services/search';
import { Search, File, User, X, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';

// Type filter options
const searchTypes = [
  { id: 'page', label: 'صفحات', icon: File },
  { id: 'user', label: 'کاربران', icon: User },
];

export default function SearchPage() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  
  const [searchQuery, setSearchQuery] = useState(query);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [activeTypes, setActiveTypes] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    size: 10
  });

  // Load search results when query changes
  useEffect(() => {
    if (!query.trim()) return;
    
    setIsLoading(true);
    setError('');
    
    const fetchResults = async () => {
      try {
        const response = await SearchService.search({
          q: query,
          types: activeTypes.length > 0 ? activeTypes : undefined,
          page: pagination.page,
          size: pagination.size
        });
        
        setSearchResults(response.results);
        setPagination({
          total: response.total,
          page: response.page,
          size: response.size
        });
      } catch (err) {
        console.error('Search error:', err);
        setError(err instanceof Error ? err.message : 'جستجو با خطا مواجه شد');
        setSearchResults([]);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchResults();
  }, [query, activeTypes, pagination.page, pagination.size]);

  // Handle form submission
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Update URL with search query
    const url = new URL(window.location.href);
    url.searchParams.set('q', searchQuery);
    window.history.pushState({}, '', url.toString());
    
    // Reset pagination
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  // Toggle type filter
  const toggleType = (typeId: string) => {
    setActiveTypes(prev => {
      if (prev.includes(typeId)) {
        return prev.filter(t => t !== typeId);
      } else {
        return [...prev, typeId];
      }
    });
    
    // Reset pagination
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  // Clear all filters
  const clearFilters = () => {
    setActiveTypes([]);
    
    // Reset pagination
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  // Handle pagination
  const changePage = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  // Calculate total pages
  const totalPages = Math.ceil(pagination.total / pagination.size);

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="mb-10">
        <h1 className="text-3xl font-bold mb-4">جستجو</h1>
        <p className="text-gray-600 max-w-3xl">
          جستجو در تمام محتوای سایت ملی‌گلد شامل راهنماها، مقالات، و اطلاعات. 
        </p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="max-w-2xl mx-auto mb-8">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو..."
            className="w-full py-3 pr-10 pl-4 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
          <button 
            type="submit"
            className="absolute left-3 top-1/2 transform -translate-y-1/2"
          >
            <Search className="text-primary" size={20} />
          </button>
        </div>
      </form>

      {/* Search Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <span className="text-sm text-gray-600">فیلتر بر اساس:</span>
        
        {searchTypes.map((type) => {
          const Icon = type.icon;
          const isActive = activeTypes.includes(type.id);
          
          return (
            <button
              key={type.id}
              onClick={() => toggleType(type.id)}
              className={`flex items-center space-x-1 space-x-reverse px-3 py-1.5 rounded-full text-sm font-medium transition ${
                isActive 
                  ? 'bg-primary text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Icon size={14} className="ml-1" />
              <span>{type.label}</span>
            </button>
          );
        })}
        
        {activeTypes.length > 0 && (
          <button
            onClick={clearFilters}
            className="flex items-center space-x-1 space-x-reverse px-3 py-1.5 text-sm text-red-600 hover:text-red-800"
          >
            <X size={14} className="ml-1" />
            <span>حذف فیلترها</span>
          </button>
        )}
      </div>

      {/* Search Results */}
      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
          <p className="text-red-600">{error}</p>
        </div>
      ) : searchResults.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <Search className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium mb-2">نتیجه‌ای یافت نشد</h3>
          <p className="text-gray-600">
            برای جستجوی "{query}" نتیجه‌ای یافت نشد.
          </p>
          {(query || activeTypes.length > 0) && (
            <button 
              onClick={() => {
                setSearchQuery('');
                clearFilters();
                // Clear URL params
                const url = new URL(window.location.href);
                url.searchParams.delete('q');
                window.history.pushState({}, '', url.toString());
              }}
              className="mt-4 text-primary hover:text-primary/80"
            >
              پاک کردن جستجو
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="mb-4">
            <p className="text-sm text-gray-600">
              {pagination.total} نتیجه برای جستجوی "{query}" 
              {activeTypes.length > 0 && (
                <span>
                  {' '}- فیلتر شده بر اساس: {activeTypes.map(type => 
                    searchTypes.find(t => t.id === type)?.label
                  ).join(', ')}
                </span>
              )}
            </p>
          </div>
          
          <div className="space-y-4 mb-8">
            {searchResults.map((result) => {
              const Icon = searchTypes.find(type => type.id === result.type)?.icon || File;
              
              return (
                <div 
                  key={`${result.type}-${result.id}`}
                  className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition"
                >
                  <div className="flex items-start">
                    <div className="ml-4 p-2 bg-gray-100 rounded-full">
                      <Icon className="w-5 h-5 text-gray-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <div>
                          <Link 
                            href={result.url || `/${result.type}/${result.id}`}
                            className="text-lg font-medium text-primary hover:underline"
                          >
                            {result.title}
                          </Link>
                          <p className="text-sm text-gray-500">
                            {searchTypes.find(type => type.id === result.type)?.label || result.type}
                            {result.slug && ` • ${result.slug}`}
                          </p>
                        </div>
                        {result.relevance > 0.8 && (
                          <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                            تطابق بالا
                          </span>
                        )}
                      </div>
                      {result.highlight && (
                        <p className="mt-2 text-gray-700">
                          {result.highlight}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center mt-8 space-x-2 space-x-reverse">
              <button
                onClick={() => changePage(Math.max(1, pagination.page - 1))}
                disabled={pagination.page === 1}
                className={`p-2 rounded-md ${
                  pagination.page === 1 
                    ? 'text-gray-400 cursor-not-allowed' 
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              
              <div className="flex space-x-1 space-x-reverse">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  // Show pages around current page
                  let pageNum = pagination.page - 2 + i;
                  
                  // Handle edge cases
                  if (pagination.page < 3) {
                    pageNum = i + 1;
                  } else if (pagination.page > totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  }
                  
                  // Ensure page is in valid range
                  if (pageNum < 1 || pageNum > totalPages) {
                    return null;
                  }
                  
                  return (
                    <button
                      key={pageNum}
                      onClick={() => changePage(pageNum)}
                      className={`w-8 h-8 flex items-center justify-center rounded-md ${
                        pagination.page === pageNum
                          ? 'bg-primary text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              
              <button
                onClick={() => changePage(Math.min(totalPages, pagination.page + 1))}
                disabled={pagination.page === totalPages}
                className={`p-2 rounded-md ${
                  pagination.page === totalPages
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
} 