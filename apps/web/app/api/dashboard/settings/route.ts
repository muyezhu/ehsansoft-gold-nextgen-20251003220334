import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

// GET /api/dashboard/settings - Retrieve user dashboard settings
export async function GET() {
  try {
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const settings = await prisma.userDashboardSettings.findUnique({
      where: {
        userId: session.user.id
      }
    });
    
    if (!settings) {
      return NextResponse.json({ widgetsConfig: null }, { status: 200 });
    }
    
    return NextResponse.json({
      widgetsConfig: settings.widgetsConfig
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching user dashboard settings:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard settings' }, { status: 500 });
  }
}

// POST /api/dashboard/settings - Save user dashboard settings
export async function POST(request: Request) {
  try {
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const data = await request.json();
    
    if (!data || !data.widgetsConfig) {
      return NextResponse.json({ error: 'Invalid settings data' }, { status: 400 });
    }
    
    const widgetsConfig = typeof data.widgetsConfig === 'string' 
      ? data.widgetsConfig 
      : JSON.stringify(data.widgetsConfig);
    
    // Use upsert to create or update
    const settings = await prisma.userDashboardSettings.upsert({
      where: {
        userId: session.user.id
      },
      update: {
        widgetsConfig: widgetsConfig,
        updatedAt: new Date()
      },
      create: {
        userId: session.user.id,
        widgetsConfig: widgetsConfig
      }
    });
    
    return NextResponse.json({ 
      success: true,
      settings
    }, { status: 200 });
  } catch (error) {
    console.error('Error saving user dashboard settings:', error);
    return NextResponse.json({ error: 'Failed to save dashboard settings' }, { status: 500 });
  }
} 