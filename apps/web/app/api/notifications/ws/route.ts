import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

/**
 * WebSocket handler for real-time notifications
 * 
 * Uses the WebSocket API to push notifications to clients
 * and falls back to polling API for browsers without WebSocket support
 */
export async function GET(req: NextRequest) {
  // Make sure we're dealing with a WebSocket request
  if (!req.headers.get('upgrade')?.includes('websocket')) {
    return new Response('Expected Upgrade: websocket', { status: 426 });
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response('Unauthorized', { status: 401 });
  }

  const userId = session.user.id;

  try {
    // Use the WebSocketPair API to create a new WebSocket connection
    const { 0: client, 1: server } = new WebSocketPair();

    // Accept the incoming connection
    server.accept();

    // Send initial notifications
    const initialNotifications = await getRecentNotifications(userId);
    server.send(JSON.stringify({
      type: 'notifications',
      notifications: initialNotifications
    }));

    // Handle WebSocket events
    server.addEventListener('message', async (event) => {
      try {
        const data = JSON.parse(event.data as string);

        // Handle client requests
        if (data.type === 'markAsRead') {
          await markNotificationAsRead(data.notificationId, userId);
          server.send(JSON.stringify({ 
            type: 'success', 
            action: 'markAsRead',
            notificationId: data.notificationId 
          }));
        } else if (data.type === 'markAllAsRead') {
          await markAllNotificationsAsRead(userId);
          server.send(JSON.stringify({ 
            type: 'success', 
            action: 'markAllAsRead' 
          }));
        } else if (data.type === 'getNotifications') {
          const notifications = await getRecentNotifications(userId);
          server.send(JSON.stringify({
            type: 'notifications',
            notifications
          }));
        }
      } catch (error) {
        console.error('Error handling WebSocket message:', error);
        server.send(JSON.stringify({ 
          type: 'error', 
          message: 'Failed to process your request' 
        }));
      }
    });

    // Handle disconnection
    server.addEventListener('close', () => {
      console.log(`WebSocket connection closed for user ${userId}`);
    });

    // Return the client socket as the response
    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  } catch (error) {
    console.error('Error setting up WebSocket:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}

/**
 * Get recent notifications for a user
 */
async function getRecentNotifications(userId: string) {
  try {
    const notifications = await prisma.notification.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 50,
    });

    return notifications.map(notification => ({
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      timestamp: notification.createdAt.toISOString(),
      read: notification.read,
      link: notification.link || undefined,
      data: notification.data ? JSON.parse(notification.data) : undefined,
    }));
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return [];
  }
}

/**
 * Mark a notification as read
 */
async function markNotificationAsRead(notificationId: string, userId: string) {
  try {
    await prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId,
      },
      data: {
        read: true,
      },
    });
    return true;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return false;
  }
}

/**
 * Mark all notifications as read for a user
 */
async function markAllNotificationsAsRead(userId: string) {
  try {
    await prisma.notification.updateMany({
      where: {
        userId,
        read: false,
      },
      data: {
        read: true,
      },
    });
    return true;
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    return false;
  }
} 