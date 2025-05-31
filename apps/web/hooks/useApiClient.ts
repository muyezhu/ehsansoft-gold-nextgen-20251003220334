"use client";

import { useCallback } from 'react';
import { useSession } from 'next-auth/react';

// Type definitions (assuming these are still relevant)
export type Wallet = {
  id: string;
  user_id: string;
  cash_balance: number;
  gold_balance: number;
  created_at: string;
  updated_at: string;
  // Assuming currency might be part of the wallet object from API
  currency?: string;
};

export type Transaction = {
  id: string;
  user_id: string;
  type: 'buy' | 'sell' | 'deposit' | 'withdraw' | 'transfer'; // Added 'transfer' as common type
  amount: number;
  asset?: string; // e.g., 'XAU', 'IRT'
  price_per_unit?: number; // For buy/sell of assets like gold
  description?: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled'; // Added 'cancelled'
  created_at: string;
  // Additional fields that might come from a more detailed transaction API
  currency?: string;
  related_order_id?: string;
  fee?: number;
};

// Specific API Response types for Deposit and Withdrawal
export interface DepositApiResponse {
  transaction_id: string;
  amount: number;
  status: string;
  payment_url: string;
  created_at: string;
  description?: string;
}

export interface WithdrawalBankDetails {
  bank_account_id?: number;
  account_number?: string;
  account_holder?: string;
  bank_name?: string;
}

export interface WithdrawalApiResponse {
  transaction_id: string;
  amount: number;
  fee: number;
  net_amount: number;
  status: string;
  estimated_completion_time?: string;
  created_at: string;
  description?: string;
}

// Interface for historical price data points
export interface HistoricalPricePoint {
  date: string; // ISO string date
  value: number; // Price value
}

// Define a generic API response structure for errors
export interface ApiErrorResponse {
  message: string;
  details?: any;
}

const API_BASE_URL = '/api/proxy'; // Assuming Next.js API routes are prefixed with /api/proxy

