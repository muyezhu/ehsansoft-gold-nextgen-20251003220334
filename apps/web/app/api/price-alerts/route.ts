import { NextRequest, NextResponse } from 'next/server';
import { auth0 } from '@/lib/auth0-client';
import { prisma } from '@/lib/db';
import { z } from 'zod';
import { validateAuth0Authentication } from '@/lib/auth/auth0-utils';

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
    // Validate authentication
    await validateAuth0Authentication(req);
    
    // Get the session
    const session = await auth0.getSession(req);

    // If no session, return unauthorized
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get query parameters
    const { searchParams } = req.nextUrl;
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

    // Add optional filters
    if (asset) filter.asset = asset;
    if (status) filter.status = status;

    // Mock response - in production, this would fetch from database
    const alerts = [
      {
        id: '1',
        userId: session.user.sub,
        asset: 'GOLD',
        targetPrice: 1950.50,
        currentPrice: 1945.75,
        condition: 'ABOVE',
        status: 'ACTIVE',
        notificationMethod: 'APP',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isRepeating: false,
        cooldownMinutes: 1440,
      },
      {
        id: '2',
        userId: session.user.sub,
        asset: 'SILVER',
        targetPrice: 25.75,
        currentPrice: 25.20,
        condition: 'BELOW',
        status: 'ACTIVE',
        notificationMethod: 'EMAIL',
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        isRepeating: true,
        cooldownMinutes: 60,
      }
    ];

    // Filter alerts based on filter criteria
    const filteredAlerts = alerts.filter(alert => {
      let match = true;
      if (filter.asset) match = match && alert.asset === filter.asset;
      if (filter.status) match = match && alert.status === filter.status;
      return match;
    });

    return NextResponse.json({ 
      success: true, 
      data: filteredAlerts
    });

  } catch (error) {
    console.error('Error getting price alerts:', error);
    return NextResponse.json({ 
      error: 'Failed to fetch price alerts' 
    }, { status: 500 });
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