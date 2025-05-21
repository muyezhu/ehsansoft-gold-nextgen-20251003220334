'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import DocLayout from '../../../components/docs/DocLayout';
import { getDocByPath } from '../../../lib/docs';

export default function V1DocsPage() {
  const params = useParams();
  const slug = params?.slug ? (Array.isArray(params.slug) ? params.slug.join('/') : params.slug) : '';
  
  const [content, setContent] = useState<string>('Loading v1 documentation...');
  const [title, setTitle] = useState<string>('API v1 Documentation');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchContent() {
      try {
        setIsLoading(true);
        setError(null);
        
        // Fetch content from markdown files
        const docPath = `v1/${slug}`;
        const doc = await getDocByPath(docPath);
        
        if (!doc) {
          setError(`Documentation not found: ${docPath}`);
          setContent('<p>The requested documentation could not be found.</p>');
          setIsLoading(false);
          return;
        }
        
        setTitle(doc.title);
        
        // Simple markdown to HTML conversion for this example
        // In a real application, use a proper markdown parser like remark
        const htmlContent = convertMarkdownToHtml(doc.content);
        setContent(htmlContent);
      } catch (err) {
        console.error('Error loading v1 documentation:', err);
        setError('Failed to load documentation. Please try again later.');
        setContent('<p>An error occurred while loading the documentation.</p>');
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchContent();
  }, [slug]);

  // Simple markdown to HTML converter (placeholder)
  function convertMarkdownToHtml(markdown: string): string {
    // In a real application, use a proper markdown parser
    // This is just a placeholder
    return markdown
      .replace(/^### (.*$)/gm, '<h3>$1</h3>')
      .replace(/^## (.*$)/gm, '<h2>$1</h2>')
      .replace(/^# (.*$)/gm, '<h1>$1</h1>')
      .replace(/\*\*(.*)\*\*/gm, '<strong>$1</strong>')
      .replace(/\*(.*)\*/gm, '<em>$1</em>')
      .replace(/\n/gm, '<br>');
  }

  const versionSidebar = {
    title: 'API v1 Documentation',
    items: [
      {
        title: 'Introduction',
        href: '/v1',
        items: [
          { title: 'Overview', href: '/v1/overview' },
          { title: 'Getting Started', href: '/v1/getting-started' },
          { title: 'Authentication', href: '/v1/authentication' },
        ],
      },
      {
        title: 'Core Resources',
        href: '/v1/resources',
        items: [
          { title: 'Users', href: '/v1/endpoints/users' },
          { title: 'Wallets', href: '/v1/endpoints/wallets' },
          { title: 'Transactions', href: '/v1/endpoints/transactions' },
        ],
      },
      {
        title: 'Advanced Features',
        href: '/v1/advanced',
        items: [
          { title: 'Webhooks', href: '/v1/advanced/webhooks' },
          { title: 'Rate Limits', href: '/v1/advanced/rate-limits' },
          { title: 'Error Handling', href: '/v1/advanced/errors' },
        ],
      },
    ],
  };

  return (
    <DocLayout 
      sidebar={versionSidebar}
      versions={{
        current: 'v1',
        available: ['v1', 'v2']
      }}
    >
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