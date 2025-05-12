"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSupabase } from "../../../../../../hooks/useSupabase";
import { ArrowLeft, Loader2, Search, Clock, AlertCircle, Filter, Download, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import Navbar from "../../../../../../components/Navbar";
import Sidebar from "../../../../../../components/Sidebar";

// Transaction type
type Transaction = {
  id: string;
  amount: number;
  fee: number;
  net_amount: number;
  status: "pending" | "completed" | "failed" | "cancelled";
  type: "withdrawal" | "deposit";
  payment_method: string;
  reference_id: string;
  description: string;
  created_at: string;
  updated_at: string;
  destination?: string;
};

export default function WithdrawalHistoryPage() {
  const router = useRouter();
  const { supabase } = useSupabase();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Transactions
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  // Filters
  const [filters, setFilters] = useState({
    status: "all",
    type: "all",
    dateFrom: "",
    dateTo: "",
    search: ""
  });
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;
  
  // UI states
  const [showFilters, setShowFilters] = useState(false);
  
  // Load transactions
  useEffect(() => {
    async function loadTransactions() {
      try {
        setIsLoading(true);
        
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          router.push('/account/login');
          return;
        }
        
        // Mock data for development
        const mockTransactions: Transaction[] = Array.from({ length: 28 }).map((_, index) => {
          const isWithdrawal = index % 3 !== 0;
          const amount = isWithdrawal ? Math.floor(Math.random() * 5000000) + 500000 : Math.floor(Math.random() * 10000000) + 1000000;
          const fee = isWithdrawal ? Math.floor(amount * 0.01) : 0;
          
          const statuses: Array<"pending" | "completed" | "failed" | "cancelled"> = ["pending", "completed", "failed", "cancelled"];
          const randomStatus = statuses[Math.floor(Math.random() * (index === 0 ? 1 : statuses.length))]; // Make sure first one is pending
          
          const daysAgo = index * 2;
          const date = new Date();
          date.setDate(date.getDate() - daysAgo);
          
          return {
            id: `trx-${1000 + index}`,
            amount,
            fee,
            net_amount: amount - fee,
            status: randomStatus,
            type: isWithdrawal ? "withdrawal" : "deposit",
            payment_method: isWithdrawal ? "bank_transfer" : (index % 2 === 0 ? "online_payment" : "bank_transfer"),
            reference_id: `REF${100000 + index}`,
            description: isWithdrawal ? "برداشت وجه به حساب بانکی" : "واریز وجه به کیف پول",
            created_at: date.toISOString(),
            updated_at: date.toISOString(),
            destination: isWithdrawal ? "IR000000000000000000000" + index : undefined
          };
        });
        
        setTransactions(mockTransactions);
        setTotalPages(Math.ceil(mockTransactions.length / itemsPerPage));
      } catch (err) {
        console.error('Error loading transactions:', err);
        setError('خطا در بارگذاری تراکنش‌ها');
      } finally {
        setIsLoading(false);
      }
    }
    
    loadTransactions();
  }, [supabase, router]);
  
  // Handle filter change
  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
    setCurrentPage(1); // Reset to first page when filters change
  };
  
  // Reset filters
  const handleResetFilters = () => {
    setFilters({
      status: "all",
      type: "all",
      dateFrom: "",
      dateTo: "",
      search: ""
    });
    setCurrentPage(1);
  };
  
  // Apply filters to transactions
  const filteredTransactions = transactions.filter(transaction => {
    // Filter by status
    if (filters.status !== "all" && transaction.status !== filters.status) {
      return false;
    }
    
    // Filter by type
    if (filters.type !== "all" && transaction.type !== filters.type) {
      return false;
    }
    
    // Filter by date range
    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      const transactionDate = new Date(transaction.created_at);
      if (transactionDate < fromDate) {
        return false;
      }
    }
    
    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      toDate.setHours(23, 59, 59, 999); // End of the day
      const transactionDate = new Date(transaction.created_at);
      if (transactionDate > toDate) {
        return false;
      }
    }
    
    // Filter by search (reference ID or description)
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      return (
        transaction.reference_id.toLowerCase().includes(searchLower) ||
        transaction.description.toLowerCase().includes(searchLower)
      );
    }
    
    return true;
  });
  
  // Paginate transactions
  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  
  // Format amount to currency
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('fa-IR').format(amount) + ' تومان';
  };
  
  // Format date to readable string
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };
  
  // Get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="bg-yellow-50 text-yellow-600 text-xs rounded-full px-2 py-1">در انتظار</span>;
      case 'completed':
        return <span className="bg-green-50 text-green-600 text-xs rounded-full px-2 py-1">انجام شده</span>;
      case 'failed':
        return <span className="bg-red-50 text-red-600 text-xs rounded-full px-2 py-1">ناموفق</span>;
      case 'cancelled':
        return <span className="bg-gray-50 text-gray-600 text-xs rounded-full px-2 py-1">لغو شده</span>;
      default:
        return <span className="bg-gray-50 text-gray-600 text-xs rounded-full px-2 py-1">نامشخص</span>;
    }
  };
  
  // Export transactions to CSV
  const exportToCSV = () => {
    if (filteredTransactions.length === 0) return;
    
    const headers = [
      'شناسه',
      'نوع تراکنش',
      'مبلغ',
      'کارمزد',
      'مبلغ خالص',
      'وضعیت',
      'روش پرداخت',
      'شناسه مرجع',
      'توضیحات',
      'تاریخ'
    ];
    
    const csvRows = [
      headers.join(','),
      ...filteredTransactions.map(trx => [
        trx.id,
        trx.type === 'withdrawal' ? 'برداشت' : 'واریز',
        trx.amount,
        trx.fee,
        trx.net_amount,
        trx.status,
        trx.payment_method === 'bank_transfer' ? 'انتقال بانکی' : 'پرداخت آنلاین',
        trx.reference_id,
        trx.description,
        new Date(trx.created_at).toLocaleDateString('fa-IR')
      ].join(','))
    ];
    
    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.join('\n');
    const encodedUri = encodeURI(csvContent);
    
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `transactions_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-dark-500">تاریخچه تراکنش‌ها</h1>
              <Link href="/customer/withdraw" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به برداشت
              </Link>
            </div>
            
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center mb-6">
                <AlertCircle className="h-5 w-5 ml-2" />
                {error}
              </div>
            )}
            
            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <>
                {/* Filters */}
                <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
                    <div className="flex flex-col md:flex-row md:items-center gap-4">
                      <div className="relative flex-1 md:max-w-xs">
                        <input
                          type="text"
                          name="search"
                          value={filters.search}
                          onChange={handleFilterChange}
                          placeholder="جستجو شناسه یا توضیحات..."
                          className="bg-white w-full border border-gray-300 rounded-xl h-12 px-10 focus:outline-none"
                        />
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <Search className="h-5 w-5 text-dark-300" />
                        </div>
                      </div>
                      
                      <button
                        onClick={() => setShowFilters(!showFilters)}
                        className="flex items-center border border-gray-300 rounded-xl py-2 px-4 text-dark-500"
                      >
                        <Filter className="h-5 w-5 ml-2" />
                        فیلترها
                        <ChevronDown className={`h-4 w-4 mr-2 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <button
                        onClick={exportToCSV}
                        disabled={filteredTransactions.length === 0}
                        className={`flex items-center rounded-xl py-2 px-4 ${
                          filteredTransactions.length === 0
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'bg-primary/10 text-primary hover:bg-primary/20'
                        }`}
                      >
                        <Download className="h-5 w-5 ml-2" />
                        خروجی CSV
                      </button>
                      
                      {(filters.status !== "all" || filters.type !== "all" || filters.dateFrom || filters.dateTo || filters.search) && (
                        <button
                          onClick={handleResetFilters}
                          className="text-dark-400 hover:text-dark-600 underline text-sm"
                        >
                          حذف فیلترها
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {showFilters && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-4 border-t border-gray-100">
                      <div>
                        <label htmlFor="type" className="block text-dark-500 mb-2 text-sm">
                          نوع تراکنش
                        </label>
                        <div className="relative">
                          <select
                            id="type"
                            name="type"
                            value={filters.type}
                            onChange={handleFilterChange}
                            className="appearance-none bg-white w-full border border-gray-300 rounded-xl h-10 px-4 focus:outline-none"
                          >
                            <option value="all">همه</option>
                            <option value="withdrawal">برداشت</option>
                            <option value="deposit">واریز</option>
                          </select>
                          <div className="absolute left-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
                            <ChevronDown className="h-4 w-4 text-dark-400" />
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <label htmlFor="status" className="block text-dark-500 mb-2 text-sm">
                          وضعیت
                        </label>
                        <div className="relative">
                          <select
                            id="status"
                            name="status"
                            value={filters.status}
                            onChange={handleFilterChange}
                            className="appearance-none bg-white w-full border border-gray-300 rounded-xl h-10 px-4 focus:outline-none"
                          >
                            <option value="all">همه</option>
                            <option value="pending">در انتظار</option>
                            <option value="completed">انجام شده</option>
                            <option value="failed">ناموفق</option>
                            <option value="cancelled">لغو شده</option>
                          </select>
                          <div className="absolute left-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
                            <ChevronDown className="h-4 w-4 text-dark-400" />
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <label htmlFor="dateFrom" className="block text-dark-500 mb-2 text-sm">
                          از تاریخ
                        </label>
                        <input
                          type="date"
                          id="dateFrom"
                          name="dateFrom"
                          value={filters.dateFrom}
                          onChange={handleFilterChange}
                          className="bg-white w-full border border-gray-300 rounded-xl h-10 px-4 focus:outline-none"
                        />
                      </div>
                      
                      <div>
                        <label htmlFor="dateTo" className="block text-dark-500 mb-2 text-sm">
                          تا تاریخ
                        </label>
                        <input
                          type="date"
                          id="dateTo"
                          name="dateTo"
                          value={filters.dateTo}
                          onChange={handleFilterChange}
                          className="bg-white w-full border border-gray-300 rounded-xl h-10 px-4 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Transactions Table */}
                {filteredTransactions.length === 0 ? (
                  <div className="bg-white rounded-2xl shadow-sm p-8 text-center">
                    <Clock className="w-12 h-12 mx-auto mb-4 text-primary/50" />
                    <h2 className="text-lg font-bold text-dark-500 mb-2">تراکنشی یافت نشد</h2>
                    <p className="text-dark-300">
                      با معیارهای جستجوی فعلی هیچ تراکنشی یافت نشد.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="bg-white rounded-2xl shadow-sm overflow-x-auto mb-6">
                      <table className="w-full min-w-[800px]">
                        <thead>
                          <tr className="border-b border-gray-100">
                            <th className="px-6 py-4 text-right text-sm font-medium text-dark-400">شناسه</th>
                            <th className="px-6 py-4 text-right text-sm font-medium text-dark-400">تاریخ</th>
                            <th className="px-6 py-4 text-right text-sm font-medium text-dark-400">نوع</th>
                            <th className="px-6 py-4 text-right text-sm font-medium text-dark-400">مبلغ</th>
                            <th className="px-6 py-4 text-right text-sm font-medium text-dark-400">وضعیت</th>
                            <th className="px-6 py-4 text-right text-sm font-medium text-dark-400">روش پرداخت</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {paginatedTransactions.map((transaction) => (
                            <tr key={transaction.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4 text-dark-500 align-middle">
                                <span className="font-mono">{transaction.reference_id}</span>
                              </td>
                              <td className="px-6 py-4 text-dark-500 align-middle">
                                {formatDate(transaction.created_at)}
                              </td>
                              <td className="px-6 py-4 align-middle">
                                <span className={`px-2 py-1 rounded-full text-xs ${
                                  transaction.type === 'withdrawal' 
                                    ? 'bg-red-50 text-red-600' 
                                    : 'bg-green-50 text-green-600'
                                }`}>
                                  {transaction.type === 'withdrawal' ? 'برداشت' : 'واریز'}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-dark-500 align-middle">
                                <div className="font-medium">
                                  {formatCurrency(transaction.net_amount)}
                                </div>
                                {transaction.fee > 0 && (
                                  <div className="text-xs text-dark-300 mt-1">
                                    کارمزد: {formatCurrency(transaction.fee)}
                                  </div>
                                )}
                              </td>
                              <td className="px-6 py-4 align-middle">
                                {getStatusBadge(transaction.status)}
                              </td>
                              <td className="px-6 py-4 text-dark-500 align-middle">
                                {transaction.payment_method === 'bank_transfer' ? 'انتقال بانکی' : 'پرداخت آنلاین'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    
                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div className="flex justify-center items-center space-x-2 space-x-reverse">
                        <button
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          className={`p-2 rounded-full ${
                            currentPage === 1 
                              ? 'text-gray-300 cursor-not-allowed' 
                              : 'text-dark-500 hover:bg-gray-100'
                          }`}
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                        
                        <div className="flex items-center space-x-1 space-x-reverse">
                          {Array.from({ length: totalPages }, (_, i) => i + 1)
                            .filter(page => {
                              // Show first page, last page, current page, and pages around current
                              return (
                                page === 1 ||
                                page === totalPages ||
                                Math.abs(page - currentPage) <= 1
                              );
                            })
                            .map((page, index, array) => {
                              // Add ellipsis
                              const showEllipsis = index > 0 && array[index - 1] !== page - 1;
                              
                              return (
                                <div key={page} className="flex items-center">
                                  {showEllipsis && (
                                    <span className="mx-1 text-dark-300">...</span>
                                  )}
                                  <button
                                    onClick={() => setCurrentPage(page)}
                                    className={`h-8 w-8 flex items-center justify-center rounded-full ${
                                      currentPage === page
                                        ? 'bg-primary text-white'
                                        : 'text-dark-500 hover:bg-gray-100'
                                    }`}
                                  >
                                    {page}
                                  </button>
                                </div>
                              );
                            })}
                        </div>
                        
                        <button
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          className={`p-2 rounded-full ${
                            currentPage === totalPages 
                              ? 'text-gray-300 cursor-not-allowed' 
                              : 'text-dark-500 hover:bg-gray-100'
                          }`}
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
