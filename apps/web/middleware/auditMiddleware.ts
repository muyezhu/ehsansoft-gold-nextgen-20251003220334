import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0/edge';
import { AuditLogService } from '../lib/services/auditLog';

// List of endpoints that should be audited
const AUDITED_PATHS = [
  // User-related
  { path: '/api/user', methods: ['POST', 'PUT', 'DELETE'] },
  
  // KYC-related 
  { path: '/api/user/kyc/upload', methods: ['POST'] },
  { path: '/api/admin/kyc/verifications', methods: ['GET'] },
  { path: '/api/admin/kyc/verifications/[userId]/approve', methods: ['POST'] },
  { path: '/api/admin/kyc/verifications/[userId]/reject', methods: ['POST'] },
  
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
  '/api/admin/kyc/verifications/[userId]/approve': 'kyc',
  '/api/admin/kyc/verifications/[userId]/reject': 'kyc',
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

/**
 * Middleware to automatically log auditable actions
 */
export async function auditMiddleware(
  req: NextRequest,
  res: NextResponse
): Promise<NextResponse> {
  const { pathname, search } = new URL(req.url);
  const method = req.method;
  
  // Check if the request should be audited
  const auditConfig = AUDITED_PATHS.find(
    (config) => 
      config.path === pathname || 
      pathname.startsWith(config.path + '/') ||
      pathname.match(new RegExp(config.path.replace(/\[([^\]]+)\]/g, '[^/]+')))
  );
  
  if (!auditConfig || !auditConfig.methods.includes(method)) {
    return res;
  }
  
  try {
    // Get user from session
    const session = await getSession();
    const userId = session?.user?.sub;
    
    // If this is an authenticated route and we don't have a user, don't audit
    if (pathname.includes('/api/admin') && !userId) {
      return res;
    }
    
    // Determine resource type
    let resourceType = 'unknown';
    for (const [pathPattern, type] of Object.entries(PATH_TO_RESOURCE_TYPE)) {
      if (
        pathname === pathPattern || 
        pathname.startsWith(pathPattern + '/') ||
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
    
    // Get request body for additional details
    let details: any = {};
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      try {
        // Clone the request to read the body
        const clonedReq = req.clone();
        const contentType = req.headers.get('content-type') || '';
        
        if (contentType.includes('application/json')) {
          const body = await clonedReq.json();
          // Remove sensitive fields
          const { password, token, secret, ...safeBody } = body;
          details = { requestBody: safeBody };
        } else if (contentType.includes('multipart/form-data')) {
          // For multipart form data, just log that files were uploaded
          details = { requestBody: 'File upload (content not logged)' };
        }
      } catch (error) {
        // Ignore body parsing errors
      }
    }
    
    // Add query parameters to details
    if (search) {
      details.queryParams = Object.fromEntries(
        new URLSearchParams(search).entries()
      );
    }
    
    // Get IP address
    const ipAddress = req.headers.get('x-forwarded-for') || 
                     req.headers.get('x-real-ip') || 
                     'unknown';
    
    // Create audit log entry
    await AuditLogService.logEvent({
      userId,
      action: `${action}_${resourceType}`,
      resourceType,
      resourceId,
      details,
      metadata: {
        method,
        path: pathname,
        userAgent: req.headers.get('user-agent') || 'unknown',
      },
      ipAddress: typeof ipAddress === 'string' ? ipAddress : ipAddress[0],
    });
    
    // Continue with the response
    return res;
  } catch (error) {
    console.error('Failed to create audit log:', error);
    // Continue with the response even if audit logging fails
    return res;
  }
} 