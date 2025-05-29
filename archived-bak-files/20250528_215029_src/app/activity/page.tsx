"use client";

import { useState } from "react";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { AlertCircle, ArrowDown, ArrowUp, Calendar, Download, Filter, Search } from "lucide-react";

export default function ActivityReportPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState({
    from: "",
    to: ""
  });
  const [showFilters, setShowFilters] = useState(false);
  
  // Mock transaction data with more entries for history page
  const transactions = [
    { id: 1, type: "buy", amount: "0.25", goldPrice: 7250000, date: "1402/12/15", status: "completed", description: "خرید طلا از کیف پول" },
    { id: 2, type: "sell", amount: "0.1", goldPrice: 7240000, date: "1402/12/10", status: "completed", description: "فروش طلا به کیف پول" },
    { id: 3, type: "buy", amount: "0.5", goldPrice: 7200000, date: "1402/12/05", status: "completed", description: "خرید طلا از کیف پول" },
    { id: 4, type: "deposit", amount: "1,500,000", goldPrice: 0, date: "1402/12/01", status: "completed", description: "افزایش موجودی از درگاه بانک ملت" },
    { id: 5, type: "withdraw", amount: "500,000", goldPrice: 0, date: "1402/11/25", status: "processing", description: "برداشت وجه به حساب بانک ملت" },
    { id: 6, type: "buy", amount: "0.15", goldPrice: 7150000, date: "1402/11/20", status: "completed", description: "خرید طلا از کیف پول" },
    { id: 7, type: "deposit", amount: "2,000,000", goldPrice: 0, date: "1402/11/15", status: "completed", description: "افزایش موجودی از درگاه بانک سامان" },
    { id: 8, type: "sell", amount: "0.2", goldPrice: 7100000, date: "1402/11/10", status: "completed", description: "فروش طلا به کیف پول" },
    { id: 9, type: "withdraw", amount: "1,000,000", goldPrice: 0, date: "1402/11/05", status: "completed", description: "برداشت وجه به حساب بانک ملت" },
    { id: 10, type: "delivery", amount: "0.5", goldPrice: 7050000, date: "1402/11/01", status: "completed", description: "درخواست تحویل فیزیکی طلا" },
    { id: 11, type: "buy", amount: "0.3", goldPrice: 7000000, date: "1402/10/25", status: "completed", description: "خرید طلا از کیف پول" },
    { id: 12, type: "deposit", amount: "3,000,000", goldPrice: 0, date: "1402/10/20", status: "completed", description: "افزایش موجودی از درگاه بانک ملی" },
  ];
  
  // Format number to Persian currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fa-IR').format(amount) + " تومان";
  };
  
  // Filter transactions based on search and filters
  const filteredTransactions = transactions.filter(transaction => {
    // Search filter
    const searchFields = [
      transaction.description,
      transaction.amount,
      transaction.date,
      getTransactionTypeText(transaction.type)
    ];
    
    const matchesSearch = searchTerm === "" || 
      searchFields.some(field => 
        field.toLowerCase().includes(searchTerm.toLowerCase())
      );
    
    // Type filter
    const matchesType = filterType === null || transaction.type === filterType;
    
    // Date filter (simplified for demo)
    const matchesDate = true; // In a real implementation, would compare dates
    
    return matchesSearch && matchesType && matchesDate;
  });
  
  // Download report as CSV
  const downloadReport = () => {
    alert("در یک پیاده‌سازی واقعی، این گزارش به عنوان یک فایل CSV دانلود می‌شد.");
  };
  
  return (
    <>
      <Navbar />
      <div className="flex">
        <Sidebar />
        <div className="flex-1 mr-[280px] p-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
              <h1 className="text-3xl font-bold text-dark-500">گزارش فعالیت</h1>
              <div className="mt-4 md:mt-0">
                <button 
                  className="bg-primary text-white px-4 py-2 rounded-xl flex items-center"
                  onClick={downloadReport}
                >
                  <Download className="w-4 h-4 ml-2" />
                  دانلود گزارش
                </button>
              </div>
            </div>
            
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm mb-8">
              {/* Search and Filter Bar */}
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <Search className="w-5 h-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    className="bg-gray-50 border border-gray-300 text-dark-500 text-sm rounded-xl block w-full pr-10 py-3 focus:outline-none"
                    placeholder="جستجوی تراکنش..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <button 
                  className={`flex items-center px-4 py-3 rounded-xl border ${showFilters ? 'bg-primary/10 border-primary' : 'bg-gray-50 border-gray-300'}`}
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <Filter className={`w-5 h-5 ml-2 ${showFilters ? 'text-primary' : 'text-gray-400'}`} />
                  فیلترها
                </button>
              </div>
              
              {/* Filters Panel */}
              {showFilters && (
                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-dark-500 mb-2">نوع تراکنش</label>
                      <select 
                        className="bg-white border border-gray-300 text-dark-500 text-sm rounded-xl block w-full p-3 focus:outline-none"
                        value={filterType || ""}
                        onChange={(e) => setFilterType(e.target.value === "" ? null : e.target.value)}
                      >
                        <option value="">همه تراکنش‌ها</option>
                        <option value="buy">خرید طلا</option>
                        <option value="sell">فروش طلا</option>
                        <option value="deposit">افزایش موجودی</option>
                        <option value="withdraw">برداشت وجه</option>
                        <option value="delivery">تحویل فیزیکی</option>
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-dark-500 mb-2">از تاریخ</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                          <Calendar className="w-5 h-5 text-gray-400" />
                        </div>
                        <input
                          type="text"
                          className="bg-white border border-gray-300 text-dark-500 text-sm rounded-xl block w-full pr-10 p-3 focus:outline-none"
                          placeholder="1402/10/01"
                          value={dateRange.from}
                          onChange={(e) => setDateRange({...dateRange, from: e.target.value})}
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-dark-500 mb-2">تا تاریخ</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                          <Calendar className="w-5 h-5 text-gray-400" />
                        </div>
                        <input
                          type="text"
                          className="bg-white border border-gray-300 text-dark-500 text-sm rounded-xl block w-full pr-10 p-3 focus:outline-none"
                          placeholder="1402/12/29"
                          value={dateRange.to}
                          onChange={(e) => setDateRange({...dateRange, to: e.target.value})}
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-end mt-4">
                    <button 
                      className="bg-gray-200 text-dark-500 px-4 py-2 rounded-xl ml-2"
                      onClick={() => {
                        setFilterType(null);
                        setDateRange({ from: "", to: "" });
                      }}
                    >
                      پاک کردن فیلترها
                    </button>
                    <button className="bg-primary text-white px-4 py-2 rounded-xl">
                      اعمال فیلترها
                    </button>
                  </div>
                </div>
              )}
              
              {/* Transactions Table */}
              {filteredTransactions.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px]">
                    <thead>
                      <tr className="border-b border-gray-100">
                        <th className="text-right text-dark-300 font-medium py-3 pr-4">نوع تراکنش</th>
                        <th className="text-right text-dark-300 font-medium py-3">مقدار</th>
                        <th className="text-right text-dark-300 font-medium py-3">قیمت</th>
                        <th className="text-right text-dark-300 font-medium py-3">تاریخ</th>
                        <th className="text-right text-dark-300 font-medium py-3">توضیحات</th>
                        <th className="text-right text-dark-300 font-medium py-3 pl-4">وضعیت</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTransactions.map((transaction) => (
                        <tr key={transaction.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                          <td className="py-4 pr-4">
                            <div className="flex items-center">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 ${getTransactionColor(transaction.type).bgColor}`}>
                                {getTransactionIcon(transaction.type)}
                              </div>
                              <span className="font-medium text-dark-500">{getTransactionTypeText(transaction.type)}</span>
                            </div>
                          </td>
                          <td className="py-4 font-medium">
                            {transaction.type === "buy" || transaction.type === "sell" || transaction.type === "delivery"
                              ? `${transaction.amount} گرم` 
                              : `${transaction.amount} تومان`}
                          </td>
                          <td className="py-4">
                            {transaction.goldPrice > 0 
                              ? formatCurrency(transaction.goldPrice) 
                              : "-"}
                          </td>
                          <td className="py-4">{transaction.date}</td>
                          <td className="py-4 text-dark-300 text-sm max-w-xs truncate" title={transaction.description}>
                            {transaction.description}
                          </td>
                          <td className="py-4 pl-4">
                            <span className={`px-3 py-1 rounded-full text-xs ${
                              transaction.status === "completed" 
                                ? "bg-success/10 text-success" 
                                : "bg-warning/10 text-warning"
                            }`}>
                              {transaction.status === "completed" ? "تکمیل شده" : "در حال پردازش"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-primary/5 border border-primary/20 rounded-xl p-6 text-center">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <AlertCircle className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-lg font-bold text-dark-500 mb-2">تراکنشی یافت نشد</h3>
                  <p className="text-dark-300">
                    با تغییر فیلترهای جستجو یا حذف آن‌ها می‌توانید نتایج بیشتری مشاهده کنید.
                  </p>
                </div>
              )}
              
              {/* Pagination */}
              {filteredTransactions.length > 0 && (
                <div className="flex justify-between items-center mt-6">
                  <div className="text-dark-300 text-sm">
                    نمایش {filteredTransactions.length} از {transactions.length} تراکنش
                  </div>
                  <div className="flex items-center">
                    <button className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-300 ml-2">
                      <span className="text-dark-500">1</span>
                    </button>
                    <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 ml-2">
                      <span className="text-dark-300">2</span>
                    </button>
                    <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100">
                      <span className="text-dark-300">3</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
            
            {/* FAQ Section */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <h2 className="text-xl font-bold text-dark-500 mb-6">سوالات متداول</h2>
              
              <div className="space-y-4">
                <div className="border border-gray-100 rounded-xl p-4">
                  <h3 className="font-bold text-dark-500 mb-2">چرا بعضی از تراکنش‌های من در حال پردازش هستند؟</h3>
                  <p className="text-dark-300 text-sm">
                    تراکنش‌هایی مانند برداشت وجه یا تحویل فیزیکی طلا نیازمند تایید کارشناسان ما هستند و معمولاً طی 24 ساعت کاری انجام می‌شوند.
                  </p>
                </div>
                
                <div className="border border-gray-100 rounded-xl p-4">
                  <h3 className="font-bold text-dark-500 mb-2">آیا می‌توانم گزارش تراکنش‌های خود را دانلود کنم؟</h3>
                  <p className="text-dark-300 text-sm">
                    بله، با کلیک بر روی دکمه "دانلود گزارش" می‌توانید گزارش کاملی از تراکنش‌های خود را به صورت فایل اکسل دریافت کنید.
                  </p>
                </div>
                
                <div className="border border-gray-100 rounded-xl p-4">
                  <h3 className="font-bold text-dark-500 mb-2">برای مشاهده جزئیات بیشتر یک تراکنش چه کار کنم؟</h3>
                  <p className="text-dark-300 text-sm">
                    در نسخه‌های آینده امکان مشاهده جزئیات کامل هر تراکنش با کلیک بر روی آن فراهم خواهد شد.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// Helper functions for transaction display
function getTransactionTypeText(type: string) {
  switch (type) {
    case "buy": return "خرید طلا";
    case "sell": return "فروش طلا";
    case "deposit": return "افزایش موجودی";
    case "withdraw": return "برداشت وجه";
    case "delivery": return "تحویل فیزیکی";
    default: return "";
  }
}

function getTransactionIcon(type: string) {
  switch (type) {
    case "buy":
      return <ArrowDown className="w-4 h-4 text-success" />;
    case "sell":
      return <ArrowUp className="w-4 h-4 text-danger" />;
    case "deposit":
      return <ArrowDown className="w-4 h-4 text-success" />;
    case "withdraw":
      return <ArrowUp className="w-4 h-4 text-warning" />;
    case "delivery":
      return <ArrowDown className="w-4 h-4 text-primary" />;
    default:
      return null;
  }
}

function getTransactionColor(type: string) {
  switch (type) {
    case "buy":
      return { bgColor: "bg-success/10", textColor: "text-success" };
    case "sell":
      return { bgColor: "bg-danger/10", textColor: "text-danger" };
    case "deposit":
      return { bgColor: "bg-success/10", textColor: "text-success" };
    case "withdraw":
      return { bgColor: "bg-warning/10", textColor: "text-warning" };
    case "delivery":
      return { bgColor: "bg-primary/10", textColor: "text-primary" };
    default:
      return { bgColor: "bg-gray-100", textColor: "text-gray-500" };
  }
} 