"use client";

import { useState } from "react";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { Calendar, Clock, DollarSign, TrendingUp, AlertCircle, ArrowLeftRight, Loader2 } from "lucide-react";

export default function TimeBuyPage() {
  const [formData, setFormData] = useState({
    amount: "",
    interval: "daily",
    duration: "1",
    startDate: "",
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      setSuccess(true);
      
      // Reset success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);
    }, 1000);
  };
  
  const calculateTotalAmount = () => {
    const amount = parseFloat(formData.amount) || 0;
    const duration = parseInt(formData.duration) || 1;
    let multiplier = 1;
    
    switch (formData.interval) {
      case "daily":
        multiplier = duration * 30; // assuming 30 days per month
        break;
      case "weekly":
        multiplier = duration * 4; // assuming 4 weeks per month
        break;
      case "monthly":
        multiplier = duration;
        break;
    }
    
    return amount * multiplier;
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">خرید زمان‌بندی شده طلا</h1>
            
            <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-8">
              <div className="bg-yellow-50 border-b border-yellow-100 p-4">
                <div className="flex items-start">
                  <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 ml-3 flex-shrink-0" />
                  <div>
                    <h3 className="font-medium text-yellow-800">مزایای خرید زمان‌بندی شده</h3>
                    <p className="text-yellow-700 mt-1 text-sm">
                      با خرید زمان‌بندی شده (DCA)، می‌توانید به طور منظم و خودکار مبلغ مشخصی را در بازه‌های زمانی مشخص به طلا تبدیل کنید. این روش به شما کمک می‌کند تا با کاهش تاثیر نوسانات قیمت، میانگین قیمت خرید بهتری داشته باشید.
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="p-6">
                <form onSubmit={handleSubmit}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div>
                      <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                        مبلغ هر خرید (تومان) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          id="amount"
                          name="amount"
                          required
                          value={formData.amount}
                          onChange={handleChange}
                          placeholder="مثلا: 1,000,000"
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                        <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      </div>
                    </div>
                    
                    <div>
                      <label htmlFor="interval" className="block text-sm font-medium text-gray-700 mb-1">
                        بازه زمانی <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <select
                          id="interval"
                          name="interval"
                          required
                          value={formData.interval}
                          onChange={handleChange}
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        >
                          <option value="daily">روزانه</option>
                          <option value="weekly">هفتگی</option>
                          <option value="monthly">ماهانه</option>
                        </select>
                        <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      </div>
                    </div>
                    
                    <div>
                      <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-1">
                        مدت (ماه) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <select
                          id="duration"
                          name="duration"
                          required
                          value={formData.duration}
                          onChange={handleChange}
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        >
                          <option value="1">1 ماه</option>
                          <option value="3">3 ماه</option>
                          <option value="6">6 ماه</option>
                          <option value="12">12 ماه</option>
                        </select>
                        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      </div>
                    </div>
                    
                    <div>
                      <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 mb-1">
                        تاریخ شروع <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        id="startDate"
                        name="startDate"
                        required
                        value={formData.startDate}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                      />
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 p-4 rounded-lg mb-6">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700">مجموع مبلغ:</span>
                      <span className="font-medium">{calculateTotalAmount().toLocaleString()} تومان</span>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-gray-700">تعداد خریدها:</span>
                      <span className="font-medium">
                        {formData.interval === "daily" ? parseInt(formData.duration) * 30 : 
                         formData.interval === "weekly" ? parseInt(formData.duration) * 4 : 
                         parseInt(formData.duration)} بار
                      </span>
                    </div>
                  </div>
                  
                  {success && (
                    <div className="bg-green-100 text-green-700 p-4 rounded-lg mb-6">
                      خرید زمان‌بندی شده شما با موفقیت ثبت شد. می‌توانید روند خریدها را در بخش «تراکنش‌ها» پیگیری کنید.
                    </div>
                  )}
                  
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="bg-primary text-white rounded-lg px-6 py-3 font-medium flex items-center justify-center disabled:bg-gray-400"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="ml-2 w-5 h-5 animate-spin" />
                          در حال ثبت...
                        </>
                      ) : (
                        <>
                          <ArrowLeftRight className="ml-2 w-5 h-5" />
                          ثبت خرید زمان‌بندی
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 