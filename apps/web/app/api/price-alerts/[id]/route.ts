import { NextRequest, NextResponse } from 'next/server';
import { auth0 } from '@/lib/auth0-client';
import { prisma } from '@/lib/db';
import { z } from 'zod';

// Schema for updating a price alert
const updateAlertSchema = z.object({
  targetPrice: z.number().positive().optional(),
  condition: z.enum(['ABOVE', 'BELOW', 'PERCENT_CHANGE_UP', 'PERCENT_CHANGE_DOWN']).optional(),
  percentThreshold: z.number().positive().optional(),
  notificationMethod: z.enum(['APP', 'EMAIL', 'SMS', 'PUSH']).optional(),
  isRepeating: z.boolean().optional(),
  cooldownMinutes: z.number().int().positive().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  status: z.enum(['ACTIVE', 'EXPIRED', 'DELETED']).optional(),
});

// GET /api/price-alerts/[id] - Get a specific price alert
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Authenticate user
    const session = await auth0.getSession(req);
    
    if (!session?.user?.sub) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // Get price alert by ID
    const alert = await prisma.priceAlert.findUnique({
      where: {
        id: params.id,
      },
    });
    
    // Check if alert exists
    if (!alert) {
      return NextResponse.json(
        { error: 'Price alert not found' },
        { status: 404 }
      );
    }
    
    // Check if alert belongs to the authenticated user
    if (alert.userId !== session.user.sub) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: alert,
    });
    
  } catch (error) {
    console.error('Error getting price alert:', error);
    return NextResponse.json(
      { error: 'Failed to get price alert' },
      { status: 500 }
    );
  }
}

// PUT /api/price-alerts/[id] - Update a specific price alert
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Authenticate user
    const session = await auth0.getSession(req);
    
    if (!session?.user?.sub) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // Check if alert exists and belongs to user
    const existingAlert = await prisma.priceAlert.findUnique({
      where: {
        id: params.id,
      },
    });
    
    if (!existingAlert) {
      return NextResponse.json(
        { error: 'Price alert not found' },
        { status: 404 }
      );
    }
    
    if (existingAlert.userId !== session.user.sub) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    
    // Validate input data
    const validatedData = updateAlertSchema.safeParse(body);
    
    if (!validatedData.success) {
      return NextResponse.json(
        { error: 'Invalid input data', details: validatedData.error.format() },
        { status: 400 }
      );
    }
    
    // Update price alert
    const data = validatedData.data;
    const updatedAlert = await prisma.priceAlert.update({
      where: {
        id: params.id,
      },
      data: {
        ...data,
        expiresAt: data.expiresAt === null ? null : 
                   data.expiresAt ? new Date(data.expiresAt) : undefined,
        updatedAt: new Date(),
      },
    });
    
    return NextResponse.json({
      success: true,
      data: updatedAlert,
    });
    
  } catch (error) {
    console.error('Error updating price alert:', error);
    return NextResponse.json(
      { error: 'Failed to update price alert' },
      { status: 500 }
    );
  }
}

// DELETE /api/price-alerts/[id] - Delete a specific price alert
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Authenticate user
    const session = await auth0.getSession(req);
    
    if (!session?.user?.sub) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // Check if alert exists and belongs to user
    const existingAlert = await prisma.priceAlert.findUnique({
      where: {
        id: params.id,
      },
    });
    
    if (!existingAlert) {
      return NextResponse.json(
        { error: 'Price alert not found' },
        { status: 404 }
      );
    }
    
    if (existingAlert.userId !== session.user.sub) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }
    
    // Delete price alert
    await prisma.priceAlert.delete({
      where: {
        id: params.id,
      },
    });
    
    return NextResponse.json({
      success: true,
      message: 'Price alert deleted',
    });
    
  } catch (error) {
    console.error('Error deleting price alert:', error);
    return NextResponse.json(
      { error: 'Failed to delete price alert' },
      { status: 500 }
    );
  }
} 