# API Integration Analysis and Implementation Guide

## Dashboard API Integration Mapping

### User Dashboard API Requirements

| Widget | Required Data | API Endpoint | Status | Notes |
|--------|--------------|--------------|--------|-------|
| Market Trends | Gold price history | `/api/market/gold-price` | Needs Implementation | Implement historical data with period filter |
| Wallet Summary | Balance information | `/api/wallet/balance` | Needs Implementation | Should include both IRT and gold balances |
| Notifications | User notifications | `/api/notifications` | Needs Implementation | Implement with filtering and read/unread status |
| Recent Transactions | Transaction history | `/api/transactions` | Needs Implementation | Implement with pagination and filtering |
| Portfolio Performance | Asset performance | `/api/portfolio/performance` | Missing | Create new endpoint for portfolio analytics |
| Quick Actions | N/A (UI only) | N/A | N/A | Verify all action buttons trigger correct functions |

### Admin Dashboard API Requirements

| Widget | Required Data | API Endpoint | Status | Notes |
|--------|--------------|--------------|--------|-------|
| User Statistics | User growth data | `/api/admin/dashboard/stats` | Needs Implementation | Implement with date ranges |
| Order Volume | Order metrics | `/api/admin/dashboard/stats` | Needs Implementation | Add to existing stats endpoint |
| System Health | System status | `/api/admin/system/health` | Missing | Create new endpoint |
| KYC Pending | Verification queue | `/api/admin/kyc/pending` | Missing | Create new endpoint with pagination |
| Revenue | Financial metrics | `/api/admin/dashboard/stats` | Needs Implementation | Add to existing stats endpoint |
| User Management | User CRUD | `/api/admin/users` | Missing | Create with filtering, pagination |

## API Implementation Checklist

### 1. API Endpoint Structure

For each endpoint, implement:

- **Request Validation**
  - Use Zod or similar for schema validation
  - Validate query parameters
  - Proper error messages for validation failures

- **Authentication/Authorization**
  - Ensure proper auth middleware
  - Role-based access checks for admin endpoints
  - Rate limiting for public endpoints

- **Response Formatting**
  - Consistent response structure
  - Proper HTTP status codes
  - Include pagination metadata when applicable

- **Error Handling**
  - Try/catch blocks
  - Consistent error response format
  - Detailed error messages in development, generic in production

### 2. Specific API Implementation Guidelines

#### Market Data API
```typescript
// apps/web/app/api/market/gold-price/route.ts

import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    // Get period from query parameters
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'day';
    
    // Validate period
    if (!['day', 'week', 'month', 'year'].includes(period)) {
      return NextResponse.json(
        { error: 'Invalid period parameter' }, 
        { status: 400 }
      );
    }
    
    // In production, fetch from database or external API
    // For now, generate realistic mock data
    const data = generateMarketData(period);
    
    return NextResponse.json({
      success: true,
      data,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Gold price API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch gold price data' }, 
      { status: 500 }
    );
  }
}

function generateMarketData(period: string) {
  // Generate realistic mock data based on period
  // Replace with actual data fetching in production
  const dataPoints = period === 'day' ? 24 : 
                     period === 'week' ? 7 : 
                     period === 'month' ? 30 : 365;
  
  const basePrice = 2350000; // Base price in Rials
  const volatility = 0.02; // 2% volatility
  
  const data = [];
  const now = new Date();
  
  for (let i = dataPoints; i >= 0; i--) {
    const date = new Date();
    if (period === 'day') {
      date.setHours(now.getHours() - i);
    } else if (period === 'week') {
      date.setDate(now.getDate() - i);
    } else if (period === 'month') {
      date.setDate(now.getDate() - i);
    } else {
      date.setDate(now.getDate() - i);
    }
    
    const randomChange = 1 + (Math.random() * volatility * 2 - volatility);
    const price = Math.round(basePrice * randomChange);
    
    data.push({
      timestamp: date.toISOString(),
      price,
      change: Math.round((randomChange - 1) * 10000) / 100 // Percentage change
    });
  }
  
  return {
    period,
    data,
    currentPrice: data[data.length - 1].price,
    change: data[data.length - 1].change
  };
}
```

