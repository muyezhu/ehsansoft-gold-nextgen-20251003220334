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
    
    // Try to get from backend API
    try {
      const response = await axios.get(`${API_BASE_URL}/payment-methods`, {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });
      
      return NextResponse.json(response.data);
    } catch (error: any) {
      // If backend API is not available or returns an error,
      // fall back to hard-coded payment methods
      console.warn('Error fetching payment methods from API, using fallback:', error.message);
      
      return NextResponse.json([
        {
          id: 'zarinpal',
          name: 'زرین‌پال',
          description: 'پرداخت امن از طریق درگاه زرین‌پال',
          logoUrl: '/images/payment/zarinpal.svg',
          isActive: true
        },
        {
          id: 'sadad',
          name: 'سداد (بانک ملی)',
          description: 'پرداخت مستقیم از طریق درگاه بانک ملی',
          logoUrl: '/images/payment/sadad.svg',
          isActive: true
        },
        {
          id: 'mellat',
          name: 'به‌پرداخت (بانک ملت)',
          description: 'پرداخت مستقیم از طریق درگاه بانک ملت',
          logoUrl: '/images/payment/mellat.svg',
          isActive: true
        },
        {
          id: 'sep',
          name: 'سپ (بانک سامان)',
          description: 'پرداخت مستقیم از طریق درگاه بانک سامان',
          logoUrl: '/images/payment/sep.svg',
          isActive: true
        },
        {
          id: 'idpay',
          name: 'آیدی پی',
          description: 'پرداخت امن از طریق درگاه آیدی پی',
          logoUrl: '/images/payment/idpay.svg',
          isActive: true
        }
      ]);
    }
  } catch (error: any) {
    console.error('Error in payment methods route:', error);
    
    return NextResponse.json(
      { error: 'Failed to fetch payment methods' },
      { status: 500 }
    );
  }
} 