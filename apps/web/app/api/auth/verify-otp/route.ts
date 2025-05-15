import { NextResponse } from 'next/server';

/**
 * API route for OTP verification
 *
 * This route forwards the OTP verification request to the backend API
 * and handles the response accordingly. It supports both email and phone
 * verification methods.
 */
export async function POST(request: Request) {
  try {
    // Get API URL from environment variables
    const apiUrl = process.env.API_URL || 'http://localhost:8000/api/v1';
    
    // Get request body
    const body = await request.json();
    
    // Get verification method
    const { verification_method } = body;
    
    // Validate verification method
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
    
    // Validate OTP
    if (!body.code) {
      return NextResponse.json(
        { error: 'Verification code is required' },
        { status: 400 }
      );
    }
    
    // Validate OTP format
    if (body.code.length !== 6 || !/^\d+$/.test(body.code)) {
      return NextResponse.json(
        { error: 'Invalid OTP format. Must be 6 digits.' },
        { status: 400 }
      );
    }
    
    // Forward to backend API
    const response = await fetch(`${apiUrl}/auth/verify-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: body.email,
        phone: body.phone,
        code: body.code,
        verification_method
      })
    });
    
    // Parse response
    const responseData = await response.json();
    
    // Return response with the same status code
    return NextResponse.json(responseData, { status: response.status });
  } catch (error) {
    console.error('OTP verification error:', error);
    return NextResponse.json(
      { error: 'An error occurred during OTP verification' },
      { status: 500 }
    );
  }
} 