import { NextRequest, NextResponse } from 'next/server';

/**
 * Proxy handler to redirect /api/admin/audit/verify-chain to /api/admin/audit-logs/verify-chain
 * This maintains compatibility with the task requirements while using the existing implementation
 */
export async function GET(req: NextRequest) {
  try {
    // Make a request to the actual audit-logs/verify-chain endpoint
    const url = new URL(req.url);
    const baseUrl = new URL(url.origin);
    const targetUrl = new URL('/api/admin/audit-logs/verify-chain', baseUrl);
    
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
    console.error('Error proxying to verify-chain:', error);
    return NextResponse.json(
      { error: 'Failed to verify audit log chain', valid: false },
      { status: 500 }
    );
  }
} 