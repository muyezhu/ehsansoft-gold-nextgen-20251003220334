import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { validateAdminAccess } from '@/lib/api/admin-auth';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;

    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        user: { select: { id: true, name: true } },
        paymentMethod: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: order });
  } catch (error) {
    console.error('Error fetching order:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch order' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;

    const data = await request.json();

    const order = await prisma.order.update({
      where: { id: params.id },
      data: {
        status: data.status ? data.status.toUpperCase() : undefined,
        price: data.price,
        quantity: data.quantity,
        totalAmount: data.totalAmount,
      },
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

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const authResponse = await validateAdminAccess();
    if (authResponse) return authResponse;

    await prisma.order.delete({ where: { id: params.id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting order:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete order' },
      { status: 500 }
    );
  }
}
