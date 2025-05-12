"use client";

import React, { useState, useEffect, useMemo, memo, useCallback } from 'react';
import { Search, ChevronUp, ChevronDown, Filter, ArrowDown, ArrowUp } from 'lucide-react';
import { formatMoney, formatWeight } from '../../../../lib/utils';
import { useAuth } from "../../../../hooks/useAuth";

export interface Transaction {
  id: string;
  type: "buy" | "sell";
  amount: number;
  weight: number;
  price: number;
  date: string;
  status: "completed" | "pending" | "failed";
}

interface TransactionHistoryProps {
  initialTransactions: Transaction[];
  className?: string;
}

// Memoized transaction row component
const TransactionRow = memo(({ transaction, getStatusColor, getStatusText }: { 
  transaction: Transaction, 
  getStatusColor: (status: Transaction['status']) => string,
  getStatusText: (status: Transaction['status']) => string
}) => {
  return (
    <tr className="border-b hover:bg-gray-50">
      <td className="px-4 py-3">
        <div className="flex items-center">
          {transaction.type === "buy" ? (
            <div className="flex items-center text-green-600">
              <ArrowDown className="h-4 w-4 ml-1" />
              <span>خرید</span>
            </div>
          ) : (
            <div className="flex items-center text-red-600">
              <ArrowUp className="h-4 w-4 ml-1" />
              <span>فروش</span>
            </div>
          )}
        </div>
      </td>
      <td className="px-4 py-3 text-sm">{transaction.date}</td>
      <td className="px-4 py-3 text-sm">{formatWeight(transaction.weight)}</td>
      <td className="px-4 py-3 text-sm">{formatMoney(transaction.amount)}</td>
      <td className="px-4 py-3">
        <span className={`text-sm ${getStatusColor(transaction.status)}`}>
          {getStatusText(transaction.status)}
        </span>
      </td>
    </tr>
  );
});

// Memoized table header component
const TableHeader = memo(({ 
  sortField, 
  sortDirection, 
  onSortClick 
}: { 
  sortField: "date" | "amount" | "weight", 
  sortDirection: "asc" | "desc",
  onSortClick: (field: "date" | "amount" | "weight") => void
}) => {
  return (
    <thead>
      <tr className="border-b">
        <th className="px-4 py-2 text-right text-sm font-medium text-gray-500">نوع</th>
        <th 
          className="px-4 py-2 text-right text-sm font-medium text-gray-500 cursor-pointer"
          onClick={() => onSortClick("date")}
        >
          <div className="flex items-center">
            <span>تاریخ</span>
            {sortField === "date" && (
              sortDirection === "asc" ? 
                <ChevronUp className="h-4 w-4 ml-1" /> : 
                <ChevronDown className="h-4 w-4 ml-1" />
            )}
          </div>
        </th>
        <th 
          className="px-4 py-2 text-right text-sm font-medium text-gray-500 cursor-pointer"
          onClick={() => onSortClick("weight")}
        >
          <div className="flex items-center">
            <span>وزن</span>
            {sortField === "weight" && (
              sortDirection === "asc" ? 
                <ChevronUp className="h-4 w-4 ml-1" /> : 
                <ChevronDown className="h-4 w-4 ml-1" />
            )}
          </div>
        </th>
        <th 
          className="px-4 py-2 text-right text-sm font-medium text-gray-500 cursor-pointer"
          onClick={() => onSortClick("amount")}
        >
          <div className="flex items-center">
            <span>مبلغ</span>
            {sortField === "amount" && (
              sortDirection === "asc" ? 
                <ChevronUp className="h-4 w-4 ml-1" /> : 
                <ChevronDown className="h-4 w-4 ml-1" />
            )}
          </div>
        </th>
        <th className="px-4 py-2 text-right text-sm font-medium text-gray-500">وضعیت</th>
      </tr>
    </thead>
  );
});

