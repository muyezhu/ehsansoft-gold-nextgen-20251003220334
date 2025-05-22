import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getToken } from '@/lib/auth0';

// Order status types
type OrderStatus = 'pending' | 'processing' | 'completed' | 'cancelled';
type OrderType = 'buy' | 'sell';

export async function GET(request: Request) {
  try {
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'all';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const offset = (page - 1) * limit;
    
    // Generate mock orders data
    const allOrders = generateMockOrders(100);
    
    // Filter by status if needed
    let filteredOrders = allOrders;
    if (status !== 'all') {
      filteredOrders = allOrders.filter(order => order.status === status);
    }
    
    // Apply pagination
    const paginatedOrders = filteredOrders.slice(offset, offset + limit);
    const total = filteredOrders.length;
    
    return NextResponse.json({
      success: true,
      data: paginatedOrders,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
    
  } catch (error) {
    console.error('Error fetching admin orders:', error);
    return NextResponse.json({ 
      success: false,
      error: 'Failed to fetch orders' 
    }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { orderId, action } = await request.json();
    
    if (!orderId) {
      return NextResponse.json({ 
        success: false,
        error: 'Order ID is required' 
      }, { status: 400 });
    }
    
    if (!['approve', 'reject', 'cancel'].includes(action)) {
      return NextResponse.json({ 
        success: false,
        error: 'Invalid action' 
      }, { status: 400 });
    }
    
    // In a real implementation, this would update the order in the database
    // For now, we'll just return success
    
    return NextResponse.json({
      success: true,
      message: `Order ${orderId} has been ${action}ed successfully`,
      data: {
        id: orderId,
        status: action === 'approve' ? 'completed' : action === 'reject' ? 'rejected' : 'cancelled'
      }
    });
    
  } catch (error) {
    console.error('Error updating order:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to update order' 
    }, { status: 500 });
  }
}

// Helper function to generate mock order data
function generateMockOrders(count: number) {
  const statuses = ['pending', 'completed', 'rejected', 'cancelled'];
  const types = ['buy', 'sell'];
  const orders = [];
  
  for (let i = 0; i < count; i++) {
    const type = types[Math.floor(Math.random() * types.length)];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const amount = Math.random() * 10 + 0.1; // Between 0.1 and 10.1 grams
    const unitPrice = 26500000 + Math.floor(Math.random() * 1000000); // Price fluctuation
    const totalPrice = Math.round(amount * unitPrice);
    
    // Create dates with more recent ones more likely to be pending
    const now = new Date();
    const daysAgo = status === 'pending' ? 
      Math.floor(Math.random() * 2) : // Pending orders are newer
      Math.floor(Math.random() * 30);  // Other statuses can be older
    
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);
    
    orders.push({
      id: `ORD-${100000 + i}`,
      userId: `USR-${10000 + Math.floor(Math.random() * 1000)}`,
      userName: `User ${Math.floor(Math.random() * 1000)}`,
      type,
      status,
      amount: parseFloat(amount.toFixed(4)),
      unitPrice,
      totalPrice,
      fee: Math.round(totalPrice * 0.01), // 1% fee
      createdAt: date.toISOString(),
      updatedAt: status === 'pending' ? null : new Date(date.getTime() + 1000 * 60 * 60 * 2).toISOString(),
      notes: status === 'rejected' ? 'Failed verification' : null
    });
  }
  
  // Sort by date, most recent first
  return orders.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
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