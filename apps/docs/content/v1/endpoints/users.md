---
title: User API Endpoints
keywords: [api, users, profile, authentication, account]
date: 2023-05-20
---

# User API Endpoints (v1)

The User API allows you to manage user accounts, profiles, and authentication.

## Endpoints

### Get Current User

Retrieves the currently authenticated user's profile information.

**Endpoint:** `GET /v1/users/me`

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
  "kyc_status": "approved"
}
```

### Update Current User

Updates the currently authenticated user's profile information.

**Endpoint:** `PUT /v1/users/me`

**Authentication Required:** Yes

**Request Body:**

```json
{
  "name": "John Smith",
  "phone": "+9876543210"
}
```

**Response:**

```json
{
  "id": "123456",
  "email": "user@example.com",
  "name": "John Smith",
  "phone": "+9876543210",
  "created_at": "2023-01-01T00:00:00Z",
  "updated_at": "2023-05-20T12:30:45Z",
  "verified": true,
  "kyc_status": "approved"
}
```

### List Users (Admin Only)

Lists all users (admin access required).

**Endpoint:** `GET /v1/users`

**Authentication Required:** Yes (Admin role)

**Query Parameters:**

- `limit` (optional): Maximum number of users to return (default: 20, max: 100)
- `offset` (optional): Number of users to skip (for pagination)
- `search` (optional): Search term to filter users by name or email

**Response:**

```json
{
  "total": 120,
  "limit": 20,
  "offset": 0,
  "users": [
    {
      "id": "123456",
      "email": "user1@example.com",
      "name": "User One",
      "created_at": "2023-01-01T00:00:00Z",
      "kyc_status": "approved"
    },
    {
      "id": "123457",
      "email": "user2@example.com",
      "name": "User Two",
      "created_at": "2023-01-02T00:00:00Z",
      "kyc_status": "pending"
    }
    // ... more users
  ]
}
```

### Get User by ID (Admin Only)

Retrieves a specific user by ID (admin access required).

**Endpoint:** `GET /v1/users/{user_id}`

**Authentication Required:** Yes (Admin role)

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
  "last_login": "2023-05-19T15:23:10Z",
  "account_status": "active"
}
```

## Error Responses

| Status Code | Description |
|-------------|-------------|
| 400 | Invalid request parameters |
| 401 | Authentication required |
| 403 | Insufficient permissions |
| 404 | User not found |
| 429 | Too many requests |
| 500 | Server error |

## Versioning

This is part of the v1 API. For the latest features, see the [v2 API documentation](/v2/endpoints/users). 