#### Notifications API
```typescript
// apps/web/app/api/notifications/route.ts

import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Get query parameters
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter') || 'all';
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    
    // In production, fetch from database
    // For now, generate mock notifications
    let notifications = getMockNotifications();
    
    // Apply filter
    if (filter === 'unread') {
      notifications = notifications.filter(n => !n.isRead);
    }
    
    // Apply pagination
    const paginatedNotifications = notifications.slice(offset, offset + limit);
    
    return NextResponse.json({
      success: true,
      data: paginatedNotifications,
      pagination: {
        total: notifications.length,
        limit,
        offset,
        hasMore: offset + limit < notifications.length
      }
    });
    
  } catch (error) {
    console.error('Notifications API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notifications' }, 
      { status: 500 }
    );
  }
}

function getMockNotifications() {
  // Replace with actual database query in production
  return [
    {
      id: '1',
      title: 'Gold price alert',
      message: 'Gold price has increased by 2% in the last hour',
      timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes ago
      isRead: false,
      type: 'price_alert'
    },
    {
      id: '2',
      title: 'Transaction completed',
      message: 'Your purchase of 10g gold has been completed',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
      isRead: true,
      type: 'transaction'
    },
    // Add more mock notifications as needed
  ];
}

// Also implement mark as read functionality
export async function POST(request: Request) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const body = await request.json();
    
    if (!body.notificationId) {
      return NextResponse.json(
        { error: 'Notification ID is required' }, 
        { status: 400 }
      );
    }
    
    // In production, update notification status in database
    // For mock implementation, return success
    
    return NextResponse.json({
      success: true,
      message: 'Notification marked as read'
    });
    
  } catch (error) {
    console.error('Mark notification error:', error);
    return NextResponse.json(
      { error: 'Failed to update notification' }, 
      { status: 500 }
    );
  }
}
```

### 3. Frontend Integration

For each widget, implement:

```typescript
// Example pattern for widget data fetching

import { useQuery } from '@tanstack/react-query';

function YourWidgetComponent() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['widgetData', parameters],
    queryFn: () => fetchWidgetData(parameters),
    staleTime: 60000, // Adjust based on data refresh needs
  });
  
  if (isLoading) return <WidgetSkeleton />;
  
  if (error) return <WidgetError onRetry={() => refetch()} />;
  
  return (
    <Widget>
      {/* Render widget with data */}
    </Widget>
  );
}

// Implement the fetch function
async function fetchWidgetData(parameters) {
  const response = await fetch(`/api/endpoint?${new URLSearchParams(parameters)}`);
  
  if (!response.ok) {
    // Handle HTTP errors
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch data');
  }
  
  return response.json();
}
```

### 4. Real-time Updates (Where Applicable)

For widgets requiring real-time updates:

```typescript
// Example WebSocket integration for real-time updates

import { useEffect, useState } from 'react';

function RealtimeWidget() {
  const [data, setData] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  
  useEffect(() => {
    // Initial data fetch
    fetchInitialData().then(setData);
    
    // Set up WebSocket connection
    const ws = new WebSocket('wss://your-websocket-endpoint');
    
    ws.onopen = () => {
      setIsConnected(true);
      ws.send(JSON.stringify({ subscribe: 'topic' }));
    };
    
    ws.onmessage = (event) => {
      const newData = JSON.parse(event.data);
      setData(current => updateData(current, newData));
    };
    
    ws.onclose = () => {
      setIsConnected(false);
    };
    
    return () => {
      ws.close();
    };
  }, []);
  
  return (
    <Widget>
      {/* Render with real-time data */}
      {!isConnected && <ReconnectingIndicator />}
    </Widget>
  );
}
```

## API Testing Plan

For each implemented API:

1. **Unit Testing**
   - Test request validation
   - Test error handling
   - Mock database responses

2. **Integration Testing**
   - Test authentication flow
   - Test full request/response cycle
   - Verify correct data formatting

3. **Manual Testing**
   - Verify API through browser fetch
   - Test with actual frontend components
   - Verify error handling behavior

## API Documentation Template

For each API endpoint, document:

```markdown
## Endpoint: `/api/path`

### Method: GET/POST/PUT/DELETE

### Authentication Required: Yes/No

### Description
Brief description of what the endpoint does

### Query Parameters
- `param1`: Description (required/optional)
- `param2`: Description (required/optional)

### Request Body (for POST/PUT)
```json
{
  "field1": "description",
  "field2": "description"
}
```

### Response
```json
{
  "success": true,
  "data": {
    // Response structure
  }
}
```

### Error Responses
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 500: Internal Server Error

### Examples
```curl
curl -X GET "https://api.example.com/endpoint?param=value"
```
``` 