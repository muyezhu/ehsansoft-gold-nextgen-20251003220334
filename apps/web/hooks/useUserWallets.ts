import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

export interface Wallet {
  id: string;
  userId: string;
  currency: string;
  balance: number;
  availableBalance: number;
  updatedAt: string;
}

export function useUserWallets() {
  const { data: session, status } = useSession();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Only fetch if user is authenticated
    if (status === 'authenticated' && session) {
      fetchWallets();
    } else if (status === 'unauthenticated') {
      setIsLoading(false);
      setWallets([]);
    }
  }, [session, status]);

  const fetchWallets = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/wallet/balances');
      
      if (!response.ok) {
        throw new Error('Failed to fetch wallet balances');
      }

      const data = await response.json();
      setWallets(data.wallets);
    } catch (err) {
      console.error('Error fetching wallets:', err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const refreshWallets = () => {
    if (status === 'authenticated') {
      fetchWallets();
    }
  };

  return {
    wallets,
    isLoading,
    error,
    refreshWallets
  };
} 