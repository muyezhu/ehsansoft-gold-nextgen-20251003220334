import { NextResponse } from 'next/server';
import { headers } from 'next/headers';

/**
 * API route for checking verification status
 *
 * This endpoint verifies the user's authentication status and
 * returns their verification status and contact information.
 */
export async function GET(request: Request) {
  try {
    // Get API URL from environment variables
    const apiUrl = process.env.API_URL || 'http://localhost:8000/api/v1';
    
    // Get authorization header
    const headersList = headers();
    const authorization = headersList.get('authorization');
    
    if (!authorization) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // Forward to backend API
    const response = await fetch(`${apiUrl}/auth/verification-status`, {
      headers: {
        'Authorization': authorization
      }
    });
    
    // Handle non-OK responses
    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json(
        { error: errorData.detail || 'Failed to check verification status' },
        { status: response.status }
      );
    }
    
    // Parse response
    const data = await response.json();
    
    // Return verification status
    return NextResponse.json({
      isVerified: data.is_verified,
      email: data.email,
      phone: data.phone
    });
  } catch (error) {
    console.error('Verification status error:', error);
    return NextResponse.json(
      { error: 'An error occurred while checking verification status' },
      { status: 500 }
    );
  }
} 