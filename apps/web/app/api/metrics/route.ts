import { NextRequest, NextResponse } from 'next/server';
import { collectDefaultMetrics, Registry, Counter, Histogram, Gauge } from 'prom-client';
import { getServerSession } from 'next-auth';

// Create a Registry instance to register metrics in
const register = new Registry();

// Enable default metrics collection
collectDefaultMetrics({ register, prefix: 'nextjs_' });

// Define custom metrics
const httpRequestCounter = new Counter({
  name: 'nextjs_http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

const httpRequestDuration = new Histogram({
  name: 'nextjs_http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
  registers: [register],
});

const pageViewCounter = new Counter({
  name: 'nextjs_page_views_total',
  help: 'Total number of page views',
  labelNames: ['page'],
  registers: [register],
});

const activeUsers = new Gauge({
  name: 'nextjs_active_users',
  help: 'Number of currently active users',
  registers: [register],
});

// Track active sessions (simplified)
let sessionCount = 0;

// Add a client session
export async function trackSession(add: boolean = true) {
  if (add) {
    sessionCount++;
  } else {
    sessionCount = Math.max(0, sessionCount - 1);
  }
  activeUsers.set(sessionCount);
}

// Record a page view
export function recordPageView(page: string) {
  pageViewCounter.inc({ page });
}

// Record an HTTP request
export function recordHttpRequest(method: string, route: string, statusCode: number, duration: number) {
  httpRequestCounter.inc({ method, route, status_code: statusCode.toString() });
  httpRequestDuration.observe({ method, route, status_code: statusCode.toString() }, duration);
}

// Metrics endpoint handler
export async function GET(request: NextRequest) {
  // Only allow access from internal networks or with proper authentication
  const isInternal = request.headers.get('x-forwarded-for')?.startsWith('10.') || 
                      request.headers.get('x-forwarded-for')?.startsWith('172.16.') ||
                      request.headers.get('x-forwarded-for')?.startsWith('192.168.');
  
  const isAuthorized = await checkAuthorization(request);
  
  if (!isInternal && !isAuthorized) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  
  // Update active users metric
  activeUsers.set(sessionCount);
  
  // Return metrics in Prometheus text format
  const metrics = await register.metrics();
  return new NextResponse(metrics, {
    headers: {
      'Content-Type': register.contentType,
    },
  });
}

// Helper to check if the request is authorized
async function checkAuthorization(request: NextRequest): Promise<boolean> {
  // Check for basic auth
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Basic ')) {
    const base64Credentials = authHeader.split(' ')[1];
    const credentials = Buffer.from(base64Credentials, 'base64').toString('ascii');
    const [username, password] = credentials.split(':');
    
    // Check against environment variables
    if (
      username === process.env.METRICS_USERNAME &&
      password === process.env.METRICS_PASSWORD
    ) {
      return true;
    }
  }
  
  // Check if the user is an admin
  const session = await getServerSession();
  if (session?.user && (session.user as any).isAdmin) {
    return true;
  }
  
  return false;
}