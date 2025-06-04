import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { NotificationPreferences } from '@/types/notification-unified';

/**
 * GET /api/notifications/preferences
 * Get notification preferences for the authenticated user
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    const userId = session.user.id;
    
    // Get user's notification preferences
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { 
        notificationPreferences: true 
      }
    });
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    // If user has no preferences, return default preferences
    if (!user.notificationPreferences) {
      // Create default preferences structure
      const defaultPreferences = {
        settings: {
          'ACCOUNT': {
            'EMAIL': true,
            'IN_APP': true,
          },
          'TRANSACTION': {
            'EMAIL': true,
            'IN_APP': true,
          },
          'PRICE_ALERT': {
            'EMAIL': true,
            'IN_APP': true,
          },
          'SYSTEM': {
            'EMAIL': true,
            'IN_APP': true,
          },
          'MARKETING': {
            'EMAIL': false,
            'IN_APP': true,
          },
        },
        quietHours: {
          enabled: false,
          start: '22:00',
          end: '08:00',
        },
      };
      
      // Save default preferences for the user
      await prisma.user.update({
        where: { id: userId },
        data: {
          notificationPreferences: defaultPreferences
        }
      });
      
      return NextResponse.json(defaultPreferences);
    }
    
    // Return user's preferences
    return NextResponse.json(user.notificationPreferences);
  } catch (error) {
    console.error('Error fetching notification preferences:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notification preferences' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/notifications/preferences
 * Update notification preferences for the authenticated user
 */
export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    const userId = session.user.id;
    const preferences = await req.json() as NotificationPreferences;
    
    // Validate preferences structure
    if (!preferences.settings || !preferences.quietHours) {
      return NextResponse.json(
        { error: 'Invalid preferences format' },
        { status: 400 }
      );
    }
    
    // Update user's notification preferences
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        notificationPreferences: preferences
      },
      select: {
        notificationPreferences: true
      }
    });
    
    return NextResponse.json(updatedUser.notificationPreferences);
  } catch (error) {
    console.error('Error updating notification preferences:', error);
    return NextResponse.json(
      { error: 'Failed to update notification preferences' },
      { status: 500 }
    );
  }
} 