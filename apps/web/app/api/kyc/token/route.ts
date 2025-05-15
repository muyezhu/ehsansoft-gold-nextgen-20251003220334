import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

async function getAccessToken() {
  // Try to get token from session cookie
  const cookieStore = cookies();
  const sessionCookie = cookieStore.get('next-auth.session-token');
  
  if (!sessionCookie) {
    return null;
  }
  
  // This is a simplified approach - in a real app you'd decode the session
  // or use a proper auth library function to get the token
  return 'session-token-placeholder';
}

export async function POST(request: NextRequest) {
  try {
    // Get access token
    const token = await getAccessToken();
    
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Parse request body
    const body = await request.json();
    const levelName = body.level_name || 'basic-kyc';
    
    // Forward request to backend
    const apiUrl = `${process.env.API_URL || 'http://localhost:8000/api/v1'}/kyc/token`;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ level_name: levelName })
    });
    
    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        { error: error.detail || 'Failed to get access token' },
        { status: response.status }
      );
    }
    
    // Return the data
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error in KYC token API route:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 