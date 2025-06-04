import { NextResponse } from 'next/server';
import { validateAdminAccess } from '@/lib/api/admin-auth';
import prisma from '@/lib/prisma';

// Order status types
type OrderStatus = 'pending' | 'processing' | 'completed' | 'cancelled';
type OrderType = 'buy' | 'sell';

export async function GET(request: Request) {
  try {
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'all';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status !== 'all') {
      where.status = status.toUpperCase();
    }

    const [total, orders] = await prisma.$transaction([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          user: { select: { id: true, name: true } },
        },
      }),
    ]);

    const formatted = orders.map(o => ({
      id: o.id,
      userId: o.userId,
      userName: o.user?.name || null,
      type: o.orderType.toLowerCase(),
      status: o.status.toLowerCase(),
      amount: Number(o.quantity),
      unitPrice: Number(o.price),
      totalPrice: Number(o.totalAmount),
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      data: formatted,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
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
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;

    const { orderId, status } = await request.json();

    if (!orderId || !status) {
      return NextResponse.json(
        { success: false, error: 'Order ID and status are required' },
        { status: 400 }
      );
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data: { status: status.toUpperCase() },
    });

    return NextResponse.json({ success: true, data: order });
  } catch (error) {
    console.error('Error updating order:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update order' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;

    const data = await request.json();
    if (!data.userId || !data.type || !data.quantity || !data.price) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const order = await prisma.order.create({
      data: {
        userId: data.userId,
        orderType: data.type.toUpperCase(),
        asset: data.asset || 'GOLD',
        quantity: data.quantity,
        price: data.price,
        totalAmount: data.totalAmount || data.price * data.quantity,
        status: data.status ? data.status.toUpperCase() : 'PENDING',
      },
    });

    return NextResponse.json({ success: true, order });
  } catch (error) {
    console.error('Error updating order:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
