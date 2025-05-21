---
title: Authentication Guide
keywords: [authentication, api, security, tokens, jwt]
date: 2023-06-01
---

# API Authentication

This guide explains how to authenticate with the MelliGold API using JSON Web Tokens (JWT).

## Authentication Methods

MelliGold API supports the following authentication methods:

1. **JWT Authentication**: The primary authentication method
2. **API Key Authentication**: For server-to-server integrations
3. **OAuth 2.0**: For third-party applications (coming soon)

## JWT Authentication

### Obtaining a Token

To obtain a JWT token, make a POST request to the authentication endpoint:

```javascript
const response = await fetch('https://api.melligold.com/v1/auth/token', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'your-secure-password'
  })
});

const { token } = await response.json();
```

### Using the Token

Once you have a token, include it in the Authorization header of all subsequent requests:

```javascript
fetch('https://api.melligold.com/v1/users/me', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
})
```

### Token Expiration

Tokens are valid for 24 hours. After expiration, you'll need to obtain a new token.

## API Key Authentication

For server-to-server integrations, you can use API key authentication:

1. Create an API key in the MelliGold developer dashboard
2. Use the API key for authentication:

```javascript
fetch('https://api.melligold.com/v1/market/prices', {
  headers: {
    'X-API-Key': 'your-api-key'
  }
})
```

## Security Best Practices

1. **Store tokens securely**: Never store tokens in localStorage or any other client-side storage accessible by JavaScript
2. **Use HTTPS**: Always use HTTPS for API requests
3. **Minimize token scope**: Request only the permissions your application needs
4. **Implement token refresh**: Handle token expiration gracefully by refreshing tokens
5. **Validate tokens**: Always validate tokens on the server side

## Troubleshooting

### Common Errors

| Error Code | Description | Solution |
|------------|-------------|----------|
| 401 | Unauthorized | Check that your token is valid and not expired |
| 403 | Forbidden | Your token doesn't have permission for this resource |
| 429 | Too Many Requests | You've exceeded the rate limit; wait and try again |

### Token Validation

You can validate a token without making an API request by sending a GET request to `/v1/auth/validate`. 