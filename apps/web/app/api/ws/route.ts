import { NextRequest } from 'next/server';
import { createSubscriber } from '@/lib/redis';
import { getSession } from '@/lib/auth/session';

// Set of active WebSocket connections
const connections = new Map<string, ReadableStreamDefaultController>();

export async function GET(req: NextRequest) {
  const session = await getSession();
  
  if (!session?.user?.id) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  const userId = session.user.id;
  
  // Create a WebSocket connection
  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  
  // Store the controller for this connection
  const encoder = new TextEncoder();
  let controller: ReadableStreamDefaultController;
  
  readable.pipeTo(
    new WritableStream({
      start(c) {
        controller = c;
        connections.set(userId, controller);
        
        // Send initial connection message
        const event = {
          event: 'connected',
          data: { userId, timestamp: new Date().toISOString() }
        };
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      },
      cancel() {
        connections.delete(userId);
      }
    })
  );
  
  // Subscribe to Redis notifications channel
  const subscriber = createSubscriber();
  await subscriber.subscribe('notifications');
  
  subscriber.on('message', (channel, message) => {
    if (channel !== 'notifications') return;
    
    try {
      const notification = JSON.parse(message);
      
      // Only forward notifications for this user
      if (notification.userId === userId) {
        const event = {
          event: 'notification',
          data: notification
        };
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      }
    } catch (error) {
      console.error('Error processing notification:', error);
    }
  });
  
  // Handle client disconnect
  req.signal.addEventListener('abort', () => {
    connections.delete(userId);
    subscriber.unsubscribe();
    subscriber.quit();
  });
  
  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive'
    }
  });
} 