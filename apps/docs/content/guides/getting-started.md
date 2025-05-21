---
title: Getting Started with MelliGold API
keywords: [api, setup, authentication, integration]
date: 2023-05-16
---

# Getting Started with MelliGold API

Welcome to the MelliGold API! This guide will walk you through the basics of integrating with our platform.

## Prerequisites

Before you begin, make sure you have:

1. A MelliGold developer account (sign up at [developers.melligold.com](https://developers.melligold.com))
2. Your API key and secret from the developer dashboard
3. Basic knowledge of HTTP requests and JSON

## Authentication

All API requests must be authenticated. MelliGold uses JWT tokens for authentication.

```javascript
// Example: Getting an authentication token
const response = await fetch('https://api.melligold.com/v1/auth/token', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    apiKey: 'YOUR_API_KEY',
    apiSecret: 'YOUR_API_SECRET'
  })
});

const { token } = await response.json();
```

Once you have the token, include it in the `Authorization` header for all subsequent requests:

```javascript
// Example: Making an authenticated request
const response = await fetch('https://api.melligold.com/v1/users/me', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

## Making Your First API Call

Let's try a simple API call to get user information:

```javascript
// Example: Getting user information
async function getUserInfo(token) {
  const response = await fetch('https://api.melligold.com/v1/users/me', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }
  
  return await response.json();
}
```

## Error Handling

The API returns standard HTTP status codes. Here's how to handle errors:

```javascript
// Example: Error handling
try {
  const userInfo = await getUserInfo(token);
  console.log('User info:', userInfo);
} catch (error) {
  console.error('Failed to get user info:', error);
}
```

## Rate Limiting

The API is rate-limited to 100 requests per minute. If you exceed this limit, you'll receive a `429 Too Many Requests` response. The response will include a `Retry-After` header indicating how long to wait before retrying.

## Next Steps

Now that you've made your first API call, here are some next steps:

1. Explore the [API Reference](/api) to learn about all available endpoints
2. Check out the [Authentication Guide](/guides/authentication) for advanced authentication options
3. Learn about [Webhooks](/guides/webhooks) for real-time updates

Happy coding! 