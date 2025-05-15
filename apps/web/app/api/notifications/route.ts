/**
 * API route to fetch notifications
 * Used as a fallback when WebSocket notification feed is unavailable
 */

import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  getUserNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  NotificationType
} from '@/lib/notifications/service';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  link?: string;
}

    // Get auth token from cookie
    const cookieStore = cookies();
    const token = cookieStore.get('auth-token')?.value;
  
    if (!token) {
    return NextResponse.json(
        { error: 'Unauthorized' },
      { status: 401 }
    );
  }
  
    // Get request body
    const data = await request.json();

    
    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const limit = searchParams.get('limit') || '20';
    const offset = searchParams.get('offset') || '0';
    const unreadOnly = searchParams.get('unread') === 'true';
    
    // Construct URL to backend API
    let url = `${API_URL}/user/notifications?limit=${limit}&offset=${offset}`;
    if (unreadOnly) {
      url += '&unread=true';
    }
    
    // Fetch data from backend
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      next: { revalidate: 10 }, // Cache for 10 seconds
    });
    
    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status} ${response.statusText}`);
    }
    
    // Parse the data
    const data = await response.json();
    
    // Ensure the data is an array of notifications
    const notifications: Notification[] = Array.isArray(data) 
      ? data 
      : data.notifications || [];
    
    // Add the fallback flag to indicate this is from REST API not WebSocket
    const result = {
      notifications,
      fallback: true,
      timestamp: new Date().toISOString()
    };
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    
    // Return a graceful error response
    return NextResponse.json(
      { 
        error: 'Failed to fetch notifications',
        message: error instanceof Error ? error.message : 'Unknown error',
        fallback: true,
        notifications: [] 
      },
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

/**
 * PATCH handler to mark notifications as read
 */
export async function PATCH(request: NextRequest) {
  try {
    // Get auth token from cookie
    const cookieStore = cookies();
    const token = cookieStore.get('auth-token')?.value;
    
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Get request body
    const data = await request.json();
    
    if (!data.notificationId && !data.markAll) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }
    
    // Construct URL to backend API
    const url = data.markAll
      ? `${API_URL}/user/notifications/mark-all-read`
      : `${API_URL}/user/notifications/${data.notificationId}/read`;
    
    // Send request to backend
    const response = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status} ${response.statusText}`);
    }
    
    // Return success response
    return NextResponse.json({ 
      success: true, 
      message: data.markAll ? 'All notifications marked as read' : 'Notification marked as read'
    });
  } catch (error) {
    console.error('Error updating notifications:', error);
    
    // Return a graceful error response
    return NextResponse.json(
      { 
        error: 'Failed to update notifications',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
} 