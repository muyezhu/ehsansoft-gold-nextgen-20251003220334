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

export default function GuidePage() {
  const params = useParams();
  const { slug } = params;
  
  const [content, setContent] = useState<string>('Loading guide...');
  const [title, setTitle] = useState<string>('Guide');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchContent() {
      try {
        setIsLoading(true);
        setError(null);
        
        // For now, simulate fetching content from the markdown files
        const docPath = `guides/${slug}`;
        const doc = await getDocByPath(docPath);
        
        if (!doc) {
          setError(`Guide not found: ${docPath}`);
          setContent('<p>The requested guide could not be found.</p>');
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
        console.error('Error loading guide:', err);
        setError('Failed to load guide. Please try again later.');
        setContent('<p>An error occurred while loading the guide.</p>');
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchContent();
  }, [slug]);

  const guidesSidebar = {
    title: 'Guides',
    items: [
      {
        title: 'Basics',
        href: '/guides/basics',
        items: [
          { title: 'Getting Started', href: '/guides/getting-started' },
          { title: 'API Overview', href: '/guides/api-overview' },
        ],
      },
      {
        title: 'Integration',
        href: '/guides/integration',
        items: [
          { title: 'Webhooks', href: '/guides/webhooks' },
          { title: 'Error Handling', href: '/guides/error-handling' },
        ],
      },
      {
        title: 'Security',
        href: '/guides/security',
        items: [
          { title: 'Authentication', href: '/guides/authentication' },
          { title: 'Best Practices', href: '/guides/security-best-practices' },
        ],
      },
      {
        title: 'Advanced Topics',
        href: '/guides/advanced',
        items: [
          { title: 'Rate Limiting', href: '/guides/rate-limiting' },
          { title: 'Optimization', href: '/guides/optimization' },
        ],
      },
    ],
  };

  return (
    <DocLayout sidebar={guidesSidebar}>
      {isLoading ? (
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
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