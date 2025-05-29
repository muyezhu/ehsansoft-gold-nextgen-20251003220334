import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/authUtils';
import { Database } from '@/lib/supabase/database.types';

export async function GET(request: Request) {
  try {
    // Check if user is authenticated
    const session = await getSession();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const userId = session.user.id;
    
    // Create Supabase client
    const supabase = createRouteHandlerClient<Database>({ cookies });
    
    // Get user's wallet
    const { data: wallet, error: walletError } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    if (walletError) {
      console.error('Error fetching wallet:', walletError);
      return NextResponse.json({ error: 'Failed to fetch wallet' }, { status: 500 });
    }
    
    if (!wallet) {
      console.error('Wallet not found for user:', userId);
      return NextResponse.json({ error: 'Wallet not found' }, { status: 404 });
    }
    
    // Get current gold price from real-time data
    const { data: goldPriceData, error: goldPriceError } = await supabase
      .from('gold_prices')
      .select('price, created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
      
    if (goldPriceError) {
      console.error('Error fetching gold price:', goldPriceError);
      return NextResponse.json({ error: 'Failed to fetch gold price' }, { status: 500 });
    }
    
    if (!goldPriceData) {
      console.error('No gold price data found');
      return NextResponse.json({ error: 'Gold price data not available' }, { status: 500 });
    }
    
    // Format the response to match the expected schema
    return NextResponse.json({
      id: wallet.id,
      userId: wallet.user_id,
      goldBalance: wallet.gold_balance,
      fiatBalance: wallet.cash_balance, // Using cash_balance as defined in the database schema
      updatedAt: wallet.updated_at,
      createdAt: wallet.created_at,
      currentGoldPrice: goldPriceData.price
    });
  } catch (err) {
    console.error('Unexpected error in wallet API:', err);
    return NextResponse.json({ error: 'An unexpected error occurred' }, { status: 500 });
  }
} 