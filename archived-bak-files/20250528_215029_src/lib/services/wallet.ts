import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

// Types
export interface WalletBalance {
  currency: string;
  amount: number;
  converted_value?: number;
  updated_at: string;
}

export interface WalletDetails {
  user_id: string;
  balances: WalletBalance[];
  total_balance_irt: number;
  last_updated: string;
}

export interface Transaction {
  transaction_id: string;
  user_id: string;
  type: string;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
  reference_id?: string;
  description?: string;
}

export interface TransactionsResponse {
  transactions: Transaction[];
  total: number;
  page: number;
  page_size: number;
}

export interface DepositRequest {
  amount: number;
  currency: string;
  payment_method: string;
  reference_id?: string;
  description?: string;
}

export interface WithdrawRequest {
  amount: number;
  currency: string;
  bank_card_id: string;
  description?: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export const WalletService = {
  /**
   * Get wallet details including balances
   * @returns Wallet details
   */
  async getWallet(): Promise<WalletDetails> {
    const supabase = createClientComponentClient();
    const { data: auth } = await supabase.auth.getSession();
    
    if (!auth.session) {
      throw new Error('User not authenticated');
    }
    
    const response = await fetch(`${API_URL}/wallet`, {
      headers: {
        'Authorization': `Bearer ${auth.session.access_token}`
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to fetch wallet details');
    }
    
    return response.json();
  },
  
  /**
   * Get transaction history with pagination and filters
   * @param page Page number
   * @param pageSize Items per page
   * @param filters Optional filters
   * @returns Paginated transaction history
   */
  async getTransactions(
    page: number = 1,
    pageSize: number = 10,
    filters?: {
      transaction_type?: string;
      currency?: string;
      status?: string;
    }
  ): Promise<TransactionsResponse> {
    const supabase = createClientComponentClient();
    const { data: auth } = await supabase.auth.getSession();
    
    if (!auth.session) {
      throw new Error('User not authenticated');
    }
    
    const queryParams = new URLSearchParams({
      page: page.toString(),
      page_size: pageSize.toString()
    });
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          queryParams.append(key, value.toString());
        }
      });
    }
    
    const response = await fetch(`${API_URL}/wallet/transactions?${queryParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${auth.session.access_token}`
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to fetch transactions');
    }
    
    return response.json();
  },
  
  /**
   * Get a specific transaction by ID
   * @param transactionId Transaction ID
   * @returns Transaction details
   */
  async getTransaction(transactionId: string): Promise<Transaction> {
    const supabase = createClientComponentClient();
    const { data: auth } = await supabase.auth.getSession();
    
    if (!auth.session) {
      throw new Error('User not authenticated');
    }
    
    const response = await fetch(`${API_URL}/wallet/transactions/${transactionId}`, {
      headers: {
        'Authorization': `Bearer ${auth.session.access_token}`
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to fetch transaction');
    }
    
    return response.json();
  },
  
  /**
   * Deposit funds into wallet
   * @param deposit Deposit details
   * @returns Transaction details
   */
  async deposit(deposit: DepositRequest): Promise<Transaction> {
    const supabase = createClientComponentClient();
    const { data: auth } = await supabase.auth.getSession();
    
    if (!auth.session) {
      throw new Error('User not authenticated');
    }
    
    const response = await fetch(`${API_URL}/wallet/deposit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${auth.session.access_token}`
      },
      body: JSON.stringify(deposit)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to deposit funds');
    }
    
    return response.json();
  },
  
  /**
   * Withdraw funds from wallet
   * @param withdraw Withdrawal details
   * @returns Transaction details
   */
  async withdraw(withdraw: WithdrawRequest): Promise<Transaction> {
    const supabase = createClientComponentClient();
    const { data: auth } = await supabase.auth.getSession();
    
    if (!auth.session) {
      throw new Error('User not authenticated');
    }
    
    const response = await fetch(`${API_URL}/wallet/withdraw`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${auth.session.access_token}`
      },
      body: JSON.stringify(withdraw)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to withdraw funds');
    }
    
    return response.json();
  }
}; 