function TransactionHistory({ 
  initialTransactions,
  className = ''
}: TransactionHistoryProps) {
  const { getToken } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [filter, setFilter] = useState<"all" | "buy" | "sell">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<"date" | "amount" | "weight">("date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  
  // Pagination settings
  const itemsPerPage = 5;
  
  // Mock API fetch (would be replaced with real API call)
  const fetchTransactions = useCallback(async () => {
    try {
      setIsLoading(true);
      // In a real implementation, would fetch from API with filter params
      // const token = await getToken();
      // const response = await axios.get(`${API_BASE_URL}/transactions/gold`, {
      //   params: { filter, search: searchQuery, sort: sortField, direction: sortDirection, page: currentPage },
      //   headers: { Authorization: `Bearer ${token}` }
      // });
      // setTransactions(response.data.transactions);
      
      // For demo purposes, use initialTransactions and filter/sort client-side
      setTimeout(() => {
        setIsLoading(false);
      }, 500);
    } catch (err) {
      console.error("Error fetching transactions:", err);
      setIsLoading(false);
    }
  }, [filter, searchQuery, sortField, sortDirection, currentPage, getToken]);
  
  // Handle filtering, sorting, and pagination
  const filteredAndSortedTransactions = useMemo(() => {
    // Filter by type
    let filtered = [...initialTransactions];
    if (filter !== "all") {
      filtered = filtered.filter(t => t.type === filter);
    }
    
    // Filter by search query (search in ID or date)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(t => 
        t.id.toLowerCase().includes(query) || 
        t.date.toLowerCase().includes(query)
      );
    }
    
    // Sort by selected field and direction
    filtered.sort((a, b) => {
      let comparison = 0;
      
      if (sortField === "date") {
        // Assuming date is in format YYYY/MM/DD
        const dateA = new Date(a.date.replace(/(\d+)\/(\d+)\/(\d+)/, "20$1-$2-$3"));
        const dateB = new Date(b.date.replace(/(\d+)\/(\d+)\/(\d+)/, "20$1-$2-$3"));
        comparison = dateA.getTime() - dateB.getTime();
      } else if (sortField === "amount") {
        comparison = a.amount - b.amount;
      } else if (sortField === "weight") {
        comparison = a.weight - b.weight;
      }
      
      return sortDirection === "asc" ? comparison : -comparison;
    });
    
    return filtered;
  }, [initialTransactions, filter, searchQuery, sortField, sortDirection]);
  
  // Get current page of transactions
  const currentTransactions = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAndSortedTransactions.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedTransactions, currentPage, itemsPerPage]);
  
  // Total pages
  const totalPages = useMemo(() => Math.ceil(filteredAndSortedTransactions.length / itemsPerPage), 
    [filteredAndSortedTransactions.length, itemsPerPage]);
  
  // Handle field sorting click
  const handleSortClick = useCallback((field: "date" | "amount" | "weight") => {
    if (sortField === field) {
      // Toggle direction if same field
      setSortDirection(prev => prev === "asc" ? "desc" : "asc");
    } else {
      // Set new field and default to descending
      setSortField(field);
      setSortDirection("desc");
    }
  }, [sortField]);
  
  // Handle filtering changes
  useEffect(() => {
    setCurrentPage(1); // Reset to first page when filter changes
    fetchTransactions();
  }, [filter, searchQuery, sortField, sortDirection, fetchTransactions]);
  
  // Get status color based on transaction status
  const getStatusColor = useCallback((status: Transaction['status']) => {
    switch (status) {
      case "completed": return "text-green-600";
      case "pending": return "text-amber-600";
      case "failed": return "text-red-600";
      default: return "text-gray-600";
    }
  }, []);
  
  // Get translated status text
  const getStatusText = useCallback((status: Transaction['status']) => {
    switch (status) {
      case "completed": return "تکمیل شده";
      case "pending": return "در انتظار";
      case "failed": return "ناموفق";
      default: return status;
    }
  }, []);
  
  // Handle page changes
  const goToPrevPage = useCallback(() => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  }, []);
  
  const goToNextPage = useCallback(() => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  }, [totalPages]);

  // Handle filter changes
  const handleFilterChange = useCallback((newFilter: "all" | "buy" | "sell") => {
    setFilter(newFilter);
  }, []);
  
  // Handle search input change
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  }, []);
  
  return (
    <div className={`bg-white border border-gray-200 rounded-lg p-4 ${className}`}>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
        {/* Search input */}
        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="جستجو در تراکنش‌ها..."
            value={searchQuery}
            onChange={handleSearchChange}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
        </div>
        
        {/* Filter buttons */}
        <div className="flex items-center space-x-2 space-x-reverse">
          <span className="text-sm text-gray-500">فیلتر:</span>
          <button
            onClick={() => handleFilterChange("all")}
            className={`px-3 py-1 text-sm rounded-md ${
              filter === "all" ? "bg-primary text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            همه
          </button>
          <button
            onClick={() => handleFilterChange("buy")}
            className={`px-3 py-1 text-sm rounded-md ${
              filter === "buy" ? "bg-green-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            خرید
          </button>
          <button
            onClick={() => handleFilterChange("sell")}
            className={`px-3 py-1 text-sm rounded-md ${
              filter === "sell" ? "bg-red-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            فروش
          </button>
        </div>
      </div>
      
      {isLoading ? (
        <div className="text-center py-8">
          <p className="text-gray-500">در حال بارگذاری تراکنش‌ها...</p>
        </div>
      ) : filteredAndSortedTransactions.length === 0 ? (
        <div className="text-center py-8 border rounded-lg">
          <p className="text-gray-500">هیچ تراکنشی یافت نشد.</p>
        </div>
      ) : (
        <>
          {/* Transactions table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <TableHeader 
                sortField={sortField} 
                sortDirection={sortDirection} 
                onSortClick={handleSortClick} 
              />
              <tbody>
                {currentTransactions.map((transaction) => (
                  <TransactionRow 
                    key={transaction.id} 
                    transaction={transaction}
                    getStatusColor={getStatusColor}
                    getStatusText={getStatusText}
                  />
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center mt-4">
              <div className="text-sm text-gray-500">
                نمایش {(currentPage - 1) * itemsPerPage + 1} تا {Math.min(currentPage * itemsPerPage, filteredAndSortedTransactions.length)} از {filteredAndSortedTransactions.length} تراکنش
              </div>
              <div className="flex space-x-2 space-x-reverse">
                <button
                  onClick={goToPrevPage}
                  disabled={currentPage === 1}
                  className="px-3 py-1 text-sm rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  قبلی
                </button>
                <button
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 text-sm rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  بعدی
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default memo(TransactionHistory); 