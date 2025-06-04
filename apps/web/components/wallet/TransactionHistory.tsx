import { useTransactionHistory } from '@/hooks/useWallet';
import { Transaction } from '@/lib/api/wallet';
import { useState, memo } from 'react';
import { format } from 'date-fns';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// Define props
interface TransactionHistoryProps {
  pageSize?: number;
  className?: string;
}

export const TransactionHistory = memo(function TransactionHistory({ pageSize = 5, className }: TransactionHistoryProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const { data, isLoading, isError, error, totalPages, hasNextPage, hasPreviousPage } = 
    useTransactionHistory(currentPage, pageSize);

  const handleNextPage = () => {
    if (hasNextPage) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const handlePreviousPage = () => {
    if (hasPreviousPage) {
      setCurrentPage(prev => prev - 1);
    }
  };

  // Render transaction status badge
  const renderStatusBadge = (status: Transaction['status']) => {
    switch (status) {
      case 'COMPLETED':
        return <Badge variant="default">Completed</Badge>;
      case 'PENDING':
        return <Badge variant="outline">Pending</Badge>;
      case 'FAILED':
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  // Render transaction type badge
  const renderTypeBadge = (type: Transaction['type']) => {
    switch (type) {
      case 'DEPOSIT':
        return <Badge variant="secondary">Deposit</Badge>;
      case 'WITHDRAWAL':
        return <Badge variant="secondary">Withdrawal</Badge>;
      case 'TRADE':
        return <Badge variant="secondary">Trade</Badge>;
      default:
        return <Badge variant="secondary">{type}</Badge>;
    }
  };

  // Format amount with currency
  const formatAmount = (amount: number, currency: 'GOLD' | 'FIAT') => {
    return currency === 'GOLD' 
      ? `${amount.toFixed(4)} g`
      : `$${amount.toFixed(2)}`;
  };

  // Render empty state for no transactions
  if (data?.transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <h3 className="text-lg font-medium">No transactions yet</h3>
        <p className="text-muted-foreground mt-1">Your transaction history will appear here</p>
      </div>
    );
  }

  // Render loading state
  if (isLoading) {
    return (
      <div className={className}>
        <Skeleton className="h-8 w-full mb-4" />
        <div className="space-y-2">
          {Array.from({ length: pageSize }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    );
  }

  // Render error state
  if (isError) {
    return (
      <div className="p-4 border border-destructive rounded-md">
        <p className="text-destructive">Error loading transactions: {error?.message}</p>
      </div>
    );
  }

  return (
    <div className={className}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data?.transactions.map((transaction) => (
            <TableRow key={transaction.id}>
              <TableCell>
                {format(new Date(transaction.createdAt), 'MMM d, yyyy HH:mm')}
              </TableCell>
              <TableCell>{renderTypeBadge(transaction.type)}</TableCell>
              <TableCell>
                {formatAmount(transaction.amount, transaction.currency)}
              </TableCell>
              <TableCell>{renderStatusBadge(transaction.status)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {totalPages > 1 && (
        <Pagination className="mt-4">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious 
                onClick={handlePreviousPage} 
                disabled={!hasPreviousPage}
                aria-disabled={!hasPreviousPage}
              />
            </PaginationItem>
            <PaginationItem className="flex items-center">
              <span className="text-sm">
                Page {currentPage} of {totalPages}
              </span>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext 
                onClick={handleNextPage} 
                disabled={!hasNextPage}
                aria-disabled={!hasNextPage}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
});
