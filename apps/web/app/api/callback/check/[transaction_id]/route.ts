import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { cookies } from 'next/headers';

// Backend API base URL
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

// Define the transaction response type
interface TransactionStatusResponse {
  status: 'COMPLETED' | 'PENDING' | 'FAILED' | 'CANCELLED' | string;
  transaction_id: string;
  amount?: string;
  created_at?: string;
  updated_at?: string;
  payment_method?: string;
  reference_id?: string;
  error_message?: string;
}

/**
 * Get access token from cookies
 */
async function getAccessToken() {
  const cookieStore = cookies();
  const sessionCookie = cookieStore.get('next-auth.session-token');
  
  if (!sessionCookie) {
    return null;
  }
  
  // In a real implementation, you would decode the session token
  // or use a session management library to get the actual access token
  return 'session-token-placeholder';
}

/**
 * Get transaction status
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { transaction_id: string } }
) {
  try {
    // Get transaction ID from URL parameters
    const transactionId = params.transaction_id;
    
    if (!transactionId) {
      return NextResponse.json(
        { error: 'Transaction ID is required' },
        { status: 400 }
      );
    }
    
    // Get access token
    const token = await getAccessToken();
    
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Call backend API with authentication token
    const response = await axios.get<TransactionStatusResponse>(`${API_BASE_URL}/deposits/status/${transactionId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const data = response.data;
    
    // Return the transaction status
    return NextResponse.json({
      success: data.status === 'COMPLETED',
      transaction_id: transactionId,
      message: getStatusMessage(data.status),
      status: data.status,
      details: data
    });
  } catch (error: any) {
    console.error('Error checking transaction status:', error.response?.data || error.message);
    
    // Return proper error response
    return NextResponse.json(
      { 
        success: false,
        transaction_id: params.transaction_id,
        message: error.response?.data?.detail || error.message || 'Failed to check transaction status',
        status: 'ERROR'
      },
      { status: error.response?.status || 500 }
    );
  }
}

/**
 * Get a user-friendly message based on transaction status
 */
function getStatusMessage(status: string): string {
  switch (status) {
    case 'COMPLETED':
      return 'Payment was successful and your wallet has been credited.';
    case 'PENDING':
      return 'Payment is still being processed. Please check back later.';
    case 'FAILED':
      return 'Payment failed. Please try again or use a different payment method.';
    case 'CANCELLED':
      return 'Payment was cancelled.';
    default:
      return `Payment status: ${status}`;
  }
} 