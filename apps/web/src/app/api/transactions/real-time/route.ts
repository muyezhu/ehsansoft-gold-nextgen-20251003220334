import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/prisma";
import { Redis } from "ioredis";

// Create Redis client
const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379");

// Constants for SSE
const TRANSACTION_CHANNEL = "user-transactions";
const KEEPALIVE_INTERVAL = 30000; // 30 seconds

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  // Check authentication
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const headers = new Headers({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  });

  const stream = new TransformStream();
  const writer = stream.writable.getWriter();
  
  // Helper function to send SSE messages
  async function writeSSE(event: string, data: any) {
    await writer.write(new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
  }

  // Send initial data
  try {
    // Retrieve last 10 transactions for initial state
    const recentTransactions = await prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    await writeSSE('init', { transactions: recentTransactions });
  } catch (error) {
    console.error('Error fetching initial transactions:', error);
    await writeSSE('error', { message: 'Failed to fetch initial transactions' });
  }

  // Set up Redis subscription for real-time updates
  const subscriber = new Redis(process.env.REDIS_URL || "redis://localhost:6379");
  const userChannel = `${TRANSACTION_CHANNEL}:${userId}`;
  
  await subscriber.subscribe(userChannel);
  
  // Handle incoming messages
  subscriber.on('message', async (channel, message) => {
    if (channel === userChannel) {
      try {
        const data = JSON.parse(message);
        await writeSSE('transaction', data);
      } catch (error) {
        console.error('Error processing transaction message:', error);
      }
    }
  });

  // Send keepalive messages to prevent connection timeouts
  const keepaliveInterval = setInterval(async () => {
    try {
      await writeSSE('keepalive', { timestamp: Date.now() });
    } catch (error) {
      // Connection might be closed
      clearInterval(keepaliveInterval);
    }
  }, KEEPALIVE_INTERVAL);

  // Handle client disconnect
  req.signal.addEventListener('abort', () => {
    subscriber.unsubscribe(userChannel);
    subscriber.quit();
    clearInterval(keepaliveInterval);
    writer.close();
  });

  return new Response(stream.readable, { headers });
} 