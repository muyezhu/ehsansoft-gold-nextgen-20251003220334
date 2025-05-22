import { NextResponse } from 'next/server';

// GET /api/wallet/balance - Retrieve user wallet balances
export async function GET() {
  try {
    // In a real application, this would fetch from the database
    // and would be specific to the authenticated user
    const walletData = {
      gold: {
        balance: 4.8729, // grams
        valueInIrt: 132741500, // value in IRR
        pendingTransactions: 0.1243 // pending transactions in grams
      },
      irt: {
        balance: 54350000, // IRR (Rials)
        pendingDeposits: 12000000 // pending deposits in IRR
      }
    };

    return NextResponse.json({
      success: true,
      data: walletData
    });
  } catch (error) {
    console.error('Error fetching wallet balance:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch wallet balance' },
      { status: 500 }
    );
  }
} 