"use client";

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';

// UI Components
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

// Types
type SearchResult = {
  id: string;
  title: string;
  description: string;
  image?: string | null;
  url: string;
  price?: number;
  type: 'product' | 'chart' | 'tag' | 'user';
};

export default function SearchPage() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  
  const [results, setResults] = useState<SearchResult[]>([]);
  const [filteredResults, setFilteredResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  useEffect(() => {
    if (!query) {
      setLoading(false);
      setResults([]);
      return;
    }
    
    const fetchResults = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        
        if (!response.ok) {
          throw new Error(`Search failed with status: ${response.status}`);
        }
        
        const data = await response.json();
        setResults(data.results);
      } catch (err) {
        console.error('Error fetching search results:', err);
        setError('Failed to load search results. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchResults();
  }, [query]);
  
  // Filter results based on active tab
  useEffect(() => {
    if (activeTab === 'all') {
      setFilteredResults(results);
    } else {
      setFilteredResults(results.filter(result => result.type === activeTab));
    }
  }, [results, activeTab]);
  
  // Sort results based on sort order
  useEffect(() => {
    setFilteredResults(prev => {
      const sorted = [...prev];
      sorted.sort((a, b) => {
        if (sortOrder === 'asc') {
          return a.title.localeCompare(b.title);
        } else {
          return b.title.localeCompare(a.title);
        }
      });
      return sorted;
    });
  }, [sortOrder]);
  
  // Get count of results by type
  const getTypeCount = (type: string) => {
    return results.filter(result => result.type === type).length;
  };
  
  // Function to format price
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', { 
      style: 'currency', 
      currency: 'USD' 
    }).format(price);
  };

  // Get type badge color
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
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Search Results</h1>
        <p className="text-gray-600">
          {loading ? 'Searching...' : 
           results.length === 0 ? 'No results found' : 
           `Found ${results.length} results for "${query}"`}
        </p>
        
        {/* Search form */}
        <form 
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            const newQuery = formData.get('search') as string;
            if (newQuery) {
              window.location.href = `/search?q=${encodeURIComponent(newQuery)}`;
            }
          }}
        >
          <Input 
            type="search" 
            name="search"
            placeholder="Search again..." 
            defaultValue={query}
            className="flex-1"
          />
          <Button type="submit">Search</Button>
        </form>
      </div>
      
      {error && (
        <div className="bg-red-100 text-red-800 p-4 rounded-md mb-6">
          {error}
        </div>
      )}
      
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin h-8 w-8 border-4 border-blue-500 rounded-full border-t-transparent"></div>
        </div>
      ) : results.length > 0 ? (
        <>
          <div className="flex justify-between items-center mb-6">
            <Tabs defaultValue="all" value={activeTab} onValueChange={(value) => setActiveTab(value)}>
              <TabsList>
                <TabsTrigger value="all">
                  All <Badge variant="outline" className="ml-2">{results.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="product">
                  Products <Badge variant="outline" className="ml-2">{getTypeCount('product')}</Badge>
                </TabsTrigger>
                <TabsTrigger value="chart">
                  Charts <Badge variant="outline" className="ml-2">{getTypeCount('chart')}</Badge>
                </TabsTrigger>
                <TabsTrigger value="tag">
                  Tags <Badge variant="outline" className="ml-2">{getTypeCount('tag')}</Badge>
                </TabsTrigger>
                <TabsTrigger value="user">
                  Users <Badge variant="outline" className="ml-2">{getTypeCount('user')}</Badge>
                </TabsTrigger>
              </TabsList>
            </Tabs>
            
            <Button
              variant="outline"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="flex items-center gap-2"
            >
              Sort {sortOrder === 'asc' ? '↓' : '↑'}
            </Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredResults.length > 0 ? (
              filteredResults.map((result) => (
                <Link href={result.url} key={`${result.type}-${result.id}`} passHref>
                  <Card className="h-full hover:shadow-md transition-shadow cursor-pointer">
                    {result.image && (
                      <div className="w-full h-40 relative">
                        <Image
                          src={result.image}
                          alt={result.title}
                          fill
                          className="object-cover rounded-t-lg"
                        />
                      </div>
                    )}
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-lg">{result.title}</CardTitle>
                        <Badge className={getTypeBadgeColor(result.type)}>
                          {result.type}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-600 line-clamp-2">{result.description}</p>
                    </CardContent>
                    {result.price && (
                      <CardFooter>
                        <p className="font-semibold text-lg">{formatPrice(result.price)}</p>
                      </CardFooter>
                    )}
                  </Card>
                </Link>
              ))
            ) : (
              <div className="col-span-full text-center py-8">
                <p className="text-gray-500">No results found for the selected filter.</p>
              </div>
            )}
          </div>
        </>
      ) : query ? (
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold mb-2">No results found</h2>
          <p className="text-gray-600">
            We couldn't find any matches for "{query}". Please try another search term.
          </p>
        </div>
      ) : (
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold mb-2">Enter a search term</h2>
          <p className="text-gray-600">
            Please enter a search term to see results.
          </p>
        </div>
      )}
    </div>
  );
} 