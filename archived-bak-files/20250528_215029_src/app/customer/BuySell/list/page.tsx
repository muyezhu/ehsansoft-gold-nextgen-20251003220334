"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, Search, Clock, AlertCircle, Filter, Download, ChevronDown, ChevronLeft, ChevronRight, TrendingUp, TrendingDown } from "lucide-react";
import { useSupabase } from "@/hooks/useSupabase";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

// Trade type
type Trade = {
  id: string;
  type: "buy" | "sell";
  amount: number; // Amount in grams
  price_per_gram: number; // Price per gram in IRT
  total_price: number; // Total price in IRT
  status: "pending" | "completed" | "cancelled" | "failed";
  created_at: string;
  updated_at: string;
  gold_type: "physical" | "digital";
};

export default function TradeHistoryPage() {
  const router = useRouter();
  const { supabase } = useSupabase();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Trades
  const [trades, setTrades] = useState<Trade[]>([]);
  
  // Filters
  const [filters, setFilters] = useState({
    status: "all",
    type: "all",
    goldType: "all",
    dateFrom: "",
    dateTo: "",
    search: ""
  });
  
  // Stats
  const [stats, setStats] = useState({
    totalBuy: 0,
    totalSell: 0,
    profitLoss: 0
  });
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;
  
  // UI states
  const [showFilters, setShowFilters] = useState(false);
  
  // Load trades
  useEffect(() => {
    async function loadTrades() {
      try {
        setIsLoading(true);
        
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          router.push('/account/login');
          return;
        }
        
        // Mock data for development
        const mockTrades: Trade[] = Array.from({ length: 25 }).map((_, index) => {
          const isBuy = index % 2 === 0;
          const amount = (Math.random() * 10 + 0.5).toFixed(3);
          const pricePerGram = Math.floor(Math.random() * 1000000) + 20000000;
          const totalPrice = parseFloat(amount) * pricePerGram;
          
          const statuses: Array<"pending" | "completed" | "cancelled" | "failed"> = ["completed", "completed", "completed", "cancelled", "failed"];
          const randomStatus = index === 0 ? "pending" : statuses[Math.floor(Math.random() * 4)];
          
          const daysAgo = index * 3;
          const date = new Date();
          date.setDate(date.getDate() - daysAgo);
          
          const goldTypes: Array<"physical" | "digital"> = ["digital", "digital", "digital", "physical"];
          
          return {
            id: `trade-${10000 + index}`,
            type: isBuy ? "buy" : "sell",
            amount: parseFloat(amount),
            price_per_gram: pricePerGram,
            total_price: totalPrice,
            status: randomStatus,
            created_at: date.toISOString(),
            updated_at: date.toISOString(),
            gold_type: goldTypes[Math.floor(Math.random() * goldTypes.length)]
          };
        });
        
        setTrades(mockTrades);
        setTotalPages(Math.ceil(mockTrades.length / itemsPerPage));
        
        // Calculate stats
        let totalBuy = 0;
        let totalSell = 0;
        
        mockTrades.forEach(trade => {
          if (trade.status === 'completed') {
            if (trade.type === 'buy') {
              totalBuy += trade.amount;
            } else {
              totalSell += trade.amount;
            }
          }
        });
        
        setStats({
          totalBuy,
          totalSell,
          profitLoss: (totalSell - totalBuy)
        });
        
      } catch (err) {
        console.error('Error loading trades:', err);
        setError('خطا در بارگذاری تاریخچه معاملات');
      } finally {
        setIsLoading(false);
      }
    }
    
    loadTrades();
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
      goldType: "all",
      dateFrom: "",
      dateTo: "",
      search: ""
    });
    setCurrentPage(1);
  };
  
  // Apply filters to trades
  const filteredTrades = trades.filter(trade => {
    // Filter by status
    if (filters.status !== "all" && trade.status !== filters.status) {
      return false;
    }
    
    // Filter by type
    if (filters.type !== "all" && trade.type !== filters.type) {
      return false;
    }
    
    // Filter by gold type
    if (filters.goldType !== "all" && trade.gold_type !== filters.goldType) {
      return false;
    }
    
    // Filter by date range
    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      const tradeDate = new Date(trade.created_at);
      if (tradeDate < fromDate) {
        return false;
      }
    }
    
    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      toDate.setHours(23, 59, 59, 999); // End of the day
      const tradeDate = new Date(trade.created_at);
      if (tradeDate > toDate) {
        return false;
      }
    }
    
    // Filter by search (ID)
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      return trade.id.toLowerCase().includes(searchLower);
    }
    
    return true;
  });
  
  // Paginate trades
  const paginatedTrades = filteredTrades.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  
  // Format amount with 3 decimal places
  const formatAmount = (amount: number): string => {
    return amount.toFixed(3) + ' گرم';
  };
  
  // Format amount to currency
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('fa-IR').format(Math.round(amount)) + ' تومان';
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
  
  // Get type badge
  const getTypeBadge = (type: string) => {
    return type === 'buy' 
      ? <span className="bg-green-50 text-green-600 text-xs rounded-full px-2 py-1 flex items-center">
          <TrendingDown className="h-3 w-3 ml-1" />
          خرید
        </span>
      : <span className="bg-red-50 text-red-600 text-xs rounded-full px-2 py-1 flex items-center">
          <TrendingUp className="h-3 w-3 ml-1" />
          فروش
        </span>;
  };
  
  // Export trades to CSV
  const exportToCSV = () => {
    if (filteredTrades.length === 0) return;
    
    const headers = [
      'شناسه',
      'نوع معامله',
      'مقدار (گرم)',
      'قیمت هر گرم',
      'قیمت کل',
      'وضعیت',
      'نوع طلا',
      'تاریخ'
    ];
    
    const csvRows = [
      headers.join(','),
      ...filteredTrades.map(trade => [
        trade.id,
        trade.type === 'buy' ? 'خرید' : 'فروش',
        trade.amount,
        trade.price_per_gram,
        trade.total_price,
        trade.status,
        trade.gold_type === 'physical' ? 'فیزیکی' : 'دیجیتال',
        new Date(trade.created_at).toLocaleDateString('fa-IR')
      ].join(','))
    ];
    
    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.join('\n');
    const encodedUri = encodeURI(csvContent);
    
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `trades_${new Date().toISOString().slice(0, 10)}.csv`);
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
              <h1 className="text-2xl font-bold text-dark-500">تاریخچه معاملات</h1>
              <Link href="/trading" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به صفحه معاملات
              </Link>
            </div>
            
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center mb-6">
                <AlertCircle className="h-5 w-5 ml-2" />
                {error}
              </div>
            )}
            
            {/* Stats */}
            {!isLoading && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-white rounded-2xl shadow-sm p-4">
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full bg-green-50 flex items-center justify-center ml-3">
                      <TrendingDown className="h-5 w-5 text-green-500" />
                    </div>
                    <div>
                      <p className="text-dark-400 text-sm">کل خرید</p>
                      <p className="font-bold text-lg text-dark-500">{stats.totalBuy.toFixed(3)} گرم</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white rounded-2xl shadow-sm p-4">
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full bg-red-50 flex items-center justify-center ml-3">
                      <TrendingUp className="h-5 w-5 text-red-500" />
                    </div>
                    <div>
                      <p className="text-dark-400 text-sm">کل فروش</p>
                      <p className="font-bold text-lg text-dark-500">{stats.totalSell.toFixed(3)} گرم</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white rounded-2xl shadow-sm p-4">
                  <div className="flex items-center">
                    <div className={`h-10 w-10 rounded-full ${stats.profitLoss >= 0 ? 'bg-green-50' : 'bg-red-50'} flex items-center justify-center ml-3`}>
                      {stats.profitLoss >= 0 
                        ? <TrendingUp className="h-5 w-5 text-green-500" />
                        : <TrendingDown className="h-5 w-5 text-red-500" />
                      }
                    </div>
                    <div>
                      <p className="text-dark-400 text-sm">موازنه</p>
                      <p className={`font-bold text-lg ${stats.profitLoss >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {stats.profitLoss > 0 ? '+' : ''}{stats.profitLoss.toFixed(3)} گرم
                      </p>
                    </div>
                  </div>
                </div>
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
                          placeholder="جستجو شناسه معامله..."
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
                        disabled={filteredTrades.length === 0}
                        className={`flex items-center rounded-xl py-2 px-4 ${
                          filteredTrades.length === 0
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'bg-primary/10 text-primary hover:bg-primary/20'
                        }`}
                      >
                        <Download className="h-5 w-5 ml-2" />
                        خروجی CSV
                      </button>
                      
                      {(filters.status !== "all" || filters.type !== "all" || filters.goldType !== "all" || filters.dateFrom || filters.dateTo || filters.search) && (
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
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-6 pt-4 border-t border-gray-100">
                      <div>
                        <label htmlFor="type" className="block text-dark-500 mb-2 text-sm">
                          نوع معامله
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
                            <option value="buy">خرید</option>
                            <option value="sell">فروش</option>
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
                        <label htmlFor="goldType" className="block text-dark-500 mb-2 text-sm">
                          نوع طلا
                        </label>
                        <div className="relative">
                          <select
                            id="goldType"
                            name="goldType"
                            value={filters.goldType}
                            onChange={handleFilterChange}
                            className="appearance-none bg-white w-full border border-gray-300 rounded-xl h-10 px-4 focus:outline-none"
                          >
                            <option value="all">همه</option>
                            <option value="digital">دیجیتال</option>
                            <option value="physical">فیزیکی</option>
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
                
                {/* Trades Table */}
                {filteredTrades.length === 0 ? (
                  <div className="bg-white rounded-2xl shadow-sm p-8 text-center">
                    <Clock className="w-12 h-12 mx-auto mb-4 text-primary/50" />
                    <h2 className="text-lg font-bold text-dark-500 mb-2">معامله‌ای یافت نشد</h2>
                    <p className="text-dark-300">
                      با معیارهای جستجوی فعلی هیچ معامله‌ای یافت نشد.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="bg-white rounded-2xl shadow-sm overflow-x-auto mb-6">
                      <table className="w-full min-w-[900px]">
                        <thead>
                          <tr className="border-b border-gray-100">
                            <th className="px-6 py-4 text-right text-sm font-medium text-dark-400">شناسه</th>
                            <th className="px-6 py-4 text-right text-sm font-medium text-dark-400">تاریخ</th>
                            <th className="px-6 py-4 text-right text-sm font-medium text-dark-400">نوع</th>
                            <th className="px-6 py-4 text-right text-sm font-medium text-dark-400">مقدار</th>
                            <th className="px-6 py-4 text-right text-sm font-medium text-dark-400">قیمت هر گرم</th>
                            <th className="px-6 py-4 text-right text-sm font-medium text-dark-400">قیمت کل</th>
                            <th className="px-6 py-4 text-right text-sm font-medium text-dark-400">وضعیت</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {paginatedTrades.map((trade) => (
                            <tr key={trade.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4 text-dark-500 align-middle">
                                <span className="font-mono">{trade.id}</span>
                              </td>
                              <td className="px-6 py-4 text-dark-500 align-middle">
                                {formatDate(trade.created_at)}
                              </td>
                              <td className="px-6 py-4 align-middle">
                                {getTypeBadge(trade.type)}
                              </td>
                              <td className="px-6 py-4 text-dark-500 align-middle font-medium">
                                {formatAmount(trade.amount)}
                                <div className="text-xs text-dark-300 mt-1">
                                  {trade.gold_type === 'physical' ? 'فیزیکی' : 'دیجیتال'}
                                </div>
                              </td>
                              <td className="px-6 py-4 text-dark-500 align-middle">
                                {formatCurrency(trade.price_per_gram)}
                              </td>
                              <td className="px-6 py-4 text-dark-500 align-middle">
                                <span className="font-medium">
                                  {formatCurrency(trade.total_price)}
                                </span>
                              </td>
                              <td className="px-6 py-4 align-middle">
                                {getStatusBadge(trade.status)}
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
