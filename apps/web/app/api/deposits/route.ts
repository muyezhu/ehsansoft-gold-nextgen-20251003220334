import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import axios from 'axios';

// Backend API base URL
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

/**
 * Get deposit transactions
 */
export async function GET(req: NextRequest) {
  try {
    // Get JWT token from session
    const token = await getToken({ req });
    
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Get query parameters for pagination and filtering
    const url = new URL(req.url);
    const limit = url.searchParams.get('limit') || '10';
    const offset = url.searchParams.get('offset') || '0';
    const status = url.searchParams.get('status') || '';
    
    // Call backend API with authentication token
    const response = await axios.get(`${API_BASE_URL}/deposits`, {
      params: { 
        limit, 
        offset,
        status: status || undefined 
      },
      headers: {
        Authorization: `Bearer ${token.accessToken}`
      }
    });
    
    // Return transactions from the API
    return NextResponse.json(response.data);
  } catch (error: any) {
    console.error('Error fetching deposits:', error.response?.data || error.message);
    
    // Return proper error response
    return NextResponse.json(
      { error: error.response?.data?.detail || error.message || 'Failed to fetch deposits' },
      { status: error.response?.status || 500 }
    );
  }
}

/**
 * Create new deposit
 */
export async function POST(req: NextRequest) {
  try {
    // Get JWT token from session
    const token = await getToken({ req });
    
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Get request body
    const body = await req.json();
    
    // Validate required fields
    if (!body.amount || body.amount <= 0) {
      return NextResponse.json(
        { error: 'Amount is required and must be positive' },
        { status: 400 }
      );
    }
    
    // Call backend API with authentication token
    const response = await axios.post(`${API_BASE_URL}/deposits`, body, {
      headers: {
        Authorization: `Bearer ${token.accessToken}`,
        'Content-Type': 'application/json'
      }
    });
    
    // Return response from the API
    return NextResponse.json(response.data);
  } catch (error: any) {
    console.error('Error creating deposit:', error.response?.data || error.message);
    
    // Return proper error response
    return NextResponse.json(
      { error: error.response?.data?.detail || error.message || 'Failed to create deposit' },
      { status: error.response?.status || 500 }
    );
  }
} 