/**
 * Wallet API Client
 * Provides functions to interact with wallet endpoints
 */

import { fetchWithAuth } from '../utils/fetch';

export interface WalletBalance {
  id: string;
  userId: string;
  goldBalance: string;
  fiatBalance: string;
  updatedAt: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  walletId: string;
  type: 'DEPOSIT' | 'WITHDRAWAL' | 'TRADE';
  amount: string;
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

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

/**
 * Get wallet balance for the authenticated user
 */
export async function getWalletBalance(): Promise<WalletBalance> {
  const response = await fetchWithAuth('/api/wallet/balance');
  return response.json();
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
  const response = await fetchWithAuth(
    `/api/wallet/transactions?page=${page}&pageSize=${pageSize}`
  );
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch transaction history');
  }
  
  return response.json();
}

/**
 * Deposit funds into wallet
 * @param amount Amount to deposit
 * @param currency Currency type (GOLD or FIAT)
 */
export async function depositFunds(amount: string, method: 'BANK' | 'CARD'): Promise<{ success: boolean; redirectUrl?: string }> {
  const response = await fetchWithAuth('/api/wallet/deposit', {
    method: 'POST',
    body: JSON.stringify({ amount, method }),
  });
  return response.json();
}

/**
 * Withdraw funds from wallet
 * @param amount Amount to withdraw
 * @param currency Currency type (GOLD or FIAT)
 * @param address Destination address/account (for crypto/bank transfers)
 */
export async function withdrawFunds(amount: string, destination: string): Promise<{ success: boolean; referenceId: string }> {
  const response = await fetchWithAuth('/api/wallet/withdraw', {
    method: 'POST',
    body: JSON.stringify({ amount, destination }),
  });
  return response.json();
} 