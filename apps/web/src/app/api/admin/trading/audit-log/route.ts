import { getAdminAccessToken } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    // Get admin access token for API request
    const token = await getAdminAccessToken();
    
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Get URL parameters
    const searchParams = req.nextUrl.searchParams;
    const limit = searchParams.get('limit') || '50';
    const offset = searchParams.get('offset') || '0';
    const actionFilter = searchParams.get('action');
    
    // Build URL with query parameters
    let url = `${process.env.API_BASE_URL}/api/v1/admin/trading/audit-log?limit=${limit}&offset=${offset}`;
    
    if (actionFilter) {
      url += `&action_filter=${actionFilter}`;
    }
    
    // Call backend API
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    // Check for errors
    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch trading audit log' },
        { status: response.status }
      );
    }
    
    // Get response data
    const data = await response.json();
    
    // Return data
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching trading audit log:', error);
    return NextResponse.json(
      { error: 'Failed to fetch trading audit log' },
      { status: 500 }
    );
  }
} 