import React from 'react';
import { Metadata } from 'next';
import { ContentList } from '@/components/ui/ContentDisplay';
import prisma from '@/lib/prisma';
import { notFound } from 'next/navigation';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Blog & News | MelliGold',
  description: 'Latest news, articles, and guides about gold investment and trading',
};

interface ContentPageProps {
  searchParams: {
    page?: string;
    tag?: string;
    type?: string;
  };
}

// Number of items per page
const ITEMS_PER_PAGE = 9;

export default async function ContentPage({ searchParams }: ContentPageProps) {
  const { page: pageParam = '1', tag, type = 'BLOG_POST' } = searchParams;
  const currentPage = parseInt(pageParam, 10);
  
  if (isNaN(currentPage) || currentPage < 1) {
    return notFound();
  }
  
  // Build where clause for filtering
  const where: any = {
    status: 'PUBLISHED',
    published_at: {
      lte: new Date(),
    },
  };
  
  // Filter by content type
  if (type) {
    where.type = type;
  }
  
  // Filter by tag
  if (tag) {
    where.tags = {
      has: tag,
    };
  }
  
  // Fetch content with pagination
  const [content, totalItems] = await Promise.all([
    prisma.content.findMany({
      where,
      orderBy: {
        published_at: 'desc',
      },
      skip: (currentPage - 1) * ITEMS_PER_PAGE,
      take: ITEMS_PER_PAGE,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
    }),
    prisma.content.count({ where }),
  ]);
  
  // Calculate pagination
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
  
  // Generate page title
  let pageTitle = 'Blog & News';
  if (tag) {
    pageTitle = `Articles tagged with "${tag}"`;
  } else if (type === 'NEWS') {
    pageTitle = 'Latest News';
  } else if (type === 'BLOG_POST') {
    pageTitle = 'Blog Posts';
  }
  
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-4">{pageTitle}</h1>
        
        {/* Content type filter tabs */}
        <div className="content-type-tabs flex space-x-2 mb-6">
          <Link
            href="/content?type=BLOG_POST"
            className={`px-4 py-2 rounded-lg ${
              type === 'BLOG_POST' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-100 hover:bg-gray-200'
            } transition`}
          >
            Blog Posts
          </Link>
          <Link
            href="/content?type=NEWS"
            className={`px-4 py-2 rounded-lg ${
              type === 'NEWS' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-100 hover:bg-gray-200'
            } transition`}
          >
            News
          </Link>
          <Link
            href="/content?type=FAQ"
            className={`px-4 py-2 rounded-lg ${
              type === 'FAQ' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-100 hover:bg-gray-200'
            } transition`}
          >
            FAQs
          </Link>
        </div>
        
        {/* Tag filter indicator */}
        {tag && (
          <div className="tag-filter flex items-center mb-4">
            <span className="mr-2">Filtered by tag:</span>
            <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
              #{tag}
            </span>
            <Link
              href={`/content?type=${type}`}
              className="ml-2 text-sm text-red-600 hover:text-red-800"
            >
              Clear filter
            </Link>
          </div>
        )}
      </div>
      
      {/* Content list */}
      <ContentList items={content} />
      
      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination flex justify-center mt-10">
          <div className="flex items-center space-x-1">
            {currentPage > 1 && (
              <Link
                href={`/content?page=${currentPage - 1}${type ? `&type=${type}` : ''}${tag ? `&tag=${tag}` : ''}`}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50"
              >
                Previous
              </Link>
            )}
            
            {Array.from({ length: totalPages }).map((_, index) => {
              const pageNumber = index + 1;
              const isCurrentPage = pageNumber === currentPage;
              
              // Only show a limited number of page links
              if (
                pageNumber === 1 ||
                pageNumber === totalPages ||
                (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
              ) {
                return (
                  <Link
                    key={pageNumber}
                    href={`/content?page=${pageNumber}${type ? `&type=${type}` : ''}${tag ? `&tag=${tag}` : ''}`}
                    className={`px-4 py-2 border rounded-lg ${
                      isCurrentPage
                        ? 'bg-blue-600 text-white'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    {pageNumber}
                  </Link>
                );
              }
              
              // Show ellipsis for page gaps
              if (
                (pageNumber === currentPage - 2 && pageNumber > 1) ||
                (pageNumber === currentPage + 2 && pageNumber < totalPages)
              ) {
                return <span key={pageNumber}>...</span>;
              }
              
              return null;
            })}
            
            {currentPage < totalPages && (
              <Link
                href={`/content?page=${currentPage + 1}${type ? `&type=${type}` : ''}${tag ? `&tag=${tag}` : ''}`}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
} 