'use client';

import { useState, useEffect } from 'react';
import DocLayout from '../../components/docs/DocLayout';
import Link from 'next/link';

export default function V2DocsPage() {
  const [content, setContent] = useState<string>('Loading V2 documentation...');
  
  useEffect(() => {
    // In a real implementation, this would fetch the versioned documentation content
    async function fetchV2Docs() {
      try {
        // This is a placeholder; in a real app, you'd fetch actual content
        const v2Content = `
# MelliGold API v2 (Beta)

This is the documentation for API version 2 (beta).

## Overview

The v2 API is currently in beta and provides enhanced functionality over v1. It introduces GraphQL support, improved error handling, and new features.

## Base URL

\`\`\`
https://api.melligold.com/v2
\`\`\`

## What's New in v2

- **GraphQL Support**: Query exactly what you need with our new GraphQL endpoint
- **Enhanced WebSockets**: Real-time updates with improved connection handling
- **Improved Authentication**: OAuth 2.0 flow with PKCE
- **Expanded Webhooks**: More events and better reliability
- **Better Error Handling**: Consistent error formats with more detailed information

## Beta Status

The v2 API is in beta and subject to change. Do not use it in production environments without thorough testing.

## Migration Guide

See our [migration guide](/v2/migration-guide) for detailed instructions on upgrading from v1 to v2.

## Feedback

We welcome your feedback on the v2 API. Please submit issues or suggestions through our [developer portal](https://developers.melligold.com/feedback).
`;
        setContent(v2Content);
      } catch (error) {
        setContent('Failed to load v2 documentation. Please try again later.');
        console.error('Error loading v2 documentation:', error);
      }
    }
    
    fetchV2Docs();
  }, []);

  const versionSidebar = {
    title: 'API v2 Documentation',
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
        title: 'WebSockets',
        href: '/v2/websockets',
        items: [
          { title: 'Connection', href: '/v2/websockets/connection' },
          { title: 'Events', href: '/v2/websockets/events' },
          { title: 'Error Handling', href: '/v2/websockets/errors' },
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
      <div className="prose prose-lg dark:prose-invert max-w-none">
        <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
          <h2 className="text-xl font-medium text-amber-800 dark:text-amber-300 mb-2">Beta Warning</h2>
          <p className="text-amber-700 dark:text-amber-400">
            You are viewing the documentation for <strong>API v2 (Beta)</strong>. This version is still in development and may change.
            For the current stable version, see <Link href="/v1" className="text-amber-600 dark:text-amber-300 underline">API v1</Link>.
          </p>
        </div>
        
        <div dangerouslySetInnerHTML={{ __html: content }} />
      </div>
    </DocLayout>
  );
} 