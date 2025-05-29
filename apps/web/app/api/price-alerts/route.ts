import { NextRequest, NextResponse } from 'next/server';
import { auth0 } from '@/lib/auth0-client';
import { prisma } from '@/lib/db';
import { z } from 'zod';

// Schema for creating a price alert
const createAlertSchema = z.object({
  asset: z.string().min(1).max(20),
  targetPrice: z.number().positive(),
  condition: z.enum(['ABOVE', 'BELOW', 'PERCENT_CHANGE_UP', 'PERCENT_CHANGE_DOWN']),
  percentThreshold: z.number().positive().optional(),
  notificationMethod: z.enum(['APP', 'EMAIL', 'SMS', 'PUSH']).default('APP'),
  isRepeating: z.boolean().default(false),
  cooldownMinutes: z.number().int().positive().default(1440),
  expiresAt: z.string().datetime().optional(),
});

// GET /api/price-alerts - Get user's price alerts
export async function GET(req: NextRequest) {
  try {
    // Authenticate user
    const session = await auth0.getSession(req);
    
    if (!session?.user?.sub) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // Get query parameters
    const searchParams = req.nextUrl.searchParams;
    const asset = searchParams.get('asset');
    const status = searchParams.get('status');
    
    // Build filter
    const filter: {
      userId: string;
      asset?: string;
      status?: string;
    } = {
      userId: session.user.sub,
    };
    
    // Add asset filter if provided
    if (asset) {
      filter.asset = asset;
    }
    
    // Add status filter if provided
    if (status) {
      filter.status = status;
    }
    
    // Get price alerts from database
    const alerts = await prisma.priceAlert.findMany({
      where: filter,
      orderBy: { createdAt: 'desc' },
    });
    
    return NextResponse.json({
      success: true,
      data: alerts,
    });
    
  } catch (error) {
    console.error('Error getting price alerts:', error);
    return NextResponse.json(
      { error: 'Failed to get price alerts' },
      { status: 500 }
    );
  }
}

// POST /api/price-alerts - Create a new price alert
export async function POST(req: NextRequest) {
  try {
    // Authenticate user
    const session = await auth0.getSession(req);
    
    if (!session?.user?.sub) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    
    // Validate input data
    const validatedData = createAlertSchema.safeParse(body);
    
    if (!validatedData.success) {
      return NextResponse.json(
        { error: 'Invalid input data', details: validatedData.error.format() },
        { status: 400 }
      );
    }
    
    // Check if user has reached the maximum number of active alerts (limit to 10 per user)
    const activeAlertsCount = await prisma.priceAlert.count({
      where: {
        userId: session.user.sub,
        status: 'ACTIVE',
      },
    });
    
    if (activeAlertsCount >= 10) {
      return NextResponse.json(
        { error: 'Maximum number of active alerts reached (10)' },
        { status: 400 }
      );
    }
    
    // Create new price alert
    const data = validatedData.data;
    const alert = await prisma.priceAlert.create({
      data: {
        userId: session.user.sub,
        asset: data.asset,
        targetPrice: data.targetPrice,
        condition: data.condition,
        percentThreshold: data.percentThreshold,
        notificationMethod: data.notificationMethod,
        isRepeating: data.isRepeating,
        cooldownMinutes: data.cooldownMinutes,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
        status: 'ACTIVE',
      },
    });
    
    return NextResponse.json({
      success: true,
      data: alert,
    }, { status: 201 });
    
  } catch (error) {
    console.error('Error creating price alert:', error);
    return NextResponse.json(
      { error: 'Failed to create price alert' },
      { status: 500 }
    );
  }
}

// DELETE /api/price-alerts - Delete all price alerts for a user
export async function DELETE(req: NextRequest) {
  try {
    // Authenticate user
    const session = await auth0.getSession(req);
    
    if (!session?.user?.sub) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // Get query parameters
    const searchParams = req.nextUrl.searchParams;
    const all = searchParams.get('all') === 'true';
    
    if (!all) {
      return NextResponse.json(
        { error: 'Parameter ?all=true is required for safety' },
        { status: 400 }
      );
    }
    
    // Delete all price alerts for the user
    const { count } = await prisma.priceAlert.deleteMany({
      where: {
        userId: session.user.sub,
      },
    });
    
    return NextResponse.json({
      success: true,
      message: `${count} price alerts deleted`,
    });
    
  } catch (error) {
    console.error('Error deleting price alerts:', error);
    return NextResponse.json(
      { error: 'Failed to delete price alerts' },
      { status: 500 }
    );
  }
} 