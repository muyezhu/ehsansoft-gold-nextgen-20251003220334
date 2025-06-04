import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import axios from 'axios';

// Backend API base URL
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

/**
 * Get available payment methods
 */
export async function GET(req: NextRequest) {
  try {
    // Get authentication token from cookies
    const cookieStore = cookies();
    const authToken = cookieStore.get('auth-token')?.value;
    
    if (!authToken) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const response = await axios.get(`${API_BASE_URL}/payment-methods`, {
      headers: {
        Authorization: `Bearer ${authToken}`
      }
    });

    return NextResponse.json(response.data);
  } catch (error: any) {
    console.error('Error in payment methods route:', error);
    
    return NextResponse.json(
      { error: 'Failed to fetch payment methods' },
      { status: 500 }
    );
  }
} 