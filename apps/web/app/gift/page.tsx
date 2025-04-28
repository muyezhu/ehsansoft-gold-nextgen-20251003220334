"use client";

import { useState } from "react";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { Gift, CreditCard, Copy, Check, AlertCircle, Loader2 } from "lucide-react";

export default function GiftPage() {
  const [activeTab, setActiveTab] = useState<"buy" | "redeem">("buy");
  const [formData, setFormData] = useState({
    amount: "",
    recipientName: "",
    recipientPhone: "",
    message: "",
  });
  const [redeemCode, setRedeemCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error", text: string } | null>(null);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleBuySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Validate
    if (parseFloat(formData.amount) < 100000) {
      setMessage({ type: "error", text: "حداقل مبلغ کارت هدیه 100,000 تومان است." });
      setIsSubmitting(false);
      return;
    }
    
    // Simulate API call
    setTimeout(() => {
      setIsSubmitting(false);
      setMessage({ type: "success", text: "کارت هدیه با موفقیت ایجاد شد و لینک آن به گیرنده ارسال شد." });
      setFormData({
        amount: "",
        recipientName: "",
        recipientPhone: "",
        message: "",
      });
      
      // Clear success message after 3 seconds
      setTimeout(() => setMessage(null), 3000);
    }, 1000);
  };
  
  const handleRedeemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Validate
    if (redeemCode.trim().length < 8) {
      setMessage({ type: "error", text: "کد هدیه باید حداقل 8 کاراکتر باشد." });
      setIsSubmitting(false);
      return;
    }
    
    // Simulate API call
    setTimeout(() => {
      if (redeemCode === "GIFT1234") {
        setMessage({ type: "success", text: "کارت هدیه با موفقیت اعمال شد. 500,000 تومان به کیف پول شما اضافه شد." });
        setRedeemCode("");
      } else {
        setMessage({ type: "error", text: "کد هدیه نامعتبر است یا قبلاً استفاده شده است." });
      }
      
      setIsSubmitting(false);
      
      // Clear success message after 3 seconds
      setTimeout(() => setMessage(null), 3000);
    }, 1000);
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">کارت هدیه</h1>
            
            {message && (
              <div className={`p-4 rounded-lg mb-6 flex items-center ${message.type === "success" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                {message.type === "success" ? (
                  <Check className="w-5 h-5 ml-2 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 ml-2 flex-shrink-0" />
                )}
                <span>{message.text}</span>
              </div>
            )}
            
            <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-8">
              {/* Tabs */}
              <div className="flex border-b border-gray-200">
                <button
                  className={`flex-1 py-3 px-4 text-center font-medium text-sm transition ${activeTab === "buy" ? "text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-700"}`}
                  onClick={() => setActiveTab("buy")}
                >
                  خرید کارت هدیه
                </button>
                <button
                  className={`flex-1 py-3 px-4 text-center font-medium text-sm transition ${activeTab === "redeem" ? "text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-700"}`}
                  onClick={() => setActiveTab("redeem")}
                >
                  استفاده از کارت هدیه
                </button>
              </div>
              
              {/* Buy Gift Card Form */}
              {activeTab === "buy" && (
                <div className="p-6">
                  <div className="mb-6 bg-blue-50 p-4 rounded-lg text-blue-700 flex items-start">
                    <Gift className="w-5 h-5 text-blue-600 ml-3 flex-shrink-0 mt-0.5" />
                    <p className="text-sm">
                      با خرید کارت هدیه ملی گلد، می‌توانید هدیه‌ای ارزشمند و ماندگار برای عزیزان خود تهیه کنید. کارت هدیه به صورت لینک از طریق پیامک برای گیرنده ارسال می‌شود.
                    </p>
                  </div>
                  
                  <form onSubmit={handleBuySubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div>
                        <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                          مبلغ (تومان) <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          id="amount"
                          name="amount"
                          required
                          value={formData.amount}
                          onChange={handleInputChange}
                          placeholder="مثلا: 500,000"
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                        <p className="mt-1 text-xs text-gray-500">حداقل مبلغ: 100,000 تومان</p>
                      </div>
                      
                      <div>
                        <label htmlFor="recipientName" className="block text-sm font-medium text-gray-700 mb-1">
                          نام گیرنده <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          id="recipientName"
                          name="recipientName"
                          required
                          value={formData.recipientName}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                      </div>
                      
                      <div>
                        <label htmlFor="recipientPhone" className="block text-sm font-medium text-gray-700 mb-1">
                          شماره موبایل گیرنده <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="tel"
                          id="recipientPhone"
                          name="recipientPhone"
                          required
                          dir="ltr"
                          placeholder="09xxxxxxxxx"
                          value={formData.recipientPhone}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                      </div>
                      
                      <div className="md:col-span-2">
                        <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
                          پیام (اختیاری)
                        </label>
                        <textarea
                          id="message"
                          name="message"
                          rows={3}
                          placeholder="پیام دلخواه خود را برای گیرنده بنویسید..."
                          value={formData.message}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        ></textarea>
                      </div>
                    </div>
                    
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-primary text-white rounded-lg px-6 py-3 font-medium flex items-center justify-center disabled:bg-gray-400"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="ml-2 w-5 h-5 animate-spin" />
                            در حال ثبت...
                          </>
                        ) : (
                          <>
                            <Gift className="ml-2 w-5 h-5" />
                            خرید کارت هدیه
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}
              
              {/* Redeem Gift Card Form */}
              {activeTab === "redeem" && (
                <div className="p-6">
                  <div className="mb-6 bg-green-50 p-4 rounded-lg text-green-700 flex items-start">
                    <CreditCard className="w-5 h-5 text-green-600 ml-3 flex-shrink-0 mt-0.5" />
                    <p className="text-sm">
                      کد هدیه دریافتی خود را در کادر زیر وارد کنید. مبلغ کارت هدیه به کیف پول ریالی شما افزوده خواهد شد.
                    </p>
                  </div>
                  
                  <form onSubmit={handleRedeemSubmit}>
                    <div className="mb-6">
                      <label htmlFor="giftCode" className="block text-sm font-medium text-gray-700 mb-1">
                        کد هدیه <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="giftCode"
                        required
                        dir="ltr"
                        placeholder="مثلا: GIFT1234"
                        value={redeemCode}
                        onChange={(e) => setRedeemCode(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                      />
                      <p className="mt-1 text-xs text-gray-500">کد هدیه را بدون فاصله و با حروف بزرگ وارد کنید</p>
                    </div>
                    
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-primary text-white rounded-lg px-6 py-3 font-medium flex items-center justify-center disabled:bg-gray-400"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="ml-2 w-5 h-5 animate-spin" />
                            در حال بررسی...
                          </>
                        ) : (
                          <>
                            <Check className="ml-2 w-5 h-5" />
                            اعمال کد هدیه
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 