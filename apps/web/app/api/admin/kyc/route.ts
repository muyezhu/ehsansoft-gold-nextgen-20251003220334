import { NextRequest, NextResponse } from 'next/server';
import { getAccessToken } from '@auth0/nextjs-auth0';
import { isAdmin } from '@/lib/auth';

const API_URL = process.env.API_URL || 'http://localhost:8000/api/v1';

/**
 * GET /api/admin/kyc
 * Returns a list of KYC verifications
 */
export async function GET(request: NextRequest) {
  try {
    // Get user access token
    const auth = await getAccessToken();
    
    // Check if user is authenticated
    if (!auth?.accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }
    
    // Get search params
    const searchParams = request.nextUrl.searchParams;
    const page = searchParams.get('page') || '1';
    const limit = searchParams.get('limit') || '20';
    const status = searchParams.get('status');
    const userId = searchParams.get('user_id');
    
    // Build query params
    const params = new URLSearchParams();
    params.append('page', page);
    params.append('limit', limit);
    
    if (status) {
      params.append('status', status);
    }
    
    if (userId) {
      params.append('user_id', userId);
    }
    
    // Forward request to backend
    const response = await fetch(`${API_URL}/admin/kyc?${params.toString()}`, {
      headers: {
        'Authorization': `Bearer ${auth.accessToken}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        { error: error.detail || 'Failed to fetch KYC verifications' },
        { status: response.status }
      );
    }
    
    // Return data
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error in KYC admin API route:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/kyc/:id
 * Updates a KYC verification status
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Get user session
    const session = await getSession();
    
    // Check if user is authenticated
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }
    
    // Check if user is admin
    if (!isAdmin(session.user)) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }
    
    // Parse request body
    const body = await request.json();
    
    // Forward request to backend
    const response = await fetch(`${API_URL}/admin/kyc/${params.id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    
    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        { error: error.detail || 'Failed to update KYC verification' },
        { status: response.status }
      );
    }
    
    // Return data
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error in KYC admin update API route:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 