import { NextResponse } from 'next/server';

/**
 * API route for resending OTP codes
 *
 * This route forwards the resend request to the backend API
 * and handles the response accordingly.
 */
export async function POST(request: Request) {
  try {
    // Get API URL from environment variables
    const apiUrl = process.env.API_URL || 'http://localhost:8000/api/v1';
    
    // Get request body
    const body = await request.json();
    
    // Validate request based on verification method
    const { verification_method } = body;
    
    if (!verification_method || !['email', 'phone'].includes(verification_method)) {
      return NextResponse.json(
        { error: 'Invalid verification method' },
        { status: 400 }
      );
    }
    
    // Validate required fields based on verification method
    if (verification_method === 'email' && !body.email) {
      return NextResponse.json(
        { error: 'Email is required for email verification' },
        { status: 400 }
      );
    }
    
    if (verification_method === 'phone' && !body.phone) {
      return NextResponse.json(
        { error: 'Phone number is required for phone verification' },
        { status: 400 }
      );
    }
    
    // Forward to backend API
    const response = await fetch(`${apiUrl}/auth/resend-verification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: body.email,
        phone: body.phone,
        verification_method
      })
    });
    
    // Parse response
    let responseData;
    try {
      responseData = await response.json();
    } catch (e) {
      // If response is not JSON, create a generic response
      responseData = {
        success: response.ok,
        message: response.ok ? 'Verification code sent successfully' : 'Failed to send verification code'
      };
    }
    
    // Return response with the same status code
    return NextResponse.json(responseData, { status: response.status });
  } catch (error) {
    console.error('Resend verification error:', error);
    return NextResponse.json(
      { error: 'An error occurred while resending verification code' },
      { status: 500 }
    );
  }
} 