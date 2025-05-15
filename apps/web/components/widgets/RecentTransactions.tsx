'use client';

import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  ChevronRight,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  Hourglass,
  Ban
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { WidgetConfig } from '@/lib/dashboard/dashboard-context';

interface RecentTransactionsWidgetProps {
  widget: WidgetConfig;
}

interface Transaction {
  id: string;
  userId: string;
  type: 'BUY' | 'SELL' | 'DEPOSIT' | 'WITHDRAW' | 'FEE' | 'CREDIT' | 'DEBIT' | 'REFUND';
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  amount: number;
  currency: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export function RecentTransactionsWidget({ widget }: RecentTransactionsWidgetProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  const pageSize = widget.settings?.pageSize || 5;
  const showStatus = widget.settings?.showStatus !== false;
  const showRefresh = widget.settings?.showRefresh !== false;
  
  // Fetch transactions data
  const fetchTransactions = async (pageNumber: number) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await fetch(`/api/transactions?page=${pageNumber}&limit=${pageSize}`);
      
      if (!response.ok) {
        throw new Error(`Error fetching transactions: ${response.status}`);
      }
      
      const data = await response.json();
      
      setTransactions(data.transactions);
      setTotalPages(Math.ceil(data.total / pageSize));
    } catch (err) {
      console.error('Failed to fetch transactions:', err);
      setError('خطا در دریافت تراکنش‌ها');
      setTransactions([]); // Clear transactions on error
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };
  
  // Initial fetch
  useEffect(() => {
    fetchTransactions(page);
  }, [page, pageSize]);
  
