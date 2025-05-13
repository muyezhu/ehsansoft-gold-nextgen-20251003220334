import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { formatISO } from 'date-fns';

// Order status types
type OrderStatus = 'pending' | 'processing' | 'completed' | 'cancelled';
type OrderType = 'buy' | 'sell';

interface OrderResponse {
  id: string;
  userId: string;
  type: string;
  amount: number;
  price: number;
  totalValue: number;
  status: string;
  createdAt: Date;
  completedAt: Date | null;
  user: {
    name: string | null;
  } | null;
}

export async function GET(request: Request) {
  try {
    // Get authenticated user
    const session = await getSession();
    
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
    const offset = (page - 1) * per;

    // Build filters for Prisma query
    const whereClause: any = {};
    
    if (search) {
      whereClause.OR = [
        { id: { contains: search, mode: 'insensitive' } },
        { user: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }
    
    if (type && type !== 'all') {
      whereClause.type = type;
    }
    
    if (status && status !== 'all') {
      whereClause.status = status;
    }
    
    if (fromDate) {
      whereClause.createdAt = {
        ...(whereClause.createdAt || {}),
        gte: new Date(fromDate),
      };
    }
    
    if (toDate) {
      const endDate = new Date(toDate);
      endDate.setHours(23, 59, 59, 999);
      
      whereClause.createdAt = {
        ...(whereClause.createdAt || {}),
        lte: endDate,
      };
    }

    // Build sort object
    const orderBy: any = {};
    orderBy[sortField] = sortDirection;

    // Execute query with pagination
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: whereClause,
        select: {
          id: true,
          userId: true,
          type: true,
          amount: true,
          price: true,
          totalValue: true,
          status: true,
          createdAt: true,
          completedAt: true,
          user: {
            select: {
              name: true,
            },
          },
        },
        skip: offset,
        take: per,
        orderBy,
      }),
      prisma.order.count({ where: whereClause }),
    ]);

    // Format order data for response
    const formattedOrders = orders.map((order: OrderResponse) => ({
      id: order.id,
      userId: order.userId,
      userName: order.user?.name || 'Unknown User',
      type: order.type,
      amount: order.amount,
      price: order.price,
      totalValue: order.totalValue,
      status: order.status,
      createdAt: order.createdAt.toISOString(),
      completedAt: order.completedAt ? order.completedAt.toISOString() : null,
    }));

    // Return paginated results
    return NextResponse.json({
      orders: formattedOrders,
      total,
      page,
      per,
      totalPages: Math.ceil(total / per),
    });
    
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    // Get authenticated user
    const session = await getSession();
    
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

    // Update order
    const updatedOrder = await prisma.order.update({
      where: {
        id: data.orderId,
      },
      data: {
        status: data.status,
        completedAt: data.status === 'completed' ? new Date() : (data.status === 'cancelled' ? null : undefined),
        // Add audit log entry
        orderLogs: {
          create: {
            action: 'status_update',
            performedById: session.user.id,
            details: JSON.stringify({
              previousStatus: data.previousStatus,
              newStatus: data.status,
              notes: data.notes || '',
            }),
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      order: updatedOrder,
    });
    
  } catch (error) {
    console.error('Error updating order:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 