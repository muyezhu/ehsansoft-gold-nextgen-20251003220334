'use client';

import React, { memo } from 'react';
import { WidgetConfig } from '@/lib/dashboard/dashboard-context';
import { ArrowDownLeft, ArrowUpRight, Clock, CoinsIcon } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface RecentTransactionsWidgetProps {
  widget: WidgetConfig;
}

type TransactionType = 'buy' | 'sell' | 'deposit' | 'withdrawal';

interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  createdAt: Date;
  status: 'completed' | 'pending' | 'failed';
}

export const RecentTransactionsWidget = memo(function RecentTransactionsWidget({ widget }: RecentTransactionsWidgetProps) {
  // Mock data - would typically come from an API
  const transactions: Transaction[] = [
    {
      id: 'tx-001',
      type: 'buy',
      amount: 0.5,
      currency: 'gold',
      createdAt: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
      status: 'completed',
    },
    {
      id: 'tx-002',
      type: 'deposit',
      amount: 1000,
      currency: 'USD',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
      status: 'completed',
    },
    {
      id: 'tx-003',
      type: 'sell',
      amount: 0.25,
      currency: 'gold',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 8), // 8 hours ago
      status: 'completed',
    },
    {
      id: 'tx-004',
      type: 'withdrawal',
      amount: 500,
      currency: 'USD',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
      status: 'pending',
    },
  ];

  const getTransactionIcon = (type: TransactionType) => {
    switch (type) {
      case 'buy':
        return <ArrowDownLeft className="h-3 w-3 text-green-500" />;
      case 'sell':
        return <ArrowUpRight className="h-3 w-3 text-amber-500" />;
      case 'deposit':
        return <ArrowDownLeft className="h-3 w-3 text-blue-500" />;
      case 'withdrawal':
        return <ArrowUpRight className="h-3 w-3 text-red-500" />;
    }
  };

  const getTransactionLabel = (transaction: Transaction) => {
    switch (transaction.type) {
      case 'buy':
        return `Bought ${transaction.amount}g gold`;
      case 'sell':
        return `Sold ${transaction.amount}g gold`;
      case 'deposit':
        return `Deposited $${transaction.amount}`;
      case 'withdrawal':
        return `Withdrew $${transaction.amount}`;
    }
  };

  const getStatusClass = (status: Transaction['status']) => {
    switch (status) {
      case 'completed':
        return 'text-green-500 bg-green-50 dark:bg-green-900/20';
      case 'pending':
        return 'text-amber-500 bg-amber-50 dark:bg-amber-900/20';
      case 'failed':
        return 'text-red-500 bg-red-50 dark:bg-red-900/20';
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Clock className="h-4 w-4" />
        <h3 className="text-sm font-medium">Recent Transactions</h3>
      </div>
      
      <div className="space-y-2">
        {transactions.map((transaction) => (
          <div 
            key={transaction.id}
            className="flex items-center justify-between p-2 rounded-md border border-border bg-card"
          >
            <div className="flex items-center gap-3">
              <div className="bg-muted rounded-full p-1.5">
                {getTransactionIcon(transaction.type)}
              </div>
              <div>
                <div className="text-sm font-medium">{getTransactionLabel(transaction)}</div>
                <div className="text-xs text-muted-foreground">
                  {formatDistanceToNow(transaction.createdAt, { addSuffix: true })}
                </div>
              </div>
            </div>
            <div className={`text-xs px-2 py-0.5 rounded-full ${getStatusClass(transaction.status)}`}>
              {transaction.status}
            </div>
          </div>
        ))}
      </div>
      
      <div className="pt-1">
        <button className="text-xs text-primary hover:underline w-full text-center">
          View all transactions
        </button>
      </div>
    </div>
  );
});
