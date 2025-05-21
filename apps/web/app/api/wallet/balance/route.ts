import { NextResponse } from 'next/server';

// GET /api/wallet/balance - Retrieve user wallet balances
export async function GET(request: Request) {
  try {
    // In a real application, this would fetch from a database
    // For demo purposes, we'll use mock data
    
    const mockWalletData = {
      irt: {
        balance: 15750000, // balance in Rials
        pendingDeposits: 5000000,
        pendingWithdrawals: 0,
        lastUpdated: new Date().toISOString()
      },
      gold: {
        balance: 0.238, // balance in grams
        valueInIrt: 30820000, // current value in Rials
        pendingTransactions: 0.05,
        lastUpdated: new Date().toISOString()
      }
    };
    
    return NextResponse.json({
      success: true,
      data: mockWalletData
    });
    
  } catch (error) {
    console.error('Error fetching wallet balance:', error);
    return NextResponse.json({ error: 'Failed to fetch wallet balance' }, { status: 500 });
  }
} 