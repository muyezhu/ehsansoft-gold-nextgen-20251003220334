import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { Database } from '../../../lib/supabase/database.types';
import { TransactionPubSub } from '@/lib/services/transaction-pubsub';

// Transaction types and statuses for our mock data
type TransactionType = 'BUY' | 'SELL' | 'DEPOSIT' | 'WITHDRAW' | 'FEE' | 'CREDIT' | 'DEBIT' | 'REFUND';
type TransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

// Transaction data structure
interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  status: TransactionStatus;
  amount: number;
  currency: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

// Generate mock transaction data
function generateMockTransactions(count: number = 100): Transaction[] {
  const types: TransactionType[] = ['BUY', 'SELL', 'DEPOSIT', 'WITHDRAW', 'FEE', 'CREDIT', 'DEBIT', 'REFUND'];
  const statuses: TransactionStatus[] = ['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'];
  const currencies = ['XAU', 'IRT', 'IRR', 'USDT'];
  
  // Generate transactions with randomized but realistic data
  return Array.from({ length: count }).map((_, index) => {
    const type = types[Math.floor(Math.random() * types.length)];
    const isGoldTransaction = type === 'BUY' || type === 'SELL';
    const isPending = Math.random() < 0.1; // 10% chance of pending
    const isFailed = !isPending && Math.random() < 0.05; // 5% chance of failed if not pending
    const isCancelled = !isPending && !isFailed && Math.random() < 0.03; // 3% chance of cancelled if not pending or failed
    
    let status: TransactionStatus = 'COMPLETED';
    if (isPending) status = 'PENDING';
    else if (isFailed) status = 'FAILED';
    else if (isCancelled) status = 'CANCELLED';
    
    // Generate appropriate currency based on transaction type
    let currency = currencies[Math.floor(Math.random() * currencies.length)];
    if (isGoldTransaction) currency = 'XAU';
    
    // Generate realistic amounts based on transaction type
    let amount: number;
    if (currency === 'XAU') {
      // Gold transactions have smaller amounts (in grams)
      amount = Math.random() * 5 + 0.1; // Between 0.1g and 5.1g
      amount = parseFloat(amount.toFixed(6)); // Round to 6 decimal places
    } else if (currency === 'USDT') {
      amount = Math.round(Math.random() * 10000) + 10; // Between 10 and 10,010 USDT
    } else {
      // IRR or IRT (Iranian currency)
      amount = Math.round(Math.random() * 100000000) + 500000; // Between 500,000 and 100,500,000 IRT/IRR
    }
    
    // For outgoing transactions, make amount negative
    if (['SELL', 'WITHDRAW', 'FEE', 'DEBIT'].includes(type)) {
      amount = -Math.abs(amount);
    }
    
    // Create date, more recent for lower indices (newer transactions first)
    const daysAgo = Math.floor(index / 3); // Distribute transactions over time
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - daysAgo);
    createdAt.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));
    
    // Add some minutes to createdAt for updatedAt
    const updatedAt = new Date(createdAt);
    updatedAt.setMinutes(updatedAt.getMinutes() + Math.floor(Math.random() * 30));
    
    return {
      id: `tx-${(10000 + index).toString()}`,
      userId: 'user-1', // Mock user ID
      type,
      status,
      amount,
      currency,
      description: getTransactionDescription(type, amount, currency),
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString()
    };
  });
}

// Generate realistic descriptions for transactions
function getTransactionDescription(type: TransactionType, amount: number, currency: string): string {
  const absAmount = Math.abs(amount);
  
  switch (type) {
    case 'BUY':
      return `خرید ${absAmount.toFixed(6)} گرم طلا`;
    case 'SELL':
      return `فروش ${absAmount.toFixed(6)} گرم طلا`;
    case 'DEPOSIT':
      return currency === 'IRT' || currency === 'IRR' 
        ? `واریز ${absAmount.toLocaleString()} ${currency === 'IRT' ? 'تومان' : 'ریال'}`
        : `واریز ${absAmount.toLocaleString()} ${currency}`;
    case 'WITHDRAW':
      return currency === 'IRT' || currency === 'IRR' 
        ? `برداشت ${absAmount.toLocaleString()} ${currency === 'IRT' ? 'تومان' : 'ریال'}`
        : `برداشت ${absAmount.toLocaleString()} ${currency}`;
    case 'FEE':
      return `کارمزد تراکنش`;
    case 'CREDIT':
      return `افزایش اعتبار`;
    case 'DEBIT':
      return `کاهش اعتبار`;
    case 'REFUND':
      return `بازپرداخت`;
    default:
      return `تراکنش ${currency}`;
  }
}

// Create a cache of mock transactions
const MOCK_TRANSACTIONS = generateMockTransactions(100);

// API route handler
export async function GET(request: Request) {
  try {
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    
    // Apply filters if present
    let filteredTransactions = [...MOCK_TRANSACTIONS];
    
    if (status) {
      filteredTransactions = filteredTransactions.filter(tx => 
        tx.status.toLowerCase() === status.toLowerCase()
      );
    }
    
    if (type) {
      filteredTransactions = filteredTransactions.filter(tx => 
        tx.type.toLowerCase() === type.toLowerCase()
      );
    }
    
    // Calculate pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedTransactions = filteredTransactions.slice(startIndex, endIndex);
    
    // Add artificial delay to simulate network latency (only in development)
    if (process.env.NODE_ENV === 'development') {
      await new Promise(resolve => setTimeout(resolve, 300));
    }
    
    // Return the paginated data
    return NextResponse.json({
      success: true,
      transactions: paginatedTransactions,
      total: filteredTransactions.length,
      page,
      limit,
      totalPages: Math.ceil(filteredTransactions.length / limit)
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch transactions',
      },
      { status: 500 }
    );
  }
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