export function useApiClient() {
  const { data: session, status } = useSession();

  const authenticatedFetch = useCallback(async <T>(
    url: string,
    options: RequestInit = {}
  ): Promise<T> => {
    if (status !== 'authenticated' || !session?.accessToken) {
      throw new Error('Not authenticated');
    }

    const headers = {
      ...options.headers,
      'Authorization': `Bearer ${session.accessToken}`,
      'Content-Type': 'application/json',
    };

    const response = await fetch(url, { ...options, headers });

    if (!response.ok) {
      let errorData: ApiErrorResponse;
      try {
        errorData = await response.json();
      } catch (e) {
        errorData = { message: `HTTP error ${response.status}: ${response.statusText}` };
      }
      console.error(`API Error (${url}):`, errorData);
      throw new Error(errorData.message || 'An API error occurred');
    }

    // Handle cases where response might be empty (e.g., 204 No Content for some POST/DELETE)
    if (response.status === 204) {
        return null as T; // Or an appropriate empty state
    }
    return response.json() as Promise<T>;
  }, [session, status]);

  const getWallet = useCallback(async (): Promise<Wallet | null> => {
    try {
      return await authenticatedFetch<Wallet>(`${API_BASE_URL}/wallet`);
    } catch (error) {
      console.error('Error in getWallet:', error);
      return null;
    }
  }, [authenticatedFetch]);

  const getCurrentGoldPrice = useCallback(async (): Promise<{ price: number; currency: string; } | null> => {
    // Assuming price comes with currency, e.g. { price: 2500000, currency: 'IRT' }
    try {
      return await authenticatedFetch<{ price: number; currency: string; }>(`${API_BASE_URL}/prices/gold/current`);
    } catch (error) {
      console.error('Error in getCurrentGoldPrice:', error);
      return null;
    }
  }, [authenticatedFetch]);

  const getTransactions = useCallback(async (options?: {
    type?: string;
    limit?: number;
    offset?: number;
    asset?: string; // e.g., XAU, IRT
    status?: string; // e.g., completed, pending
  }): Promise<Transaction[] | null> => {
    try {
      const queryParams = new URLSearchParams();
      if (options?.limit) queryParams.append('limit', String(options.limit));
      if (options?.offset) queryParams.append('offset', String(options.offset));
      if (options?.type) queryParams.append('type', options.type);
      if (options?.asset) queryParams.append('asset', options.asset);
      if (options?.status) queryParams.append('status', options.status);

      const queryString = queryParams.toString();
      return await authenticatedFetch<Transaction[]>(`${API_BASE_URL}/transactions${queryString ? `?${queryString}` : ''}`);
    } catch (error) {
      console.error('Error in getTransactions:', error);
      return null;
    }
  }, [authenticatedFetch]);

  const buyGold = useCallback(async (amount: number, price_per_unit: number): Promise<{ success: boolean; transaction?: Transaction; error?: string }> => {
    try {
      const payload = { asset: 'XAU', quantity: amount, price_per_unit };
      const result = await authenticatedFetch<Transaction>(`${API_BASE_URL}/orders/buy`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return { success: true, transaction: result };
    } catch (error: any) {
      console.error('Error in buyGold:', error);
      return { success: false, error: error.message || 'An unexpected error occurred' };
    }
  }, [authenticatedFetch]);

  const sellGold = useCallback(async (amount: number, price_per_unit: number): Promise<{ success: boolean; transaction?: Transaction; error?: string }> => {
    try {
      const payload = { asset: 'XAU', quantity: amount, price_per_unit };
      const result = await authenticatedFetch<Transaction>(`${API_BASE_URL}/orders/sell`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return { success: true, transaction: result };
    } catch (error: any) {
      console.error('Error in sellGold:', error);
      return { success: false, error: error.message || 'An unexpected error occurred' };
    }
  }, [authenticatedFetch]);

  const depositCash = useCallback(async (amount: number, description?: string): Promise<DepositApiResponse | null> => {
    try {
      const payload = { amount, description }; // Currency is implicit IRT on backend
      // Note: The proxy route is /api/proxy/wallet/deposit, which should map to /deposits in FastAPI
      const result = await authenticatedFetch<DepositApiResponse>(`${API_BASE_URL}/wallet/deposit`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return result;
    } catch (error: any) {
      console.error('Error in depositCash:', error);
      // error.message is already part of the error thrown by authenticatedFetch
      // Return null or let the error propagate if preferred by calling components
      return null;
    }
  }, [authenticatedFetch]);

  const withdrawCash = useCallback(async (
    amount: number,
    bankDetails: WithdrawalBankDetails,
    mfaCode: string,
    description?: string
  ): Promise<WithdrawalApiResponse | null> => {
    try {
      const payload: any = { amount, mfa_code: mfaCode, description };

      if (bankDetails.bank_account_id) {
        payload.bank_account_id = bankDetails.bank_account_id;
      } else if (bankDetails.account_number && bankDetails.account_holder && bankDetails.bank_name) {
        payload.bank_account = {
          account_number: bankDetails.account_number,
          account_holder: bankDetails.account_holder,
          bank_name: bankDetails.bank_name,
        };
      } else {
        console.error("Insufficient bank details for withdrawal. Provide bank_account_id or full bank_account object (account_number, account_holder, bank_name).");
        // This error should ideally be caught and displayed to the user by the calling component.
        throw new Error("Insufficient bank details for withdrawal.");
      }
      // Note: The proxy route is /api/proxy/wallet/withdraw, which should map to /withdrawals in FastAPI
      const result = await authenticatedFetch<WithdrawalApiResponse>(`${API_BASE_URL}/wallet/withdraw`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return result;
    } catch (error: any) {
      console.error('Error in withdrawCash:', error);
      return null;
    }
  }, [authenticatedFetch]);

  const getHistoricalGoldPrices = useCallback(async (timeframe: string): Promise<HistoricalPricePoint[] | null> => {
    try {
      // Assuming price data might require authentication, same as other endpoints.
      // If it's a public endpoint, authenticatedFetch will still work if the proxy doesn't enforce auth.
      return await authenticatedFetch<HistoricalPricePoint[]>(`${API_BASE_URL}/prices/gold/historical?timeframe=${timeframe}`);
    } catch (error) {
      console.error(`Error in getHistoricalGoldPrices (timeframe: ${timeframe}):`, error);
      return null;
    }
  }, [authenticatedFetch]);

  return {
    // supabase, // Removed
    getWallet,
    getCurrentGoldPrice,
    getTransactions,
    getHistoricalGoldPrices, // Added new function
    buyGold,
    sellGold,
    depositCash,
    withdrawCash,
    isAuthenticated: status === 'authenticated',
    isLoadingSession: status === 'loading',
  };
}