'use client';

import { useState, useEffect } from 'react';
import DocLayout from '../../components/docs/DocLayout';
import { usePathname } from 'next/navigation';

export default function ApiDocsPage() {
  const pathname = usePathname();
  const [content, setContent] = useState<string>('Loading API documentation...');
  
  useEffect(() => {
    // In a real implementation, this would fetch the API documentation content
    // from a content repository or an API
    async function fetchApiDocs() {
      try {
        // This is a placeholder; in a real app, you'd fetch actual content
        const apiContent = `
# MelliGold API Reference

Welcome to the MelliGold API documentation. This page provides details about our RESTful API endpoints, authentication methods, and integrations.

## Authentication

All API requests must be authenticated using JWT tokens. You can obtain a token by authenticating with our Auth0 integration or using the /auth/login endpoint.

## Base URL

The base URL for all API endpoints is:

\`\`\`
https://api.melligold.com/v1
\`\`\`

## Endpoints

Below is a list of available endpoints categorized by functionality:

### User Management
- \`GET /users/me\` - Get current user profile
- \`PUT /users/me\` - Update user profile
- \`POST /users\` - Create a new user (admin only)

### Wallet Operations
- \`GET /wallet\` - Get user wallet information
- \`POST /wallet/deposit\` - Create a deposit transaction
- \`POST /wallet/withdraw\` - Create a withdrawal transaction

### Trading
- \`GET /market/prices\` - Get current market prices
- \`POST /trades\` - Create a new trade
- \`GET /trades\` - List user trades

## Rate Limits

API requests are limited to 100 requests per minute per user. Exceeding this limit will result in a 429 Too Many Requests response.
`;
        setContent(apiContent);
      } catch (error) {
        setContent('Failed to load API documentation. Please try again later.');
        console.error('Error loading API documentation:', error);
      }
    }
    
    fetchApiDocs();
  }, []);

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
      <div className="prose prose-lg dark:prose-invert max-w-none">
        <div dangerouslySetInnerHTML={{ __html: content }} />
      </div>
    </DocLayout>
  );
} 