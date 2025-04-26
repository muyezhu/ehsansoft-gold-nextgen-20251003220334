import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth';

// Sample data for demo purposes
const sampleProducts = [
  { id: 'p1', title: 'Gold Coin - 1oz', type: 'product', price: 1800 },
  { id: 'p2', title: 'Silver Bar - 10oz', type: 'product', price: 280 },
  { id: 'p3', title: 'Platinum Coin - 1oz', type: 'product', price: 950 },
  { id: 'p4', title: 'Gold Bullion - 100g', type: 'product', price: 5800 }
];

const sampleArticles = [
  { id: 'a1', title: 'Gold Market Trends 2025', type: 'article', date: '2025-03-15' },
  { id: 'a2', title: 'Silver Investment Guide', type: 'article', date: '2025-02-20' },
  { id: 'a3', title: 'Precious Metals Outlook', type: 'article', date: '2025-01-10' }
];

/**
 * GET handler for search endpoint
 * Returns products and articles that match the search query
 */
export async function GET(req: NextRequest) {
  // Get search query from URL params
  const searchParams = req.nextUrl.searchParams;
  const query = searchParams.get('q')?.toLowerCase() || '';
  
  // Return empty array if no query
  if (!query || query.length < 2) {
    return NextResponse.json({ results: [] });
  }
  
  // Filter products and articles based on query
  const matchedProducts = sampleProducts.filter(
    product => product.title.toLowerCase().includes(query)
  );
  
  const matchedArticles = sampleArticles.filter(
    article => article.title.toLowerCase().includes(query)
  );
  
  // Combine results
  const results = [...matchedProducts, ...matchedArticles];
  
  // Simulate API latency
  await new Promise(resolve => setTimeout(resolve, 300));
  
  return NextResponse.json({ 
    results: results.slice(0, 5), // Limit results to 5 items
    totalCount: results.length
  });
} 