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

export async function GET(req: NextRequest) {
  try {
    // Get access token
    const token = await getAccessToken();
    
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Call backend API
    const apiUrl = `${process.env.API_URL || 'http://localhost:8000/api/v1'}/kyc/status`;
    
    const response = await fetch(apiUrl, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    // Get response data
    const data = await response.json();
    
    // Return data with same status code
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('Error fetching KYC status:', error);
    return NextResponse.json(
      { 
        status: 'ERROR',
        message: 'Failed to fetch KYC status' 
      },
      { status: 500 }
    );
  }
} 