---
title: User API Endpoints (v2)
keywords: [api, users, profile, authentication, account, graphql]
date: 2023-10-15
---

# User API Endpoints (v2)

The User API allows you to manage user accounts, profiles, and authentication. V2 introduces GraphQL support and enhanced capabilities.

## GraphQL API

V2 introduces a GraphQL endpoint that allows you to request exactly the data you need.

**Endpoint:** `POST /v2/graphql`

**Authentication Required:** Yes

### Example Query: Get Current User

```graphql
query {
  currentUser {
    id
    email
    name
    phone
    createdAt
    updatedAt
    verified
    kycStatus
    preferences {
      language
      theme
      notifications {
        email
        push
        sms
      }
    }
  }
}
```

### Example Mutation: Update User

```graphql
mutation {
  updateUser(input: {
    name: "John Smith",
    phone: "+9876543210",
    preferences: {
      language: "en",
      notifications: {
        email: true,
        push: true,
        sms: false
      }
    }
  }) {
    id
    name
    phone
    updatedAt
    preferences {
      language
      notifications {
        email
        push
        sms
      }
    }
  }
}
```

## REST API (Legacy Support)

V2 continues to support REST endpoints for backward compatibility with v1. These endpoints are enhanced with new features.

### Get Current User

Retrieves the currently authenticated user's profile information.

**Endpoint:** `GET /v2/users/me`

**Authentication Required:** Yes

**Response:**

```json
{
  "id": "123456",
  "email": "user@example.com",
  "name": "John Doe",
  "phone": "+1234567890",
  "created_at": "2023-01-01T00:00:00Z",
  "updated_at": "2023-01-01T00:00:00Z",
  "verified": true,
  "kyc_status": "approved",
  "preferences": {
    "language": "en",
    "theme": "light",
    "notifications": {
      "email": true,
      "push": true,
      "sms": false
    }
  }
}
```

### Update Current User

Updates the currently authenticated user's profile information.

**Endpoint:** `PUT /v2/users/me`

**Authentication Required:** Yes

**Request Body:**

```json
{
  "name": "John Smith",
  "phone": "+9876543210",
  "preferences": {
    "language": "en",
    "notifications": {
      "email": true,
      "push": true,
      "sms": false
    }
  }
}
```

### List Users (Admin Only)

Lists all users (admin access required). V2 introduces cursor-based pagination for improved performance.

**Endpoint:** `GET /v2/users`

**Authentication Required:** Yes (Admin role)

**Query Parameters:**

- `limit` (optional): Maximum number of users to return (default: 20, max: 100)
- `cursor` (optional): Cursor for pagination (obtained from previous response)
- `search` (optional): Search term to filter users by name or email
- `filter` (optional): JSON object with filter criteria

**Response:**

```json
{
  "users": [
    {
      "id": "123456",
      "email": "user1@example.com",
      "name": "User One",
      "created_at": "2023-01-01T00:00:00Z",
      "kyc_status": "approved"
    },
    // ... more users
  ],
  "pagination": {
    "next_cursor": "eyJpZCI6IjEyMzQ1NyJ9",
    "has_more": true
  }
}
```

## New Features in v2

1. **GraphQL Support**: Request exactly the data you need
2. **Enhanced User Preferences**: Store and retrieve user preferences
3. **Cursor-based Pagination**: Improved performance for large datasets
4. **Advanced Filtering**: More powerful filtering options
5. **Webhook Notifications**: Subscribe to user events

## Migration from v1

See our [migration guide](/v2/migration-guide) for detailed instructions on upgrading from v1 to v2.

## Versioning

This is part of the v2 API (beta). For the stable version, see the [v1 API documentation](/v1/endpoints/users). 