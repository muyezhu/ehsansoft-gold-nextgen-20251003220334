'use client';

import { useState, useEffect } from 'react';
import DocLayout from '../../components/docs/DocLayout';
import Link from 'next/link';

type Guide = {
  title: string;
  description: string;
  slug: string;
  category: string;
};

export default function GuidesPage() {
  const [guidesList, setGuidesList] = useState<Guide[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    // In a real implementation, this would fetch the guides from a content repository or an API
    async function fetchGuides() {
      try {
        // This is a placeholder; in a real app, you'd fetch actual content
        const guides = [
          {
            title: 'Getting Started with MelliGold API',
            description: 'Learn how to set up your development environment and make your first API call.',
            slug: 'getting-started',
            category: 'Basics',
          },
          {
            title: 'Authentication Guide',
            description: 'Understand different authentication methods and how to securely authenticate with our API.',
            slug: 'authentication',
            category: 'Security',
          },
          {
            title: 'Implementing Webhooks',
            description: 'Learn how to set up and handle webhook events for real-time updates.',
            slug: 'webhooks',
            category: 'Integration',
          },
          {
            title: 'User Management',
            description: 'Best practices for managing users, permissions, and roles in your application.',
            slug: 'user-management',
            category: 'User Experience',
          },
          {
            title: 'Transaction Processing',
            description: 'How to process transactions, handle errors, and implement idempotency.',
            slug: 'transaction-processing',
            category: 'Transactions',
          },
          {
            title: 'Error Handling',
            description: 'Strategies for handling API errors and providing good user feedback.',
            slug: 'error-handling',
            category: 'Best Practices',
          },
        ];
        
        setGuidesList(guides);
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading guides:', error);
        setIsLoading(false);
      }
    }
    
    fetchGuides();
  }, []);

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

  // Group guides by category
  const groupedGuides = guidesList.reduce<Record<string, Guide[]>>((groups, guide) => {
    const category = guide.category;
    if (!groups[category]) {
      groups[category] = [];
    }
    groups[category].push(guide);
    return groups;
  }, {});

  return (
    <DocLayout sidebar={guidesSidebar}>
      <div className="max-w-none">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">Guides & Tutorials</h1>
        
        {isLoading ? (
          <div className="py-12 text-center">
            <p className="text-gray-500 dark:text-gray-400">Loading guides...</p>
          </div>
        ) : (
          <div className="space-y-16">
            {Object.entries(groupedGuides).map(([category, guides]) => (
              <div key={category} className="space-y-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{category}</h2>
                <div className="grid gap-6 md:grid-cols-2">
                  {guides.map((guide) => (
                    <Link 
                      key={guide.slug}
                      href={`/guides/${guide.slug}`}
                      className="block bg-white dark:bg-gray-800 p-6 rounded-lg shadow hover:shadow-md transition-shadow border border-gray-100 dark:border-gray-700"
                    >
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">{guide.title}</h3>
                      <p className="text-gray-600 dark:text-gray-300">{guide.description}</p>
                      <div className="mt-4 text-primary-600 dark:text-primary-400 font-medium">
                        Read guide →
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DocLayout>
  );
} 