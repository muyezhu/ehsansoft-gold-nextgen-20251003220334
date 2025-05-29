/**
 * Wallet API Client
 * Provides functions to interact with wallet endpoints
 */

import { fetchWithAuth } from '../utils/fetch';
import { getBaseUrl } from './baseUrl';

export interface WalletBalance {
  id: string;
  userId: string;
  goldBalance: number;
  fiatBalance: number;
  currentGoldPrice: number;
  updatedAt: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  walletId: string;
  type: 'DEPOSIT' | 'WITHDRAWAL' | 'TRADE';
  amount: number;
  currency: 'GOLD' | 'FIAT';
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  reference?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionsResponse {
  transactions: Transaction[];
  totalCount: number;
  page: number;
  pageSize: number;
}

// Get the API base URL from the environment or use a default
const API_BASE = '/api';
const BACKEND_API_BASE = getBaseUrl();

/**
 * Get wallet balance for the authenticated user
 */
export async function getWalletBalance(): Promise<WalletBalance> {
  try {
    // First try to get from Next.js API (which uses Supabase)
    const response = await fetchWithAuth(`${API_BASE}/wallet`);
    
    if (!response.ok) {
      throw new Error('Next.js API failed');
    }
    
    return response.json();
  } catch (error) {
    console.error('Error fetching from Next.js API, trying FastAPI backend:', error);
    
    // Fallback to FastAPI backend
    const backendResponse = await fetchWithAuth(`${BACKEND_API_BASE}/api/v1/wallets/balance`);
    
    if (!backendResponse.ok) {
      const errorData = await backendResponse.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to fetch wallet balance');
    }
    
    // Transform backend response to match our expected format
    const backendData = await backendResponse.json();
    return {
      id: backendData.wallet_id || String(backendData.id),
      userId: backendData.user_id,
      goldBalance: backendData.gold_balance,
      fiatBalance: backendData.fiat_balance,
      currentGoldPrice: backendData.current_gold_price,
      updatedAt: backendData.updated_at,
      createdAt: backendData.created_at
    };
  }
}

/**
 * Get transaction history for the user's wallet
 * @param page Page number (1-indexed)
 * @param pageSize Number of items per page
 */
export async function getTransactionHistory(
  page = 1, 
  pageSize = 10
): Promise<TransactionsResponse> {
  try {
    // First try Next.js API route
    const response = await fetchWithAuth(
      `${API_BASE}/wallet/transactions?page=${page}&pageSize=${pageSize}`
    );
    
    if (!response.ok) {
      throw new Error('Next.js API failed');
    }
    
    return response.json();
  } catch (error) {
    console.error('Error fetching from Next.js API, trying FastAPI backend:', error);
    
    // Fallback to FastAPI backend
    const backendResponse = await fetchWithAuth(
      `${BACKEND_API_BASE}/api/v1/wallets/transactions?page=${page}&limit=${pageSize}`
    );
    
    if (!backendResponse.ok) {
      const errorData = await backendResponse.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to fetch transaction history');
    }
    
    // Transform backend response to match our expected format
    const backendData = await backendResponse.json();
    
    return {
      transactions: backendData.items.map((item: any) => ({
        id: String(item.id),
        walletId: String(item.wallet_id),
        type: item.type,
        amount: item.amount,
        currency: item.currency,
        status: item.status,
        reference: item.reference,
        createdAt: item.created_at,
        updatedAt: item.updated_at
      })),
      totalCount: backendData.total,
      page: backendData.page,
      pageSize: backendData.limit
    };
  }
}

/**
 * Deposit funds into wallet
 * @param amount Amount to deposit
 * @param currency Currency type (GOLD or FIAT)
 */
export async function depositFunds(
  amount: number, 
  currency: 'GOLD' | 'FIAT'
): Promise<Transaction> {
  const response = await fetchWithAuth(`${BACKEND_API_BASE}/api/v1/wallets/deposit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ 
      amount, 
      currency: currency === 'FIAT' ? 'IRT' : 'XAU' // Convert to backend currency format
    }),
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to deposit funds');
  }
  
  const data = await response.json();
  
  // Transform backend response to match our expected format
  return {
    id: String(data.id),
    walletId: String(data.wallet_id),
    type: 'DEPOSIT',
    amount: data.amount,
    currency: data.currency === 'IRT' ? 'FIAT' : 'GOLD',
    status: data.status,
    reference: data.reference,
    createdAt: data.created_at,
    updatedAt: data.updated_at
  };
}

/**
 * Withdraw funds from wallet
 * @param amount Amount to withdraw
 * @param currency Currency type (GOLD or FIAT)
 * @param address Destination address/account (for crypto/bank transfers)
 */
export async function withdrawFunds(
  amount: number, 
  currency: 'GOLD' | 'FIAT',
  address?: string
): Promise<Transaction> {
  const response = await fetchWithAuth(`${BACKEND_API_BASE}/api/v1/wallets/withdraw`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ 
      amount, 
      currency: currency === 'FIAT' ? 'IRT' : 'XAU', // Convert to backend currency format
      destination_account: address
    }),
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to withdraw funds');
  }
  
  const data = await response.json();
  
  // Transform backend response to match our expected format
  return {
    id: String(data.id),
    walletId: String(data.wallet_id),
    type: 'WITHDRAWAL',
    amount: data.amount,
    currency: data.currency === 'IRT' ? 'FIAT' : 'GOLD',
    status: data.status,
    reference: data.reference,
    createdAt: data.created_at,
    updatedAt: data.updated_at
  };
} 