  // Refresh transactions
  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchTransactions(page);
  };
  
  // Go to previous page
  const handlePrevPage = () => {
    if (page > 1) {
      setPage(page - 1);
    }
  };
  
  // Go to next page
  const handleNextPage = () => {
    if (page < totalPages) {
      setPage(page + 1);
    }
  };
  
  // Get transaction type icon
  const getTransactionIcon = (type: Transaction['type']) => {
    switch (type) {
      case 'BUY':
        return <ArrowDownLeft className="w-4 h-4 text-green-500" />;
      case 'SELL':
        return <ArrowUpRight className="w-4 h-4 text-red-500" />;
      case 'DEPOSIT':
        return <ArrowDownLeft className="w-4 h-4 text-green-500" />;
      case 'WITHDRAW':
        return <ArrowUpRight className="w-4 h-4 text-red-500" />;
      case 'FEE':
        return <ArrowUpRight className="w-4 h-4 text-red-500" />;
      case 'CREDIT':
        return <ArrowDownLeft className="w-4 h-4 text-green-500" />;
      case 'DEBIT':
        return <ArrowUpRight className="w-4 h-4 text-red-500" />;
      case 'REFUND':
        return <ArrowDownLeft className="w-4 h-4 text-green-500" />;
      default:
        return <RefreshCw className="w-4 h-4 text-muted-foreground" />;
    }
  };
  
  // Get status badge
  const getStatusBadge = (status: Transaction['status']) => {
    let variant: "default" | "secondary" | "destructive" | "outline" = "default";
    let icon = null;
    
    switch (status) {
      case 'PENDING':
        variant = "secondary";
        icon = <Hourglass className="w-3 h-3 mr-1" />;
        break;
      case 'COMPLETED':
        variant = "default";
        icon = null;
        break;
      case 'FAILED':
        variant = "destructive";
        icon = <Ban className="w-3 h-3 mr-1" />;
        break;
      case 'CANCELLED':
        variant = "outline";
        icon = <Ban className="w-3 h-3 mr-1" />;
        break;
    }
    
    return (
      <Badge variant={variant} className="text-xs flex items-center">
        {icon}
        {status === 'COMPLETED' ? 'تکمیل شده' : 
         status === 'PENDING' ? 'در حال پردازش' : 
         status === 'FAILED' ? 'ناموفق' : 
         'لغو شده'}
      </Badge>
    );
  };
  
  // Format amount with currency
  const formatAmount = (amount: number, currency: string) => {
    const isNegativeType = ['SELL', 'WITHDRAW', 'DEBIT', 'FEE'].includes(transactions.find(t => t.amount === amount)?.type || '');
    
    // Format based on currency
    let formattedAmount;
    if (currency === 'IRR' || currency === 'IRT') {
      // Convert rials to tomans if needed
      const inTomans = currency === 'IRR' ? amount / 10 : amount;
      formattedAmount = `${Math.abs(inTomans).toLocaleString()} تومان`;
    } else if (currency === 'XAU') {
      formattedAmount = `${Math.abs(amount).toFixed(6)} گرم طلا`;
    } else {
      formattedAmount = `${Math.abs(amount).toLocaleString()} ${currency}`;
    }
    
    return (
      <span className={isNegativeType ? "text-red-500" : "text-green-500"}>
        {isNegativeType ? '-' : '+'}{formattedAmount}
      </span>
    );
  };

  // Get transaction description 
  const getTransactionLabel = (transaction: Transaction) => {
    switch (transaction.type) {
      case 'BUY':
        return 'خرید طلا';
      case 'SELL':
        return 'فروش طلا';
      case 'DEPOSIT':
        return 'افزایش موجودی';
      case 'WITHDRAW':
        return 'برداشت وجه';
      case 'FEE':
        return 'کارمزد';
      case 'CREDIT':
        return 'افزایش اعتبار';
      case 'DEBIT':
        return 'کاهش اعتبار';
      case 'REFUND':
        return 'بازپرداخت';
      default:
        return transaction.description || 'تراکنش';
    }
  };
  
  // Format date to Persian style
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      
      // Use Persian date formatting if available or fallback to basic format
      return date.toLocaleDateString('fa-IR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      // Fallback to original string if any error
      return dateString;
    }
  };
  
  // If there's an error, show error message
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4 space-y-3">
        <p className="text-sm text-muted-foreground">{error}</p>
        <Button size="sm" onClick={handleRefresh}>تلاش مجدد</Button>
      </div>
    );
  }
  
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium">
          {widget.settings?.title || "تراکنش‌های اخیر"}
          {showRefresh && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-6 w-6 ml-2" 
              onClick={handleRefresh}
              disabled={isLoading || isRefreshing}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
          )}
        </h3>
        
        <div className="flex items-center space-x-1 rtl:space-x-reverse">
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6" 
            onClick={handlePrevPage}
            disabled={page <= 1 || isLoading}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          
          <span className="text-xs text-muted-foreground px-2">
            {page} / {totalPages}
          </span>
          
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6" 
            onClick={handleNextPage}
            disabled={page >= totalPages || isLoading}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {isLoading ? (
        // Loading skeleton
        Array.from({ length: pageSize }).map((_, index) => (
          <div key={index} className="flex items-center justify-between py-2 border-b border-border last:border-0">
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="space-y-1">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
            <Skeleton className="h-4 w-16" />
          </div>
        ))
      ) : transactions.length > 0 ? (
        // Transaction list
        transactions.map((transaction) => (
          <div key={transaction.id} className="flex justify-between items-start border-b border-border last:border-0 py-2">
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <div className="h-8 w-8 bg-muted rounded-full flex items-center justify-center">
                {getTransactionIcon(transaction.type)}
              </div>
              
              <div>
                <div className="text-sm font-medium">
                  {getTransactionLabel(transaction)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {formatDate(transaction.createdAt)}
                  {showStatus && transaction.status !== 'COMPLETED' && (
                    <span className="mr-2">{getStatusBadge(transaction.status)}</span>
                  )}
                </div>
              </div>
            </div>
            
            <div className="text-sm font-medium">
              {formatAmount(transaction.amount, transaction.currency)}
            </div>
          </div>
        ))
      ) : (
        // No transactions
        <div className="flex items-center justify-center py-6">
          <p className="text-sm text-muted-foreground">هیچ تراکنشی یافت نشد</p>
        </div>
      )}
      
      {/* Bottom pagination for more than 5 items */}
      {totalPages > 1 && transactions.length > 5 && (
        <div className="flex justify-center pt-2">
          <div className="flex items-center space-x-1 rtl:space-x-reverse">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handlePrevPage}
              disabled={page <= 1 || isLoading}
              className="h-7 px-2"
            >
              <ChevronRight className="h-4 w-4 mr-1" />
              قبلی
            </Button>
            
            <span className="text-xs text-muted-foreground px-2">
              {page} / {totalPages}
            </span>
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleNextPage}
              disabled={page >= totalPages || isLoading}
              className="h-7 px-2"
            >
              بعدی
              <ChevronLeft className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
} 