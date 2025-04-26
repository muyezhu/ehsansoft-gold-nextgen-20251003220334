import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import {
  getUserNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  NotificationType
} from '@/lib/notifications/service';

/**
 * GET /api/notifications
 * Retrieve notifications for the authenticated user
 * Used as a fallback when WebSockets are not available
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
    
    // Get limit from query params (default to 50)
    const url = new URL(req.url);
    const limit = parseInt(url.searchParams.get('limit') || '50', 10);
    const onlyUnread = url.searchParams.get('unread') === 'true';
    
    // Get notifications for the user
    const notifications = await prisma.notification.findMany({
      where: {
        userId,
        ...(onlyUnread && { read: false }),
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: Math.min(limit, 100), // Cap at 100 to prevent abuse
    });
    
    // Format notifications for client
    const formattedNotifications = notifications.map(notification => ({
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      timestamp: notification.createdAt.toISOString(),
      read: notification.read,
      link: notification.link || undefined,
      data: notification.data ? JSON.parse(notification.data) : undefined,
    }));
    
    // Get unread count
    const unreadCount = onlyUnread 
      ? formattedNotifications.length 
      : await prisma.notification.count({
          where: {
            userId,
            read: false,
          },
        });
    
    return NextResponse.json({
      notifications: formattedNotifications,
      unreadCount,
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notifications' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/notifications
 * Create a notification for testing purposes (in development only)
 */
export async function POST(req: NextRequest) {
  // Only allow in development environment
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json(
      { error: 'This endpoint is only available in development' },
      { status: 403 }
    );
  }
  
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    const userId = session.user.id;
    const body = await req.json();
    
    // Validate request body
    if (!body.title || !body.message || !body.type) {
      return NextResponse.json(
        { error: 'Missing required fields: title, message, type' },
        { status: 400 }
      );
    }
    
    // Create a notification for testing
    const notification = await prisma.notification.create({
      data: {
        userId,
        type: body.type,
        title: body.title,
        message: body.message,
        link: body.link,
        data: body.data ? JSON.stringify(body.data) : null,
        read: false,
      },
    });
    
    return NextResponse.json({
      id: notification.id,
      success: true,
      message: 'Notification created',
    });
  } catch (error) {
    console.error('Error creating notification:', error);
    return NextResponse.json(
      { error: 'Failed to create notification' },
      { status: 500 }
    );
  }
}

// Mark notification as read or delete a notification
export async function PATCH(request: NextRequest) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    );
  }
  
  try {
    const { action, id, all = false, types } = await request.json();
    
    if (!action) {
      return NextResponse.json(
        { error: 'Action is required' },
        { status: 400 }
      );
    }
    
    // Handle different actions
    switch (action) {
      case 'markAsRead':
        if (all) {
          await markAllAsRead(session.user.id, { types });
          return NextResponse.json({ success: true, message: 'All notifications marked as read' });
        } else if (id) {
          await markAsRead(id, session.user.id);
          return NextResponse.json({ success: true, message: 'Notification marked as read' });
        } else {
          return NextResponse.json(
            { error: 'Notification ID is required when not marking all as read' },
            { status: 400 }
          );
        }
        
      case 'delete':
        if (!id) {
          return NextResponse.json(
            { error: 'Notification ID is required' },
            { status: 400 }
          );
        }
        
        await deleteNotification(id, session.user.id);
        return NextResponse.json({ success: true, message: 'Notification deleted' });
        
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Error updating notification:', error);
    return NextResponse.json(
      { error: 'Failed to update notification' },
      { status: 500 }
    );
  }
} 