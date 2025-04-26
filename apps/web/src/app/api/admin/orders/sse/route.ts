import { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// This is a server-sent events (SSE) endpoint for real-time order updates
export async function GET(req: NextRequest) {
  // Verify that the user is authenticated and is an admin
  const session = await getSession();
  
  if (!session || !session.user || session.user.role !== 'ADMIN') {
    return new Response('Unauthorized', { status: 401 });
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
  
  // Sample data for demonstration - In a real app, this would come from a database or message queue
  const sampleOrders = [
    { id: '1', customer: 'John Doe', amount: 150.75, status: 'pending', createdAt: new Date().toISOString() },
    { id: '2', customer: 'Jane Smith', amount: 249.99, status: 'processing', createdAt: new Date().toISOString() },
    { id: '3', customer: 'Bob Johnson', amount: 599.50, status: 'completed', createdAt: new Date().toISOString() },
  ];
  
  // Helper function to send events
  const sendEvent = async (data: any, eventName = 'message') => {
    await writer.write(
      new TextEncoder().encode(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`)
    );
  };
  
  // Send initial connection event
  await sendEvent({ connected: true }, 'connection');
  
  // In a real application, you would set up listeners to your message queue or database
  // For this example, we'll simulate order events with timeouts
  
  // Send initial orders
  setTimeout(async () => {
    for (const order of sampleOrders) {
      await sendEvent(order, 'order');
      // Wait a moment between orders to simulate real-time updates
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }, 1000);
  
  // Simulate new order every 10 seconds
  const interval = setInterval(async () => {
    const newOrder = {
      id: Math.floor(Math.random() * 10000).toString(),
      customer: `Customer ${Math.floor(Math.random() * 100)}`,
      amount: parseFloat((Math.random() * 1000).toFixed(2)),
      status: ['pending', 'processing', 'completed'][Math.floor(Math.random() * 3)],
      createdAt: new Date().toISOString(),
    };
    
    await sendEvent(newOrder, 'order');
  }, 10000);
  
  // Simulate order status updates every 15 seconds
  const updateInterval = setInterval(async () => {
    const statuses = ['pending', 'processing', 'completed'];
    const orderToUpdate = sampleOrders[Math.floor(Math.random() * sampleOrders.length)];
    
    const orderUpdate = {
      id: orderToUpdate.id,
      status: statuses[Math.floor(Math.random() * statuses.length)],
      updatedAt: new Date().toISOString(),
    };
    
    await sendEvent(orderUpdate, 'update');
  }, 15000);
  
  // Handle connection closing
  req.signal.addEventListener('abort', () => {
    clearInterval(interval);
    clearInterval(updateInterval);
    writer.close();
  });
  
  return new Response(responseStream.readable, { headers });
} 