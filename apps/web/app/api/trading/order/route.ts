import { NextRequest, NextResponse } from 'next/server';
import { auth0 } from '@/lib/auth0';

// Backend API base URL
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

// Order types
type OrderType = 'buy' | 'sell';
type OrderStatus = 'pending' | 'completed' | 'cancelled' | 'failed';

interface OrderRequest {
  type: OrderType;
  amount: number; // For buy: amount in IRR, for sell: amount in grams
  amountUnit: 'irt' | 'gold';
  pricePerGram?: number; // Optional - if not provided, current market price is used
}

interface OrderResponse {
  id: string;
  type: OrderType;
  status: OrderStatus;
  amount: number;
  amountUnit: 'irt' | 'gold';
  goldAmount: number; // in grams
  irtAmount: number; // in IRR
  pricePerGram: number; // in IRR
  fee: number; // in IRR
  totalAmount: number; // irtAmount + fee (for buy) or irtAmount - fee (for sell)
  createdAt: string;
  completedAt: string | null;
}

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
    const requiredFields = ['type', 'amount', 'amountUnit'];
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

// GET endpoint - Get list of user's trading orders with optional filters
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const type = searchParams.get('type') || 'all'; // 'buy', 'sell', 'all'
    const status = searchParams.get('status') || 'all'; // 'pending', 'completed', 'cancelled', 'failed'
    
    // Generate mock orders (in a real app, would fetch from DB)
    const orders = generateMockOrders(30);
    
    // Apply filters
    let filteredOrders = [...orders];
    
    if (type !== 'all') {
      filteredOrders = filteredOrders.filter(order => order.type === type);
    }
    
    if (status !== 'all') {
      filteredOrders = filteredOrders.filter(order => order.status === status);
    }
    
    // Apply pagination
    const offset = (page - 1) * limit;
    const paginatedOrders = filteredOrders.slice(offset, offset + limit);
    
    return NextResponse.json({
      success: true,
      data: paginatedOrders,
      pagination: {
        total: filteredOrders.length,
        page,
        limit,
        totalPages: Math.ceil(filteredOrders.length / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching trading orders:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch trading orders' },
      { status: 500 }
    );
  }
}

// Helper function to generate mock orders
function generateMockOrders(count: number): OrderResponse[] {
  const orders: OrderResponse[] = [];
  const types: OrderType[] = ['buy', 'sell'];
  const statuses: OrderStatus[] = ['pending', 'completed', 'cancelled', 'failed'];
  
  for (let i = 0; i < count; i++) {
    const type = types[Math.floor(Math.random() * types.length)];
    
    // More likely to be completed than other statuses
    const status = Math.random() > 0.3 ? 
      'completed' : 
      statuses[Math.floor(Math.random() * statuses.length)];
    
    // Determine creation date (within last 30 days)
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - Math.floor(Math.random() * 30));
    
    // Determine completion date if applicable
    let completedAt = null;
    if (status === 'completed' || status === 'cancelled' || status === 'failed') {
      completedAt = new Date(createdAt);
      completedAt.setHours(completedAt.getHours() + Math.floor(Math.random() * 48));
    }
    
    // Generate random gold amount between 0.1 and 5 grams
    const goldAmount = parseFloat((Math.random() * 4.9 + 0.1).toFixed(4));
    
    // Current gold price with some randomness
    const pricePerGram = Math.round(27500000 + (Math.random() - 0.5) * 1000000);
    
    // Calculate IRT amount
    const irtAmount = Math.round(goldAmount * pricePerGram);
    
    // Calculate fee (0.5%)
    const fee = Math.round(irtAmount * 0.005);
    
    // Total amount
    const totalAmount = type === 'buy' ? irtAmount + fee : irtAmount - fee;
    
    orders.push({
      id: `ORD-${10000 + i}`,
      type,
      status,
      amount: type === 'buy' ? irtAmount : goldAmount,
      amountUnit: type === 'buy' ? 'irt' : 'gold',
      goldAmount,
      irtAmount,
      pricePerGram,
      fee,
      totalAmount,
      createdAt: createdAt.toISOString(),
      completedAt: completedAt ? completedAt.toISOString() : null
    });
  }
  
  // Sort by creation date, most recent first
  return orders.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
} 