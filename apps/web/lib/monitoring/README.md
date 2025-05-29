 # MelliGold NextGen Monitoring System

This directory contains the monitoring system for the MelliGold NextGen application. The monitoring system provides comprehensive observability capabilities to track application performance, collect metrics, and capture errors.

## Key Components

The monitoring system consists of the following key components:

### 1. Metrics Collection (`metrics.ts`)

Provides utilities to track and report metrics from the Next.js application. These metrics are exposed via an API endpoint and can be collected by Prometheus.

```typescript
// Track page views
metrics.recordPageView('/dashboard', 'en');

// Track API requests
metrics.recordApiRequest('/api/users', 'GET', 200);

// Record API response time
metrics.recordApiResponseTime('/api/users', 250);

// Track authentication
metrics.recordLogin(true, 'auth0');

// Set gauge values
metrics.setActiveUsers(42);
```

### 2. Performance Monitoring (`performance.ts`)

Provides utilities for tracking performance metrics, including Core Web Vitals and custom application timings.

```typescript
// Initialize monitoring (typically done in _app.tsx)
initPerformanceMonitoring();

// Track custom metrics
trackCustomMetric('database_query', 150, { table: 'users' });

// Measure function execution time
const result = measureExecutionTime(
  () => expensiveFunction(),
  'expensive_operation'
);

// Measure async function execution time
const data = await measureAsyncExecutionTime(
  () => fetchData(),
  'api_fetch'
);

// Create performance marks and measures
markPerformance('operation-start');
// ... some operations ...
markPerformance('operation-end');
measurePerformance('operation-start', 'operation-end', 'operation_duration');
```

### 3. Error Tracking (`error-tracking.ts`)

Provides error tracking functionality that integrates with our monitoring system. It includes utilities for capturing and reporting errors from both client and server-side code.

```typescript
// Capture and report an error
captureError(error, {
  context: { userId: '123', action: 'checkout' },
  severity: ErrorSeverity.HIGH,
});

// Wrap async functions with error capture
const data = await withErrorCapture(
  () => fetchData(),
  { context: { component: 'UserProfile' }}
);

// Wrap API handlers with error tracking
export const handler = withErrorTracking(
  async (req, res) => {
    // Your handler code
  },
  { severity: ErrorSeverity.MEDIUM }
);
```

### 4. Development Tools (`dev-tools.ts`)

Provides developer utilities for performance profiling and monitoring of React components. These tools are only active in development mode.

```typescript
// Track component render performance
useRenderProfiler('UserProfileCard');

// Debug component props changes
usePropsChangeDebugger('UserProfileCard', props);

// Monitor memory usage
useMemoryMonitor();

// Measure execution time between events
DevTimer.start('data-load');
// ... load data ...
DevTimer.end('data-load');
```

## Integration Points

### 1. React Components

Use the monitoring hooks in your React components:

```tsx
import { useComponentMonitoring } from '@/hooks/useMonitoring';

function MyComponent() {
  const monitoring = useComponentMonitoring('MyComponent');
  
  const handleClick = () => {
    try {
      // Track the event
      monitoring.trackEvent('button_click', { buttonId: 'submit' });
      
      // Track timing
      monitoring.trackTiming('processing', 120);
    } catch (error) {
      // Track errors
      monitoring.trackError(error, { action: 'submit' });
    }
  };
  
  return <button onClick={handleClick}>Submit</button>;
}
```

### 2. API Routes

Use the monitoring middleware in your API routes:

```typescript
// apps/web/app/api/example/route.ts
import { withMonitoring } from '@/middleware/monitoring';

async function handler(req: NextRequest) {
  // Your handler code
  return new NextResponse(JSON.stringify({ success: true }));
}

export const GET = withMonitoring(handler);
```

### 3. Application Entry Point

Initialize page monitoring in your app layout:

```tsx
// apps/web/app/layout.tsx
import { usePageMonitoring } from '@/hooks/useMonitoring';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Initialize page monitoring
  usePageMonitoring();
  
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
```

## Metrics API Endpoint

The application exposes metrics in Prometheus format at the `/api/metrics` endpoint. In production, this endpoint is protected with basic authentication.

Example metrics output:

```
# HELP nextjs_build_info Information about the Next.js application build
# TYPE nextjs_build_info gauge
nextjs_build_info{version="1.0.0", node_env="production", git_commit="abc123"} 1

# HELP page_views_total Number of page views
# TYPE page_views_total counter
page_views_total{path="/dashboard", locale="en"} 42

# HELP api_requests_total Number of API requests
# TYPE api_requests_total counter
api_requests_total{endpoint="/api/users", method="GET", status="200"} 123

# HELP api_response_time_ms Response time of API requests
# TYPE api_response_time_ms histogram
api_response_time_ms_sum{endpoint="/api/users"} 1250
api_response_time_ms_count{endpoint="/api/users"} 10
```

## Development Tools

The monitoring system includes development tools for real-time monitoring during development:

1. **DevMonitor Component**: A floating UI that displays performance metrics, component render information, and memory usage. Enable it by adding `<DevMonitorWrapper>` to your layout.

2. **Component Profiling**: Track component render times and detect re-render issues with `useRenderProfiler`.

3. **Props Debugging**: Detect unnecessary re-renders by tracking prop changes with `usePropsChangeDebugger`.

4. **Memory Monitoring**: Track memory usage and detect potential memory leaks with `useMemoryMonitor`.

## Configuration

The monitoring system can be configured using environment variables:

- `NEXT_PUBLIC_METRICS_ENABLED`: Enable/disable metrics collection (default: `true`)
- `NEXT_PUBLIC_ERROR_TRACKING_ENABLED`: Enable/disable error tracking (default: `true`)
- `METRICS_USERNAME`: Username for basic auth protection of metrics endpoint
- `METRICS_PASSWORD`: Password for basic auth protection of metrics endpoint
- `ERROR_TRACKING_ENDPOINT`: Optional URL for external error tracking service

## Best Practices

1. **Name consistency**: Use consistent naming for metrics across the application.
2. **Granularity**: Collect enough detail to be useful, but avoid excessive granularity that could impact performance.
3. **Context**: Always include context with errors (user actions, component names, etc.).
4. **Meaningful labels**: Use descriptive labels for metrics to make them more searchable and filterable.
5. **Error boundaries**: Use error boundaries to prevent cascading failures and capture errors at component boundaries.

## External Integrations

The monitoring system is designed to integrate with:

- **Prometheus**: For metrics collection via the `/api/metrics` endpoint
- **Grafana**: For metrics visualization and dashboarding
- **Error tracking services**: For error aggregation and alerting

## Troubleshooting

If metrics are not being collected:

1. Verify `NEXT_PUBLIC_METRICS_ENABLED` is set to `true`
2. Check the browser console for any errors in the monitoring initialization
3. Verify the metrics endpoint is accessible at `/api/metrics`
4. Check for any CSP restrictions that might be blocking the metrics collection