import React, { useState, useEffect } from 'react';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatCurrency, formatGoldWeight } from '@/lib/utils';
import { toast } from '@/components/ui/use-toast';
import { ArrowUpRight } from 'lucide-react';

type Currency = 'XAU' | 'IRT' | 'USD';

interface Wallet {
  id: string;
  currency: Currency;
  balance: number;
  is_active: boolean;
}

interface WalletResponse {
  wallets: Wallet[];
  total_balance_usd: number;
}

export const currencyConfig = {
  XAU: {
    name: 'Gold',
    symbol: 'g',
    color: 'bg-amber-500',
    textColor: 'text-amber-500',
    format: formatGoldWeight,
    icon: '🪙'
  },
  IRT: {
    name: 'Toman',
    symbol: 'T',
    color: 'bg-green-500',
    textColor: 'text-green-500', 
    format: (value: number) => formatCurrency(value, 'IRT'),
    icon: '💵'
  },
  USD: {
    name: 'US Dollar',
    symbol: '$',
    color: 'bg-blue-500',
    textColor: 'text-blue-500',
    format: (value: number) => formatCurrency(value, 'USD'),
    icon: '💵'
  }
};

const fetchWallets = async (token?: string): Promise<WalletResponse> => {
  if (!token) {
    throw new Error('Authentication required');
  }

  const response = await api.get('/wallet', {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  
  return response.data;
};

interface WalletCardProps {
  currency: Currency;
  className?: string;
}

export function WalletCard({ currency, className = '' }: WalletCardProps) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  
  const { data, error, isLoading } = useQuery({
    queryKey: ['wallets', token],
    queryFn: () => fetchWallets(token),
    enabled: !!token,
    refetchInterval: 60000, // Refetch every minute
    staleTime: 30000,       // Consider data stale after 30s
  });
  
  const wallet = data?.wallets.find(w => w.currency === currency);
  const config = currencyConfig[currency];
  
  // Handle errors
  useEffect(() => {
    if (error) {
      toast({
        title: 'Error fetching wallet data',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    }
  }, [error]);
  
  return (
    <Card className={`overflow-hidden ${className}`}>
      <CardHeader className={`${config.color} text-white`}>
        <div className="flex justify-between items-center">
          <CardTitle className="text-xl">{config.name} Wallet</CardTitle>
          <span className="text-3xl">{config.icon}</span>
        </div>
        <CardDescription className="text-white/80">
          Your {config.name} balance
        </CardDescription>
      </CardHeader>
      
      <CardContent className="pt-6">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : wallet ? (
          <div className="space-y-1">
            <div className="text-2xl font-bold">{config.format(wallet.balance)}</div>
            <div className="text-sm text-muted-foreground">
              ≈ {formatCurrency(data?.total_balance_usd || 0, 'USD')} total value
            </div>
          </div>
        ) : (
          <div className="text-muted-foreground">No wallet data available</div>
        )}
      </CardContent>
      
      <CardFooter className="flex justify-between border-t pt-4">
        <Button variant="outline" onClick={() => queryClient.invalidateQueries(['wallets'])}>
          Refresh
        </Button>
        <Button className="gap-1" onClick={() => window.location.href = `/wallet/${currency.toLowerCase()}`}>
          View Details <ArrowUpRight size={16} />
        </Button>
      </CardFooter>
    </Card>
  );
}

export function WalletsOverview() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <WalletCard currency="XAU" />
      <WalletCard currency="IRT" />
      <WalletCard currency="USD" />
    </div>
  );
} 