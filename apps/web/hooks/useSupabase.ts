"use client";

import { useCallback } from 'react';

// Since we're having issues installing @supabase/auth-helpers-nextjs,
// in a real implementation, you would use:
// import { createClientComponentClient } from '@supabase/ssr';
// Or create a mock implementation for now

export type Wallet = {
  id: string;
  user_id: string;
  cash_balance: number;
  gold_balance: number;
  created_at: string;
  updated_at: string;
};

export type Transaction = {
  id: string;
  user_id: string;
  type: 'buy' | 'sell' | 'deposit' | 'withdraw';
  amount: number;
  gold_price?: number;
  description?: string;
  status: 'pending' | 'completed' | 'failed';
  created_at: string;
};

// Mock Supabase client for local development
const mockSupabaseClient = {
  from: (table: string) => ({
    select: (query: string) => ({
      eq: (field: string, value: any) => ({
        single: async () => {
          console.log(`Mock Supabase: SELECT ${query} FROM ${table} WHERE ${field} = ${value}`);
          
          if (table === 'wallets') {
            return {
              data: {
                id: '1',
                user_id: 'user123',
                cash_balance: 1000000,
                gold_balance: 10.5,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              },
              error: null
            };
          }
          
          if (table === 'gold_prices') {
            return {
              data: { price: 25000000 },
              error: null
            };
          }
          
          return { data: null, error: null };
        },
        limit: (limit: number) => ({
          order: (field: string, options: any) => ({
            range: (start: number, end: number) => 
              Promise.resolve({ data: [], error: null }),
            limit: (limit: number) => 
              Promise.resolve({ data: [], error: null })
          })
        }),
        order: (field: string, options: any) => ({
          limit: (limit: number) => 
            Promise.resolve({ data: [], error: null })
        })
      })
    }),
    insert: (data: any) => 
      Promise.resolve({ data: null, error: null }),
    update: (data: any) => ({
      eq: (field: string, value: any) => 
        Promise.resolve({ data: null, error: null })
    })
  }),
  auth: {
    getSession: async () => ({
      data: {
        session: {
          user: {
            id: 'user123'
          }
        }
      }
    })
  }
};

export function useSupabase() {
  // Use mock client for now, in a real implementation you would use:
  // const supabase = createClientComponentClient();
  const supabase = mockSupabaseClient as any;

  const getWallet = useCallback(async (): Promise<Wallet | null> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Not authenticated');
      }
      
      const { data, error } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', session.user.id)
        .single();
        
      if (error) {
        console.error('Error fetching wallet:', error);
        return null;
      }
      
      return data;
    } catch (error) {
      console.error('Error in getWallet:', error);
      return null;
    }
  }, [supabase]);

  const getCurrentGoldPrice = useCallback(async (): Promise<number | null> => {
    try {
      const { data, error } = await supabase
        .from('gold_prices')
        .select('price')
        .eq('id', 'latest')
        .single();
        
      if (error) {
        console.error('Error fetching gold price:', error);
        return null;
      }
      
      return data.price;
    } catch (error) {
      console.error('Error in getCurrentGoldPrice:', error);
      return null;
    }
  }, [supabase]);

  const getTransactions = useCallback(async (options?: { 
    type?: string; 
    limit?: number;
    offset?: number;
  }): Promise<Transaction[] | null> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Not authenticated');
      }
      
      // For mock implementation, return static data with pending transactions
      return [
        {
          id: '1',
          user_id: session.user.id,
          type: 'buy',
          amount: 1.5,
          gold_price: 25000000,
          description: 'خرید طلا',
          status: 'completed',
          created_at: new Date().toISOString()
        },
        {
          id: '2',
          user_id: session.user.id,
          type: 'sell',
          amount: 0.5,
          gold_price: 24000000,
          description: 'فروش طلا',
          status: 'completed',
          created_at: new Date(Date.now() - 86400000).toISOString()
        },
        {
          id: '3',
          user_id: session.user.id,
          type: 'buy',
          amount: 0.75,
          gold_price: 25500000,
          description: 'خرید طلا',
          status: 'pending',
          created_at: new Date(Date.now() - 3600000).toISOString() // 1 hour ago
        },
        {
          id: '4',
          user_id: session.user.id,
          type: 'deposit',
          amount: 15000000,
          description: 'واریز به کیف پول',
          status: 'pending',
          created_at: new Date(Date.now() - 7200000).toISOString() // 2 hours ago
        },
        {
          id: '5',
          user_id: session.user.id,
          type: 'withdraw',
          amount: 8000000,
          description: 'برداشت از کیف پول',
          status: 'pending',
          created_at: new Date(Date.now() - 10800000).toISOString() // 3 hours ago
        }
      ];
    } catch (error) {
      console.error('Error in getTransactions:', error);
      return null;
    }
  }, [supabase]);

  const buyGold = useCallback(async (amount: number, price: number): Promise<{ success: boolean; error?: string }> => {
    try {
      const wallet = await getWallet();
      
      if (!wallet) {
        return { success: false, error: 'Wallet not found' };
      }
      
      if (wallet.cash_balance < amount * price) {
        return { success: false, error: 'Insufficient funds' };
      }
      
      // In a mock implementation, just return success
      return { success: true };
    } catch (error) {
      console.error('Error in buyGold:', error);
      return { success: false, error: 'An unexpected error occurred' };
    }
  }, [supabase, getWallet]);

  const sellGold = useCallback(async (amount: number, price: number): Promise<{ success: boolean; error?: string }> => {
    try {
      const wallet = await getWallet();
      
      if (!wallet) {
        return { success: false, error: 'Wallet not found' };
      }
      
      if (wallet.gold_balance < amount) {
        return { success: false, error: 'Insufficient gold balance' };
      }
      
      // In a mock implementation, just return success
      return { success: true };
    } catch (error) {
      console.error('Error in sellGold:', error);
      return { success: false, error: 'An unexpected error occurred' };
    }
  }, [supabase, getWallet]);

  const depositCash = useCallback(async (amount: number): Promise<{ success: boolean; error?: string }> => {
    // In a mock implementation, just return success
    return { success: true };
  }, [supabase, getWallet]);

  const withdrawCash = useCallback(async (amount: number): Promise<{ success: boolean; error?: string }> => {
    try {
      const wallet = await getWallet();
      
      if (!wallet) {
        return { success: false, error: 'Wallet not found' };
      }
      
      if (wallet.cash_balance < amount) {
        return { success: false, error: 'Insufficient funds' };
      }
      
      // In a mock implementation, just return success
      return { success: true };
    } catch (error) {
      console.error('Error in withdrawCash:', error);
      return { success: false, error: 'An unexpected error occurred' };
    }
  }, [supabase, getWallet]);

  return {
    supabase,
    getWallet,
    getCurrentGoldPrice,
    getTransactions,
    buyGold,
    sellGold,
    depositCash,
    withdrawCash
  };
} 