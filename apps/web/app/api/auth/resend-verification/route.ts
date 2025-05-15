import { NextResponse } from 'next/server';
import { getSession } from '@auth0/nextjs-auth0';

/**
 * API route for resending verification emails
 * 
 * This endpoint contacts Auth0 to request a new verification email
 * for the current user. It requires the user to be authenticated.
 */
export async function POST(req: Request) {
  try {
    // Get user session
    const session = await getSession();
    
    // Check if user is authenticated
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Get request body
    const { email } = await req.json();
    
    // Verify email matches current user
    if (email !== session.user.email) {
      return NextResponse.json(
        { error: 'Email mismatch' },
        { status: 400 }
      );
    }
    
    // Get Auth0 domain and token from environment variables
    const auth0Domain = process.env.AUTH0_DOMAIN;
    const auth0ClientId = process.env.AUTH0_CLIENT_ID;
    
    if (!auth0Domain || !auth0ClientId) {
      console.error('Missing Auth0 configuration');
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }
    
    // Call Auth0 API to resend verification email
    const response = await fetch(`https://${auth0Domain}/api/v2/jobs/verification-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.AUTH0_MANAGEMENT_API_TOKEN}`
      },
      body: JSON.stringify({
        client_id: auth0ClientId,
        user_id: session.user.sub,
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      console.error('Auth0 error:', error);
      return NextResponse.json(
        { error: error.message || 'Failed to resend verification email' },
        { status: response.status }
      );
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error resending verification email:', error);
    return NextResponse.json(
      { error: 'An error occurred while resending the verification email' },
      { status: 500 }
    );
  }
} 