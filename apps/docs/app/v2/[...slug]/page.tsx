'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import DocLayout from '../../../components/docs/DocLayout';
import { getDocByPath } from '../../../lib/docs';

export default function V2DocsPage() {
  const params = useParams();
  const slug = params?.slug ? (Array.isArray(params.slug) ? params.slug.join('/') : params.slug) : '';
  
  const [content, setContent] = useState<string>('Loading v2 documentation...');
  const [title, setTitle] = useState<string>('API v2 Documentation');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchContent() {
      try {
        setIsLoading(true);
        setError(null);
        
        // Fetch content from markdown files
        const docPath = `v2/${slug}`;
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
        console.error('Error loading v2 documentation:', err);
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
    title: 'API v2 Documentation (Beta)',
    items: [
      {
        title: 'Introduction',
        href: '/v2',
        items: [
          { title: 'Overview', href: '/v2/overview' },
          { title: 'Migration Guide', href: '/v2/migration-guide' },
          { title: 'Authentication', href: '/v2/authentication' },
        ],
      },
      {
        title: 'GraphQL API',
        href: '/v2/graphql',
        items: [
          { title: 'Getting Started', href: '/v2/graphql/getting-started' },
          { title: 'Queries', href: '/v2/graphql/queries' },
          { title: 'Mutations', href: '/v2/graphql/mutations' },
          { title: 'Subscriptions', href: '/v2/graphql/subscriptions' },
        ],
      },
      {
        title: 'REST API',
        href: '/v2/rest',
        items: [
          { title: 'Endpoints', href: '/v2/rest/endpoints' },
          { title: 'Authentication', href: '/v2/rest/authentication' },
          { title: 'Error Handling', href: '/v2/rest/errors' },
        ],
      },
      {
        title: 'Core Resources',
        href: '/v2/resources',
        items: [
          { title: 'Users', href: '/v2/endpoints/users' },
          { title: 'Wallets', href: '/v2/endpoints/wallets' },
          { title: 'Transactions', href: '/v2/endpoints/transactions' },
        ],
      },
    ],
  };

  return (
    <DocLayout 
      sidebar={versionSidebar}
      versions={{
        current: 'v2',
        available: ['v1', 'v2']
      }}
    >
      <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
        <h2 className="text-xl font-medium text-amber-800 dark:text-amber-300 mb-2">Beta Warning</h2>
        <p className="text-amber-700 dark:text-amber-400">
          You are viewing the documentation for <strong>API v2 (Beta)</strong>. This version is still in development and may change.
          For the current stable version, see <a href="/v1" className="text-amber-600 dark:text-amber-300 underline">API v1</a>.
        </p>
      </div>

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