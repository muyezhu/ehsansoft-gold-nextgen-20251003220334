import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

// GET /api/dashboard/settings - Retrieve user's dashboard settings
export async function GET() {
  try {
    // Get authenticated user
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const userId = session.user.id;
    
    // Retrieve dashboard settings from database
    const dashboardSettings = await prisma.userDashboardSettings.findUnique({
      where: {
        userId: userId
      }
    });
    
    // Return the dashboard settings, or an empty object if none exist
    return NextResponse.json({
      widgetsConfig: dashboardSettings?.widgetsConfig || '{}'
    });
    
  } catch (error) {
    console.error('Error fetching dashboard settings:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/dashboard/settings - Save user's dashboard settings
export async function POST(request: Request) {
  try {
    // Get authenticated user
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const userId = session.user.id;
    
    // Parse request body
    const data = await request.json();
    
    if (!data.widgetsConfig) {
      return NextResponse.json({ error: 'Missing widgets configuration' }, { status: 400 });
    }
    
    // Update or create dashboard settings
    const dashboardSettings = await prisma.userDashboardSettings.upsert({
      where: {
        userId: userId
      },
      update: {
        widgetsConfig: data.widgetsConfig
      },
      create: {
        userId: userId,
        widgetsConfig: data.widgetsConfig
      }
    });
    
    return NextResponse.json({
      success: true,
      message: 'Dashboard settings saved successfully'
    });
    
  } catch (error) {
    console.error('Error saving dashboard settings:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 