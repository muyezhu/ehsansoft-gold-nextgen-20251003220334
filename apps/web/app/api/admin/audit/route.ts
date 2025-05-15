import { NextRequest, NextResponse } from 'next/server';

/**
 * Proxy handler to redirect /api/admin/audit to /api/admin/audit-logs
 * This maintains compatibility with the task requirements while using the existing implementation
 */
export async function GET(req: NextRequest) {
  try {
    // Extract the query parameters
    const url = new URL(req.url);
    const params = url.searchParams.toString();
    
    // Make a request to the actual audit-logs endpoint
    const baseUrl = new URL(url.origin);
    const targetUrl = new URL(`/api/admin/audit-logs${params ? `?${params}` : ''}`, baseUrl);
    
    const response = await fetch(targetUrl, {
      headers: {
        cookie: req.headers.get('cookie') || '',
      },
    });
    
    // Return the response from the audit-logs endpoint
    const data = await response.json();
    return NextResponse.json(data, {
      status: response.status,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.error('Error proxying to audit-logs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch audit logs' },
      { status: 500 }
    );
  }
} 