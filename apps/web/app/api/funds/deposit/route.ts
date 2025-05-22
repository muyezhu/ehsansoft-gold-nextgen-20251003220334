import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const data = await request.json();
    
    // Validate required fields
    if (!data.amount || data.amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid deposit amount' },
        { status: 400 }
      );
    }
    
    if (!data.paymentMethod) {
      return NextResponse.json(
        { success: false, error: 'Payment method is required' },
        { status: 400 }
      );
    }
    
    // Create a deposit request
    // In a real app, this would interact with a payment gateway
    const deposit = {
      id: `DEP-${Date.now()}`,
      amount: data.amount, // in IRR
      paymentMethod: data.paymentMethod, // e.g., 'bank_transfer', 'card'
      status: 'pending',
      gatewayUrl: `https://payment-gateway.example.com/pay/${Date.now()}`, // Mock gateway URL
      gatewayReference: `REF-${Math.floor(Math.random() * 10000000)}`,
      createdAt: new Date().toISOString()
    };
    
    return NextResponse.json({
      success: true,
      data: deposit,
      message: 'Deposit request created successfully'
    });
  } catch (error) {
    console.error('Error creating deposit request:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create deposit request' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const status = searchParams.get('status') || 'all';
    
    // Generate mock deposit history
    const deposits = generateMockDeposits(20);
    
    // Filter by status if needed
    let filteredDeposits = deposits;
    if (status !== 'all') {
      filteredDeposits = deposits.filter(deposit => deposit.status === status);
    }
    
    // Apply pagination
    const offset = (page - 1) * limit;
    const paginatedDeposits = filteredDeposits.slice(offset, offset + limit);
    
    return NextResponse.json({
      success: true,
      data: paginatedDeposits,
      pagination: {
        total: filteredDeposits.length,
        page,
        limit,
        totalPages: Math.ceil(filteredDeposits.length / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching deposit history:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch deposit history' },
      { status: 500 }
    );
  }
}

function generateMockDeposits(count: number) {
  const deposits = [];
  const statuses = ['pending', 'completed', 'failed'];
  const paymentMethods = ['bank_transfer', 'card', 'shetab'];
  
  for (let i = 0; i < count; i++) {
    // More likely to be completed than other statuses
    const status = Math.random() > 0.3 ? 
      'completed' : 
      statuses[Math.floor(Math.random() * statuses.length)];
    
    // Random amount between 1M and 100M IRR
    const amount = Math.floor(Math.random() * 99000000) + 1000000;
    
    // Random creation date within the last 30 days
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - Math.floor(Math.random() * 30));
    
    // If completed or failed, add completion date
    let completedAt = null;
    if (status !== 'pending') {
      completedAt = new Date(createdAt);
      completedAt.setMinutes(completedAt.getMinutes() + Math.floor(Math.random() * 60 * 24)); // Within 24 hours
    }
    
    deposits.push({
      id: `DEP-${10000 + i}`,
      amount,
      paymentMethod: paymentMethods[Math.floor(Math.random() * paymentMethods.length)],
      status,
      gatewayReference: `REF-${Math.floor(Math.random() * 10000000)}`,
      createdAt: createdAt.toISOString(),
      completedAt: completedAt ? completedAt.toISOString() : null
    });
  }
  
  // Sort by creation date, most recent first
  return deposits.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
} 