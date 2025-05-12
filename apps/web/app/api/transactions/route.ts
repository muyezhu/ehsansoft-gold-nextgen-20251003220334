import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { Database } from '../../../lib/supabase/database.types';
import { TransactionPubSub } from '@/lib/services/transaction-pubsub';

// GET transaction history
export async function GET(request: Request) {
  const supabase = createRouteHandlerClient<Database>({ cookies });
  
  // Check if user is authenticated
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  const userId = session.user.id;
  const { searchParams } = new URL(request.url);
  
  // Optional filters
  const type = searchParams.get('type');
  const fromDate = searchParams.get('from_date');
  const toDate = searchParams.get('to_date');
  const limit = parseInt(searchParams.get('limit') || '50');
  const offset = parseInt(searchParams.get('offset') || '0');
  
  // Start building the query
  let query = supabase
    .from('transactions')
    .select(`
      *,
      deposits(*),
      withdrawals(*, bank_accounts(*)),
      gold_deliveries(*)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)
    .range(offset, offset + limit - 1);
  
  // Apply filters if provided
  if (type) {
    query = query.eq('type', type);
  }
  
  if (fromDate) {
    query = query.gte('created_at', fromDate);
  }
  
  if (toDate) {
    query = query.lte('created_at', toDate);
  }
  
  const { data, error, count } = await query;
  
  if (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
  }
  
  return NextResponse.json({
    transactions: data,
    total: count || 0
  });
}

// POST create new transaction
export async function POST(request: Request) {
  const supabase = createRouteHandlerClient<Database>({ cookies });
  
  // Check if user is authenticated
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  const userId = session.user.id;
  const body = await request.json();
  
  // Destructure and validate request body
  const { 
    type, 
    amount, 
    gold_price = 0, 
    fee = 0, 
    description = '',
    status = 'pending',
    payment_method = null,
    receipt_url = null,
    bank_account_id = null,
    delivery_details = null
  } = body;
  
  // Validate required fields
  if (!type || amount === undefined) {
    return NextResponse.json({ error: 'Missing required fields: type and amount' }, { status: 400 });
  }
  
  // Begin the supabase transaction
  const timestamp = new Date().toISOString();
  
  // First, insert the transaction
  const { data: transaction, error: transactionError } = await supabase
    .from('transactions')
    .insert({
      user_id: userId,
      type,
      amount,
      gold_price,
      fee,
      description,
      status,
      created_at: timestamp,
      updated_at: timestamp
    })
    .select()
    .single();
  
  if (transactionError) {
    console.error('Error creating transaction:', transactionError);
    return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 });
  }
  
  // Now handle specific transaction types
  try {
    if (type === 'deposit' && payment_method) {
      // Insert deposit details
      const { error: depositError } = await supabase
        .from('deposits')
        .insert({
          transaction_id: transaction.id,
          payment_method,
          receipt_url,
          created_at: timestamp,
          updated_at: timestamp
        });
      
      if (depositError) throw depositError;
    }
    else if (type === 'withdraw' && bank_account_id) {
      // Insert withdrawal details
      const { error: withdrawalError } = await supabase
        .from('withdrawals')
        .insert({
          transaction_id: transaction.id,
          bank_account_id,
          created_at: timestamp,
          updated_at: timestamp
        });
      
      if (withdrawalError) throw withdrawalError;
    }
    else if (type === 'delivery' && delivery_details) {
      // Insert gold delivery details
      const { error: deliveryError } = await supabase
        .from('gold_deliveries')
        .insert({
          transaction_id: transaction.id,
          ...delivery_details,
          created_at: timestamp,
          updated_at: timestamp
        });
      
      if (deliveryError) throw deliveryError;
    }
    
    // Get current wallet balances
    const { data: wallet, error: walletFetchError } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    if (walletFetchError) throw walletFetchError;
    
    let newCashBalance = wallet.cash_balance;
    let newGoldBalance = wallet.gold_balance;
    
    // Update wallet balances based on transaction type
    if (['deposit', 'sell'].includes(type)) {
      // Add to cash balance
      newCashBalance += Number(amount);
    } 
    else if (['withdraw', 'buy'].includes(type)) {
      // Subtract from cash balance
      newCashBalance -= Number(amount);
    }
    
    if (type === 'buy') {
      // Calculate gold amount based on price
      const goldAmount = amount / gold_price;
      newGoldBalance += goldAmount;
    }
    else if (type === 'sell') {
      // Gold amount is directly specified in the transaction
      newGoldBalance -= amount;
    }
    
    // Update wallet balances
    const { error: walletUpdateError } = await supabase
      .from('wallets')
      .update({
        cash_balance: newCashBalance,
        gold_balance: newGoldBalance,
        updated_at: timestamp
      })
      .eq('user_id', userId);
    
    if (walletUpdateError) throw walletUpdateError;

    // Publish real-time transaction update
    await TransactionPubSub.publishTransaction(userId, {
      id: transaction.id,
      userId: transaction.user_id,
      type: transaction.type,
      amount: transaction.amount,
      currency: transaction.type === 'buy' || transaction.type === 'sell' ? 'GOLD' : 'FIAT',
      status: transaction.status,
      reference: transaction.description,
      createdAt: transaction.created_at,
      updatedAt: transaction.updated_at,
      metadata: {
        goldPrice: transaction.gold_price,
        fee: transaction.fee
      }
    }, 'create');
    
    // Return the created transaction
    return NextResponse.json({
      transaction,
      wallet: {
        cash_balance: newCashBalance,
        gold_balance: newGoldBalance
      }
    });
  } catch (error) {
    console.error('Error in transaction processing:', error);
    return NextResponse.json({ error: 'Transaction creation failed' }, { status: 500 });
  }
} 