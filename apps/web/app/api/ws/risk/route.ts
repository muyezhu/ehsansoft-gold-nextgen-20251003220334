import { NextRequest } from 'next/server';
import { createSubscriber } from '@/lib/redis';
import { getSession } from '@/lib/auth';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// Store active connections
const activeConnections = new Set<string>();

// Rate limiter for risk WebSocket connections
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || '',
});

const wsLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, '1 m'),
  analytics: true,
  prefix: 'ratelimit:ws:risk',
});


export async function GET(req: NextRequest) {
  const session = await getSession();
  
  // Only allow admin users to connect
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return new Response('Unauthorized', { status: 401 });
  }
  
  const adminId = session.user.id.toString();

  // Rate limit connections by user and IP
  const ip = req.ip || req.headers.get('x-forwarded-for') || 'unknown';
  const identifier = `${adminId}:${ip}`;
  const limitCheck = await wsLimiter.limit(identifier);
  if (!limitCheck.success) {
    return new Response('Too Many Requests', { status: 429 });
  }

  // Add active connection
  activeConnections.add(adminId);

  const subscriber = createSubscriber();
  await subscriber.subscribe('risk_alerts');

  // Create stream
  const stream = new ReadableStream({
    start(controller) {
      const sendMessage = (data: any) => {
        controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      sendMessage({
        event: 'connected',
        data: { adminId, timestamp: new Date().toISOString() }
      });

      subscriber.on('message', (channel, message) => {
        if (channel !== 'risk_alerts') return;
        try {
          const alert = JSON.parse(message);
          sendMessage({ event: 'risk_alert', data: alert });
        } catch (err) {
          console.error('Error parsing risk alert:', err);
        }
      });

      req.signal.addEventListener('abort', () => {
        subscriber.unsubscribe();
        subscriber.quit();
        activeConnections.delete(adminId);
        controller.close();
      });
    }
  });
  
  // Return SSE response
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive'
    }
  });
} 