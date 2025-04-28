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
    
    // Call backend API
    const response = await fetch(`${process.env.API_BASE_URL}/api/v1/admin/trading/status`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    // Check for errors
    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch trading status' },
        { status: response.status }
      );
    }
    
    // Get response data
    const data = await response.json();
    
    // Return data
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching trading status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch trading status' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    // Get admin access token for API request
    const token = await getAdminAccessToken();
    
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Get request data
    const requestData = await req.json();
    
    // Call backend API
    const response = await fetch(`${process.env.API_BASE_URL}/api/v1/admin/trading/status`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestData)
    });
    
    // Check for errors
    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json(
        { error: errorData.detail || 'Failed to update trading status' },
        { status: response.status }
      );
    }
    
    // Get response data
    const data = await response.json();
    
    // Return data
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error updating trading status:', error);
    return NextResponse.json(
      { error: 'Failed to update trading status' },
      { status: 500 }
    );
  }
} 