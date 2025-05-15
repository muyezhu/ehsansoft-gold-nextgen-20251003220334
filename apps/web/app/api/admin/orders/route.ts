import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getToken } from '@/lib/auth0';

// Order status types
type OrderStatus = 'pending' | 'processing' | 'completed' | 'cancelled';
type OrderType = 'buy' | 'sell';

export async function GET(request: Request) {
  try {
    // Get authenticated user session and token
    const session = await getSession();
    const token = await getToken();
    
    // Check if user is admin
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const type = searchParams.get('type') || undefined;
    const status = searchParams.get('status') || undefined;
    const fromDate = searchParams.get('fromDate') || undefined;
    const toDate = searchParams.get('toDate') || undefined;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const per = parseInt(searchParams.get('per') || '10', 10);
    const sortField = searchParams.get('sort') || 'createdAt';
    const sortDirection = searchParams.get('order') || 'desc';

    // Prepare query parameters for backend API call
    const backendParams = new URLSearchParams();
    if (type && type !== 'all') backendParams.append('order_type', type);
    if (status && status !== 'all') backendParams.append('status', status);
    if (fromDate) backendParams.append('from_date', fromDate);
    if (toDate) backendParams.append('to_date', toDate);
    backendParams.append('page', page.toString());
    backendParams.append('per_page', per.toString());
    
    // Handle search parameter separately (not directly supported by backend)
    if (search) {
      // Try to parse search as user_id if it's a number
      const userId = parseInt(search);
      if (!isNaN(userId)) {
        backendParams.append('user_id', userId.toString());
      }
      // Note: Full text search would need to be implemented in the backend
    }

    // Call backend API
    const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:8000/api/v1';
    const response = await fetch(`${apiBaseUrl}/admin/orders?${backendParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    // Transform backend response to match frontend expected format
    const formattedOrders = data.items.map((order: any) => ({
      id: order.id,
      userId: order.user_id,
      userName: order.user_email || 'Unknown User',
      type: order.order_type,
      amount: order.quantity,
      price: order.price,
      totalValue: order.total_amount,
      status: order.status,
      createdAt: order.created_at,
      completedAt: order.completed_at,
    }));

    // Return formatted data with pagination info
    return NextResponse.json({
      orders: formattedOrders,
      total: data.total,
      page: data.page,
      per: data.per_page,
      totalPages: data.total_pages,
    });
    
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    // Get authenticated user session and token
    const session = await getSession();
    const token = await getToken();
    
    // Check if user is admin
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse request body
    const data = await request.json();
    
    // Validate required fields
    if (!data.orderId || !data.status) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Only allow valid status changes
    const validStatuses: OrderStatus[] = ['pending', 'processing', 'completed', 'cancelled'];
    if (!validStatuses.includes(data.status as OrderStatus)) {
      return NextResponse.json({ error: 'Invalid status value' }, { status: 400 });
    }

    // Call backend API to update order status
    const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:8000/api/v1';
    const response = await fetch(`${apiBaseUrl}/admin/orders/${data.orderId}/status`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        status: data.status
      })
    });

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status} ${response.statusText}`);
    }

    const updatedOrder = await response.json();

    return NextResponse.json({
      success: true,
      order: updatedOrder
    });
    
  } catch (error) {
    console.error('Error updating order:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 