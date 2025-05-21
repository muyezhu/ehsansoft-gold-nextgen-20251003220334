import { NextResponse } from 'next/server';

// GET /api/transactions - Fetch user's transaction history
export async function GET(request: Request) {
  try {
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    const type = searchParams.get('type'); // 'buy', 'sell', 'deposit', 'withdraw'
    
    // Generate mock transactions
    let transactions = generateMockTransactions(50);
    
    // Apply type filter if provided
    if (type) {
      transactions = transactions.filter(t => t.type === type);
    }
    
    // Apply pagination
    const paginatedTransactions = transactions.slice(offset, offset + limit);
    
    return NextResponse.json({
      success: true,
      data: paginatedTransactions,
      total: transactions.length,
      limit,
      offset
    });
    
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
  }
}

// Helper function to generate random mock transaction data
function generateMockTransactions(count: number) {
  const transactions = [];
  const types = ['buy', 'sell', 'deposit', 'withdraw'];
  const statuses = ['completed', 'pending', 'failed'];
  
  for (let i = 0; i < count; i++) {
    const now = new Date();
    const randomDaysAgo = Math.floor(Math.random() * 30);
    const randomHoursAgo = Math.floor(Math.random() * 24);
    const date = new Date(now.getTime() - (randomDaysAgo * 24 * 60 * 60 * 1000) - (randomHoursAgo * 60 * 60 * 1000));
    
    const type = types[Math.floor(Math.random() * types.length)];
    const amount = Math.floor(Math.random() * 10000000) + 500000; // Random amount between 500,000 and 10,500,000 Rials
    const goldAmount = type === 'buy' || type === 'sell' ? parseFloat((Math.random() * 0.5).toFixed(4)) : null;
    
    transactions.push({
      id: `TRX-${Math.floor(Math.random() * 100000)}`,
      type,
      amount,
      goldAmount,
      status: statuses[Math.floor(Math.random() * statuses.length)],
      timestamp: date.toISOString(),
      description: getTransactionDescription(type, amount, goldAmount),
      fee: Math.floor(amount * 0.01) // 1% fee
    });
  }
  
  // Sort by date, most recent first
  return transactions.sort((a, b) => 
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

// Helper function to generate transaction descriptions
function getTransactionDescription(type: string, amount: number, goldAmount: number | null) {
  switch (type) {
    case 'buy':
      return `خرید ${goldAmount} گرم طلا`;
    case 'sell':
      return `فروش ${goldAmount} گرم طلا`;
    case 'deposit':
      return `واریز به کیف پول`;
    case 'withdraw':
      return `برداشت از کیف پول`;
    default:
      return `تراکنش`;
  }
} 