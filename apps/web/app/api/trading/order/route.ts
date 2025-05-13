import { NextRequest, NextResponse } from 'next/server';
import { getAccessToken } from '@auth0/nextjs-auth0';

/**
 * API route for submitting trading orders
 * 
 * This route forwards the order to the backend API with the user's JWT.
 */
export async function POST(request: NextRequest) {
  try {
    // Get Auth0 access token
    const { accessToken } = await getAccessToken();
    
    if (!accessToken) {
      return NextResponse.json(
        { error: 'Unauthorized - please log in to place orders' },
        { status: 401 }
      );
    }
    
    // Get order data from request
    const orderData = await request.json();
    
    // Validate required fields
    const requiredFields = ['type', 'asset', 'amount'];
    for (const field of requiredFields) {
      if (!orderData[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }
    
    // Forward order to backend API
    const apiUrl = process.env.API_URL || 'http://localhost:8000/api/v1';
    const response = await fetch(`${apiUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`
      },
      body: JSON.stringify(orderData)
    });
    
    // Get response data
    const responseData = await response.json();
    
    // Return response with same status code
    return NextResponse.json(responseData, { status: response.status });
  } catch (error) {
    console.error('Error processing order:', error);
    return NextResponse.json(
      { error: 'Failed to process order' },
      { status: 500 }
    );
  }
} 