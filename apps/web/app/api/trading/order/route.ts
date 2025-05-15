import { NextRequest, NextResponse } from 'next/server';
import { auth0 } from '@/lib/auth0';

// Backend API base URL
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

/**
 * API route for submitting trading orders
 * 
 * This route forwards the order to the backend API with the user's JWT.
 * It prevents the browser from directly accessing the backend API.
 */
export async function POST(request: NextRequest) {
  try {
    // Get Auth0 access token
    const { token } = await auth0.getAccessToken() || { token: null };
    
    if (!token) {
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
    const response = await fetch(`${API_BASE_URL}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(orderData)
    });
    
    // Get response data
    const responseData = await response.json();
    
    // Return response with same status code
    return NextResponse.json(responseData, { status: response.status });
  } catch (error: any) {
    console.error('Error processing order:', error);
    
    // Return proper error response
    return NextResponse.json(
      { error: error.response?.data?.detail || error.message || 'Failed to process order' },
      { status: error.response?.status || 500 }
    );
  }
} 