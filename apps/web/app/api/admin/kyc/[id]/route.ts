import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';
import { isAdmin } from '@/lib/auth';

const API_URL = process.env.API_URL || 'http://localhost:8000/api/v1';

/**
 * GET /api/admin/kyc/:id
 * Returns details of a specific KYC verification
 */
export async function GET(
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
    
    // Forward request to backend
    const response = await fetch(`${API_URL}/admin/kyc/${params.id}`, {
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        { error: error.detail || `Failed to fetch KYC verification with ID ${params.id}` },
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