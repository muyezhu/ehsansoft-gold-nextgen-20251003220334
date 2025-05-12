import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Transaction, TransactionsResponse, WalletBalance, depositFunds, getTransactionHistory, getWalletBalance, withdrawFunds } from '@/lib/api/wallet';
import { useState } from 'react';
import { toast } from '@/components/ui/use-toast';

// Query keys
export const walletKeys = {
  all: ['wallet'] as const,
  balance: () => [...walletKeys.all, 'balance'] as const,
  transactions: (params?: { page?: number; pageSize?: number }) => 
    [...walletKeys.all, 'transactions', params] as const,
};

/**
 * Hook for accessing and managing wallet balance
 */
export function useWalletBalance() {
  return useQuery<WalletBalance, Error>(
    walletKeys.balance(),
    () => getWalletBalance(),
    {
      staleTime: 30000, // Consider data fresh for 30 seconds
      refetchOnWindowFocus: true,
      retry: 3,
    }
  );
}

/**
 * Hook for fetching transaction history with pagination
 */
export function useTransactionHistory(page = 1, pageSize = 10) {
  const [totalPages, setTotalPages] = useState(1);
  
  const query = useQuery<TransactionsResponse, Error>(
    walletKeys.transactions({ page, pageSize }),
    () => getTransactionHistory(page, pageSize),
    {
      keepPreviousData: true,
      staleTime: 30000,
      onSuccess: (data) => {
        const total = Math.ceil(data.totalCount / pageSize);
        setTotalPages(total > 0 ? total : 1);
      },
    }
  );
  
  return {
    ...query,
    page,
    pageSize,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
    nextPage: () => Math.min(page + 1, totalPages),
    previousPage: () => Math.max(page - 1, 1),
  };
}

/**
 * Hook for depositing funds into the wallet
 */
export function useDeposit() {
  const queryClient = useQueryClient();
  
  return useMutation<
    Transaction,
    Error,
    { amount: number; currency: 'GOLD' | 'FIAT' }
  >(
    ({ amount, currency }) => depositFunds(amount, currency),
    {
      onSuccess: () => {
        // Invalidate wallet balance query to refetch updated balance
        queryClient.invalidateQueries(walletKeys.balance());
        // Show success message
        toast({
          title: 'Deposit successful',
          description: 'Your funds have been added to your wallet.',
          variant: 'default',
        });
      },
      onError: (error) => {
        // Show error message
        toast({
          title: 'Deposit failed',
          description: error.message || 'Unable to deposit funds. Please try again.',
          variant: 'destructive',
        });
      },
    }
  );
}

/**
 * Hook for withdrawing funds from the wallet
 */
export function useWithdraw() {
  const queryClient = useQueryClient();
  
  return useMutation<
    Transaction,
    Error,
    { amount: number; currency: 'GOLD' | 'FIAT'; address?: string }
  >(
    ({ amount, currency, address }) => withdrawFunds(amount, currency, address),
    {
      onSuccess: () => {
        // Invalidate wallet balance query to refetch updated balance
        queryClient.invalidateQueries(walletKeys.balance());
        // Show success message
        toast({
          title: 'Withdrawal initiated',
          description: 'Your withdrawal request has been submitted.',
          variant: 'default',
        });
      },
      onError: (error) => {
        // Show error message
        toast({
          title: 'Withdrawal failed',
          description: error.message || 'Unable to process withdrawal. Please try again.',
          variant: 'destructive',
        });
      },
    }
  );
} 