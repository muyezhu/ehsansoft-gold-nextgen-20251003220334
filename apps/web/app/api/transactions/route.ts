import { NextResponse } from 'next/server';

// GET /api/transactions - Fetch user's transaction history
export async function GET(request: Request) {
  try {
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '5', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    const type = searchParams.get('type') || 'all';
    
    // Generate mock transactions
    const transactions = generateMockTransactions();
    
    // Filter by type if specified
    const filteredTransactions = type !== 'all' 
      ? transactions.filter(tx => tx.type === type) 
      : transactions;
    
    // Apply pagination
    const paginatedTransactions = filteredTransactions.slice(offset, offset + limit);
    
    return NextResponse.json({
      success: true,
      data: paginatedTransactions,
      pagination: {
        total: filteredTransactions.length,
        limit,
        offset
      }
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch transactions' },
      { status: 500 }
    );
  }
}

function generateMockTransactions() {
  const now = new Date();
  const transactionTypes = ['deposit', 'withdraw', 'buy', 'sell'];
  const statuses = ['completed', 'pending', 'failed'];
  const transactions = [];
  
  // Generate 20 random transactions
  for (let i = 0; i < 20; i++) {
    const type = transactionTypes[Math.floor(Math.random() * transactionTypes.length)];
    const status = Math.random() > 0.8 ? 
                  (Math.random() > 0.5 ? 'pending' : 'failed') : 
                  'completed';
    
    const randomDays = Math.floor(Math.random() * 14); // Up to 2 weeks ago
    const randomHours = Math.floor(Math.random() * 24);
    const randomMinutes = Math.floor(Math.random() * 60);
    
    const timestamp = new Date(now);
    timestamp.setDate(timestamp.getDate() - randomDays);
    timestamp.setHours(timestamp.getHours() - randomHours);
    timestamp.setMinutes(timestamp.getMinutes() - randomMinutes);
    
    // Generate different amounts based on transaction type
    let amount, description;
    if (type === 'buy' || type === 'sell') {
      amount = Math.floor(Math.random() * 50000000) + 10000000; // 1M to 51M tomans (in rials)
      const goldAmount = (amount / 26500000).toFixed(4);
      description = type === 'buy' ? `خرید ${goldAmount} گرم طلا` : `فروش ${goldAmount} گرم طلا`;
    } else {
      amount = Math.floor(Math.random() * 20000000) + 5000000; // 500K to 2.5M tomans (in rials)
      description = type === 'deposit' ? 'افزایش موجودی' : 'برداشت وجه';
    }
    
    transactions.push({
      id: `TX${(1000 + i).toString()}`,
      type,
      status,
      amount,
      description,
      timestamp: timestamp.toISOString()
    });
  }
  
  // Sort by timestamp, most recent first
  return transactions.sort((a, b) => 
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
} 