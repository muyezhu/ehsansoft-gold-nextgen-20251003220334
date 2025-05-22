import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const data = await request.json();
    
    // Validate required fields
    if (!data.amount || data.amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid withdrawal amount' },
        { status: 400 }
      );
    }
    
    if (!data.bankAccount) {
      return NextResponse.json(
        { success: false, error: 'Bank account information is required' },
        { status: 400 }
      );
    }
    
    // In a real app, check user balance here
    // For demo, we'll simulate an insufficient funds error for large amounts
    const userBalance = 50000000; // Mock balance in IRR
    
    if (data.amount > userBalance) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Insufficient funds',
          balance: userBalance,
          requested: data.amount
        },
        { status: 400 }
      );
    }
    
    // Calculate withdrawal fee (0.5% for this example)
    const feeRate = 0.005;
    const fee = Math.round(data.amount * feeRate);
    const netAmount = data.amount - fee;
    
    // Create a withdrawal request
    const withdrawal = {
      id: `WTD-${Date.now()}`,
      amount: data.amount, // Gross amount in IRR
      netAmount, // After fee deduction
      fee,
      bankAccount: {
        number: maskBankAccountNumber(data.bankAccount.number),
        bank: data.bankAccount.bank,
        ownerName: data.bankAccount.ownerName
      },
      status: 'pending',
      eta: '24 hours', // Estimated time for processing
      reference: `REF-${Math.floor(Math.random() * 10000000)}`,
      createdAt: new Date().toISOString()
    };
    
    return NextResponse.json({
      success: true,
      data: withdrawal,
      message: 'Withdrawal request created successfully'
    });
  } catch (error) {
    console.error('Error creating withdrawal request:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create withdrawal request' },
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
    
    // Generate mock withdrawal history
    const withdrawals = generateMockWithdrawals(20);
    
    // Filter by status if needed
    let filteredWithdrawals = withdrawals;
    if (status !== 'all') {
      filteredWithdrawals = withdrawals.filter(withdrawal => withdrawal.status === status);
    }
    
    // Apply pagination
    const offset = (page - 1) * limit;
    const paginatedWithdrawals = filteredWithdrawals.slice(offset, offset + limit);
    
    return NextResponse.json({
      success: true,
      data: paginatedWithdrawals,
      pagination: {
        total: filteredWithdrawals.length,
        page,
        limit,
        totalPages: Math.ceil(filteredWithdrawals.length / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching withdrawal history:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch withdrawal history' },
      { status: 500 }
    );
  }
}

// Helper function to mask bank account number
function maskBankAccountNumber(accountNumber: string): string {
  if (!accountNumber || accountNumber.length < 8) {
    return accountNumber;
  }
  
  const visibleDigits = 4;
  const maskedPart = accountNumber.slice(0, -visibleDigits).replace(/./g, '*');
  const visiblePart = accountNumber.slice(-visibleDigits);
  
  return maskedPart + visiblePart;
}

function generateMockWithdrawals(count: number) {
  const withdrawals = [];
  const statuses = ['pending', 'processing', 'completed', 'failed', 'cancelled'];
  const banks = ['Mellat', 'Melli', 'Saderat', 'Pasargad', 'Saman'];
  
  for (let i = 0; i < count; i++) {
    // Random creation date within the last 30 days
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - Math.floor(Math.random() * 30));
    
    // Status is more likely to be completed for older withdrawals
    const daysAgo = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
    const status = daysAgo > 3 ? 
      (Math.random() > 0.1 ? 'completed' : statuses[Math.floor(Math.random() * statuses.length)]) : 
      statuses[Math.floor(Math.random() * statuses.length)];
    
    // Random amount between 1M and 50M IRR
    const amount = Math.floor(Math.random() * 49000000) + 1000000;
    
    // Calculate fee (0.5%)
    const fee = Math.round(amount * 0.005);
    const netAmount = amount - fee;
    
    // If completed or failed, add completion date
    let completedAt = null;
    if (status === 'completed' || status === 'failed' || status === 'cancelled') {
      completedAt = new Date(createdAt);
      completedAt.setHours(completedAt.getHours() + Math.floor(Math.random() * 72)); // Within 3 days
    }
    
    withdrawals.push({
      id: `WTD-${10000 + i}`,
      amount,
      netAmount,
      fee,
      bankAccount: {
        number: maskBankAccountNumber(`6037997${Math.floor(Math.random() * 10000000000)}`),
        bank: banks[Math.floor(Math.random() * banks.length)],
        ownerName: `Test User ${i + 1}`
      },
      status,
      reference: `REF-${Math.floor(Math.random() * 10000000)}`,
      createdAt: createdAt.toISOString(),
      completedAt: completedAt ? completedAt.toISOString() : null
    });
  }
  
  // Sort by creation date, most recent first
  return withdrawals.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
} 