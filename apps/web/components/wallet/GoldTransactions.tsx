import React from 'react';
import { ArrowUp, ArrowDown, Package } from 'lucide-react';
import { formatNumber } from '@/lib/utils';

interface Transaction {
  id: string;
  type: string;
  amount: number;
  created_at: string;
  status: string;
  tracking_code?: string;
}

interface GoldTransactionsProps {
  transactions: Transaction[];
}

export function GoldTransactions({ transactions }: GoldTransactionsProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 md:p-6">
      <h2 className="font-bold text-dark-500 text-base sm:text-lg mb-3 md:mb-4">تاریخچه تراکنش‌ها</h2>
      
      {transactions.length === 0 ? (
        <div className="text-center py-8 text-gray-500 text-sm sm:text-base">
          تاکنون تراکنشی انجام نشده است
        </div>
      ) : (
        <div className="space-y-3 sm:space-y-4">
          {transactions.map((tx) => (
            <div key={tx.id} className="border border-gray-100 rounded-lg p-3 sm:p-4 flex flex-col sm:flex-row sm:justify-between">
              <div className="mb-2 sm:mb-0">
                <div className="flex items-center">
                  {tx.type === "buy" ? (
                    <ArrowUp className="w-3 h-3 sm:w-4 sm:h-4 text-green-500 ml-1 sm:ml-2" />
                  ) : tx.type === "sell" ? (
                    <ArrowDown className="w-3 h-3 sm:w-4 sm:h-4 text-red-500 ml-1 sm:ml-2" />
                  ) : (
                    <Package className="w-3 h-3 sm:w-4 sm:h-4 text-primary ml-1 sm:ml-2" />
                  )}
                  <span className="font-medium text-sm sm:text-base">
                    {tx.type === "buy" 
                      ? "خرید" 
                      : tx.type === "sell" 
                        ? "فروش" 
                        : "تحویل"}
                  </span>
                </div>
                <div className="text-gray-500 text-xs sm:text-sm mt-1">
                  {formatDate(tx.created_at)}
                </div>
                {tx.tracking_code && (
                  <div className="text-gray-500 text-xs mt-1">
                    کد رهگیری: {tx.tracking_code}
                  </div>
                )}
              </div>
              <div className="flex flex-row justify-between sm:flex-col sm:text-left">
                <div className={`font-medium sm:font-bold ${tx.type === "buy" ? "text-green-600" : "text-red-600"} text-sm sm:text-base`}>
                  {tx.type === "buy" ? "+" : "-"} {formatNumber(tx.amount)} گرم
                </div>
                <div className="text-xs text-gray-500 mt-0 sm:mt-1 text-left">
                  وضعیت: {tx.status === "completed" 
                    ? "تکمیل شده" 
                    : tx.status === "pending" 
                      ? "در انتظار تایید" 
                      : tx.status}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
} 