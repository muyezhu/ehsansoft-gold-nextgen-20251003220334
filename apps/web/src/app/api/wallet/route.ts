import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { Database } from '../../../lib/supabase/database.types';

export async function GET(request: Request) {
  const supabase = createRouteHandlerClient<Database>({ cookies });
  
  // Check if user is authenticated
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  const userId = session.user.id;
  
  // Get user's wallet
  const { data: wallet, error } = await supabase
    .from('wallets')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  if (error) {
    console.error('Error fetching wallet:', error);
    return NextResponse.json({ error: 'Failed to fetch wallet' }, { status: 500 });
  }
  
  // Get current gold price
  const { data: goldPriceData, error: goldPriceError } = await supabase
    .from('gold_prices')
    .select('price')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();
    
  if (goldPriceError) {
    console.error('Error fetching gold price:', goldPriceError);
    return NextResponse.json({ error: 'Failed to fetch gold price' }, { status: 500 });
  }
  
  return NextResponse.json({
    wallet,
    currentGoldPrice: goldPriceData.price
  });
} 