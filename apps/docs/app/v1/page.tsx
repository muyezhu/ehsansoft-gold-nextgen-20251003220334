'use client';

import { useState, useEffect } from 'react';
import DocLayout from '../../components/docs/DocLayout';
import Link from 'next/link';

export default function V1DocsPage() {
  const [content, setContent] = useState<string>('Loading V1 documentation...');
  
  useEffect(() => {
    // In a real implementation, this would fetch the versioned documentation content
    async function fetchV1Docs() {
      try {
        // This is a placeholder; in a real app, you'd fetch actual content
        const v1Content = `
# MelliGold API v1

This is the documentation for API version 1 (stable).

## Overview

The v1 API provides a comprehensive set of endpoints for integrating with the MelliGold platform.
It includes user management, wallet operations, trading, and more.

## Base URL

\`\`\`
https://api.melligold.com/v1
\`\`\`

## Key Features

- User authentication and authorization
- Wallet and transaction management
- Trading operations
- KYC integration
- Webhook support

## Changelog

### v1.5.0 (Current)
- Added webhook signature verification
- Improved transaction processing speed
- Added new KYC verification endpoints

### v1.4.0
- Added idempotency key support
- Fixed issue with rate limiting
- Enhanced error reporting

### v1.3.0
- Added trade history endpoint
- Improved authentication flow
- Added price feed WebSocket
`;
        setContent(v1Content);
      } catch (error) {
        setContent('Failed to load v1 documentation. Please try again later.');
        console.error('Error loading v1 documentation:', error);
      }
    }
    
    fetchV1Docs();
  }, []);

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
          { title: 'Users', href: '/v1/resources/users' },
          { title: 'Wallets', href: '/v1/resources/wallets' },
          { title: 'Transactions', href: '/v1/resources/transactions' },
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
      <div className="prose prose-lg dark:prose-invert max-w-none">
        <div dangerouslySetInnerHTML={{ __html: content }} />
        
        <div className="mt-12 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
          <h2 className="text-xl font-medium text-blue-800 dark:text-blue-300 mb-2">Version Information</h2>
          <p className="text-blue-700 dark:text-blue-400">
            You are viewing the documentation for <strong>API v1</strong>, which is the current stable version.
            For the latest features, check out <Link href="/v2" className="text-blue-600 dark:text-blue-300 underline">API v2 (Beta)</Link>.
          </p>
        </div>
      </div>
    </DocLayout>
  );
} 