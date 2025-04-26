import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { withMiddlewareAuthRequired } from '@auth0/nextjs-auth0/edge';
import { AuditLogService } from './lib/services/auditLog';
import { httpRequestsTotal, httpRequestDurationSeconds, apiEndpointsTotal } from '@/lib/metrics';
import { httpRequestCounter, httpRequestDuration } from './app/api/metrics/route';

// List of endpoints that should be audited
const AUDITED_PATHS = [
  // User-related
  { path: '/api/user', methods: ['POST', 'PUT', 'DELETE'] },
  
  // KYC-related 
  { path: '/api/user/kyc/upload', methods: ['POST'] },
  { path: '/api/admin/kyc/verifications', methods: ['GET'] },
  { path: '/api/admin/kyc/verifications/', methods: ['POST'] },
  
  // Order-related
  { path: '/api/orders', methods: ['POST'] },
  { path: '/api/admin/orders', methods: ['GET', 'PUT'] },
  
  // Wallet-related
  { path: '/api/wallet', methods: ['GET', 'POST'] },
  { path: '/api/withdraw', methods: ['POST'] },
];

// Map paths to resource types
const PATH_TO_RESOURCE_TYPE: Record<string, string> = {
  '/api/user': 'user',
  '/api/user/kyc/upload': 'kyc',
  '/api/admin/kyc/verifications': 'kyc',
  '/api/orders': 'order',
  '/api/admin/orders': 'order',
  '/api/wallet': 'wallet',
  '/api/withdraw': 'withdrawal',
};

// Map methods to actions
const METHOD_TO_ACTION: Record<string, string> = {
  'GET': 'view',
  'POST': 'create',
  'PUT': 'update',
  'PATCH': 'update',
  'DELETE': 'delete',
};

/**
 * Extract resource ID from URL path
 */
function extractResourceId(path: string): string | undefined {
  // Extract user ID from paths like /api/admin/kyc/verifications/[userId]/approve
  const userIdMatch = path.match(/\/api\/admin\/kyc\/verifications\/([^\/]+)/);
  if (userIdMatch) {
    return userIdMatch[1];
  }
  
  // Extract order ID from paths like /api/orders/[orderId]
  const orderIdMatch = path.match(/\/api\/orders\/([^\/]+)/);
  if (orderIdMatch) {
    return orderIdMatch[1];
  }
  
  return undefined;
}

async function middleware(req: NextRequest) {
  const startTime = Date.now();
  const { pathname, search } = req.nextUrl;
  const method = req.method;
  
  // Skip metrics tracking for non-API routes if needed
  if (!pathname.startsWith('/api/')) {
    return NextResponse.next();
  }
  
  // Skip the metrics endpoint itself to avoid infinite loops
  if (pathname === '/api/metrics') {
    return NextResponse.next();
  }
  
  // Create a response - we'll continue with normal processing
  // but also log the action to the audit log
  const response = NextResponse.next();
  
  // Check if the request should be audited
  const shouldAudit = AUDITED_PATHS.some(
    (config) => 
      (config.path === pathname || 
      pathname.startsWith(config.path) ||
      pathname.match(new RegExp(config.path.replace(/\[([^\]]+)\]/g, '[^/]+')))) &&
      config.methods.includes(method)
  );
  
  if (!shouldAudit) {
    return response;
  }
  
  try {
    // Get user session
    const user = req.headers.get('x-user-sub') || req.cookies.get('userId')?.value;
    
    // If this is an admin route and we don't have a user, don't audit
    if (pathname.includes('/api/admin') && !user) {
      return response;
    }
    
    // Determine resource type
    let resourceType = 'unknown';
    for (const [pathPattern, type] of Object.entries(PATH_TO_RESOURCE_TYPE)) {
      if (
        pathname === pathPattern || 
        pathname.startsWith(pathPattern) ||
        pathname.match(new RegExp(pathPattern.replace(/\[([^\]]+)\]/g, '[^/]+')))
      ) {
        resourceType = type;
        break;
      }
    }
    
    // Determine action
    const action = METHOD_TO_ACTION[method] || 'access';
    
    // Extract resource ID if possible
    const resourceId = extractResourceId(pathname);
    
    // Create simplified metadata instead of trying to parse request body
    // Get the actual body content would require a more complex approach
    const metadata = {
      method,
      path: pathname,
      query: search ? Object.fromEntries(new URLSearchParams(search)) : {},
      userAgent: req.headers.get('user-agent') || 'unknown',
    };
    
    // Get IP address
    const ipAddress = req.headers.get('x-forwarded-for') || 
                     req.headers.get('x-real-ip') || 
                     'unknown';
    
    // Create audit log entry in a non-blocking way
    AuditLogService.logEvent({
      userId: user,
      action: `${action}_${resourceType}`,
      resourceType,
      resourceId,
      details: { requestInitiated: true },
      metadata,
      ipAddress: typeof ipAddress === 'string' ? ipAddress : ipAddress,
    }).catch(error => {
      console.error('Failed to create audit log:', error);
      // We don't want to block the request if audit logging fails
    });
    
    // After the request is handled, track metrics
    response.once('finished', () => {
      const status = response.status;
      const responseTime = Date.now() - startTime;
      
      // Increment HTTP request counter
      httpRequestsTotal.inc({
        method: method,
        path: pathname,
        status: status.toString()
      });
      
      // Record request duration
      httpRequestDurationSeconds.observe(
        {
          method: method,
          path: pathname,
          status: status.toString()
        },
        responseTime / 1000 // Convert to seconds
      );
      
      // Track API endpoint usage
      if (pathname.startsWith('/api/')) {
        apiEndpointsTotal.inc({ endpoint: pathname });
      }
    });
    
    // Record request after it completes
    response.on('finish', () => {
      const duration = (Date.now() - startTime) / 1000; // Convert to seconds
      
      // Increment request counter
      httpRequestCounter.inc({ method, route: pathname, statusCode: status.toString() });
      
      // Record request duration
      httpRequestDuration.observe({ method, route: pathname, statusCode: status.toString() }, duration);
    });
    
    return response;
  } catch (error) {
    console.error('Error in audit middleware:', error);
    // Don't block the request if audit middleware fails
    return response;
  }
}

// Apply middleware to all API routes
export const config = {
  matcher: [
    '/api/:path*',
  ],
};

// Wrap with Auth0 middleware
export default withMiddlewareAuthRequired(middleware); 