import { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { createSubscriber } from '@/lib/redis';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Initialize rate limiter for SSE connections
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || '',
});

const sseLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, '1 m'),
  analytics: true,
  prefix: 'ratelimit:sse:orders',
});

// This is a server-sent events (SSE) endpoint for real-time order updates
export async function GET(req: NextRequest) {
  // Verify that the user is authenticated and is an admin
  const session = await getSession();

  if (!session || !session.user || session.user.role !== 'ADMIN') {
    return new Response('Unauthorized', { status: 401 });
  }

  // Rate limit connections based on IP and user
  const ip = req.ip || req.headers.get('x-forwarded-for') || 'unknown';
  const identifier = `${session.user.id}:${ip}`;
  const limitCheck = await sseLimiter.limit(identifier);
  if (!limitCheck.success) {
    return new Response('Too Many Requests', { status: 429 });
  }
  
  // Set up headers for SSE
  const headers = new Headers({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  });
  
  // Create a new response with the proper headers
  const responseStream = new TransformStream();
  const writer = responseStream.writable.getWriter();
  

  // Helper to subscribe to order events from Redis
  const subscriber = createSubscriber();
  await subscriber.subscribe('order_events');
  
  // Helper function to send events
  const sendEvent = async (data: any, eventName = 'message') => {
    await writer.write(
      new TextEncoder().encode(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`)
    );
  };

  // Send initial connection event
  await sendEvent({ connected: true }, 'connection');

  // Send latest orders on initial connection
  const recentOrders = await prisma.order.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10,
  });
  for (const order of recentOrders) {
    await sendEvent(order, 'order');
  }

  // Forward order events from Redis
  subscriber.on('message', async (channel, message) => {
    if (channel !== 'order_events') return;
    try {
      const data = JSON.parse(message);
      await sendEvent(data, 'order');
    } catch (err) {
      console.error('Error parsing order event:', err);
    }
  });
  
  // Handle connection closing
  req.signal.addEventListener('abort', () => {
    subscriber.unsubscribe();
    subscriber.quit();
    writer.close();
  });
  
  return new Response(responseStream.readable, { headers });
} 