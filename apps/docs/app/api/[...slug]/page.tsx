'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import DocLayout from '../../../components/docs/DocLayout';
import { getDocByPath } from '../../../lib/docs';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';

export default function ApiDocsPage() {
  const params = useParams();
  const slug = params?.slug ? (Array.isArray(params.slug) ? params.slug.join('/') : params.slug) : '';
  
  const [content, setContent] = useState<string>('Loading API documentation...');
  const [title, setTitle] = useState<string>('API Documentation');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchContent() {
      try {
        setIsLoading(true);
        setError(null);
        
        // For now, simulate fetching content from the markdown files
        // In a real implementation, this would use the server component to fetch the file
        const docPath = `api/${slug}`;
        const doc = await getDocByPath(docPath);
        
        if (!doc) {
          setError(`Documentation not found for: ${docPath}`);
          setContent('<p>The requested documentation could not be found.</p>');
          setIsLoading(false);
          return;
        }
        
        setTitle(doc.title);
        
        // Process markdown content
        const result = await unified()
          .use(remarkParse)
          .use(remarkGfm)
          .use(remarkRehype)
          .use(rehypeStringify)
          .process(doc.content);
        
        setContent(result.toString());
      } catch (err) {
        console.error('Error loading API documentation:', err);
        setError('Failed to load documentation. Please try again later.');
        setContent('<p>An error occurred while loading the documentation.</p>');
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchContent();
  }, [slug]);

  const apiSidebar = {
    title: 'API Documentation',
    items: [
      {
        title: 'Getting Started',
        href: '/api',
        items: [
          { title: 'Authentication', href: '/api/authentication' },
          { title: 'Rate Limits', href: '/api/rate-limits' },
          { title: 'Errors', href: '/api/errors' },
        ],
      },
      {
        title: 'Endpoints',
        href: '/api/endpoints',
        items: [
          { title: 'Users', href: '/api/endpoints/users' },
          { title: 'Wallet', href: '/api/endpoints/wallet' },
          { title: 'Trading', href: '/api/endpoints/trading' },
          { title: 'KYC', href: '/api/endpoints/kyc' },
        ],
      },
      {
        title: 'Webhooks',
        href: '/api/webhooks',
        items: [
          { title: 'Setup', href: '/api/webhooks/setup' },
          { title: 'Events', href: '/api/webhooks/events' },
        ],
      },
      {
        title: 'SDKs',
        href: '/api/sdks',
        items: [
          { title: 'JavaScript', href: '/api/sdks/javascript' },
          { title: 'Python', href: '/api/sdks/python' },
        ],
      },
    ],
  };

  return (
    <DocLayout sidebar={apiSidebar}>
      {isLoading ? (
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-4/6"></div>
        </div>
      ) : error ? (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
          <h2 className="text-lg font-medium text-red-800 dark:text-red-300 mb-2">Error</h2>
          <p className="text-red-700 dark:text-red-400">{error}</p>
        </div>
      ) : (
        <div className="prose prose-lg dark:prose-invert max-w-none">
          <h1>{title}</h1>
          <div dangerouslySetInnerHTML={{ __html: content }} />
        </div>
      )}
    </DocLayout>
  );
} 