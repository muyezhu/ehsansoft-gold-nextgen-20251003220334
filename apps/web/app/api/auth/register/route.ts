import { NextResponse } from 'next/server';

/**
 * API route for user registration
 *
 * This route forwards the registration request to the backend API
 * and handles the response accordingly. It supports both email 
 * and phone verification methods.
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
    const requiredFields = ['full_name', 'password'];
    
    if (verification_method === 'email') {
      requiredFields.push('email');
    } else {
      requiredFields.push('phone');
    }
    
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }
    
    // Validate password
    if (body.password && body.password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters long' },
        { status: 400 }
      );
    }
    
    // Forward to backend API
    const response = await fetch(`${apiUrl}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: body.email,
        phone: body.phone,
        full_name: body.full_name,
        password: body.password,
        verification_method: body.verification_method
      })
    });
    
    // Parse response
    const responseData = await response.json();
    
    // Return response with the same status code
    return NextResponse.json(responseData, { status: response.status });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'An error occurred during registration' },
      { status: 500 }
    );
  }
} 