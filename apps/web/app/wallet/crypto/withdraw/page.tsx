"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Copy, AlertCircle, Check } from "lucide-react";

// Type definition for crypto assets
type CryptoAsset = {
  value: string;
  label: string;
  balance: number;
  minWithdraw: number;
  fee: number;
};

// Crypto asset types for the dropdown
const cryptoAssets: CryptoAsset[] = [
  { value: "BTC", label: "Bitcoin (BTC)", balance: 0.05, minWithdraw: 0.001, fee: 0.0001 },
  { value: "ETH", label: "Ethereum (ETH)", balance: 1.2, minWithdraw: 0.01, fee: 0.002 },
  { value: "USDT", label: "Tether (USDT)", balance: 500, minWithdraw: 20, fee: 2 }
];

// Format a number as currency with thousands separators
function formatNumber(value: number): string {
  if (value === null || value === undefined) {
    return '0';
  }
  
  // For Persian/Farsi formatting
  return value.toLocaleString('fa-IR');
}

export default function CryptoWithdrawalPage() {
  // Form state - ensure it's always defined with a default value
  const [selectedAsset, setSelectedAsset] = useState<CryptoAsset>(cryptoAssets[0]);
  const [amount, setAmount] = useState("");
  const [address, setAddress] = useState("");
  const [memo, setMemo] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  
  // Handle asset selection change
  const handleAssetChange = (value: string) => {
    const asset = cryptoAssets.find(a => a.value === value);
    if (asset) {
      setSelectedAsset(asset);
    }
  };
  
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Reset errors
    setErrors({});
    
    // Validate form
    const newErrors: Record<string, string> = {};
    
    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount)) {
      newErrors.amount = "لطفا مقدار معتبر وارد کنید";
    } else if (numAmount < selectedAsset.minWithdraw) {
      newErrors.amount = `حداقل مقدار برداشت ${selectedAsset.minWithdraw} ${selectedAsset.value} است`;
    } else if (numAmount > selectedAsset.balance) {
      newErrors.amount = "موجودی کافی نیست";
    }
    
    if (!address.trim()) {
      newErrors.address = "آدرس کیف پول الزامی است";
    } else if (address.length < 26 || address.length > 42) {
      newErrors.address = "آدرس کیف پول نامعتبر است";
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    // Simulate API call
    setIsSubmitting(true);
    
    try {
      // In a real app, you would call an API here
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Show success state
      setShowSuccess(true);
      
      // Reset form
      setAmount("");
      setAddress("");
      setMemo("");
      
    } catch (error) {
      console.error("Error submitting withdrawal:", error);
      setErrors({ submit: "خطا در ثبت درخواست. لطفا دوباره تلاش کنید." });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Calculate amount after fee
  const calculateAmountAfterFee = () => {
    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount)) return 0;
    return Math.max(0, numAmount - selectedAsset.fee);
  };
  
  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <Link 
          href="/wallet/crypto" 
          className="inline-flex items-center text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4 ml-1" />
          بازگشت به کیف پول
        </Link>
      </div>
      
      <h1 className="text-2xl font-bold text-dark-500 mb-6">برداشت ارز دیجیتال</h1>
      
      {showSuccess ? (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-success/10 text-success mx-auto flex items-center justify-center mb-4">
              <Check className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-dark-500 mb-2">درخواست برداشت با موفقیت ثبت شد</h2>
            <p className="text-gray-600 mb-6">
              درخواست برداشت شما ثبت شد و در اسرع وقت پردازش خواهد شد.
              <br />
              می‌توانید وضعیت برداشت را در بخش تراکنش‌ها پیگیری کنید.
            </p>
            <div className="flex justify-center space-x-4 space-x-reverse">
              <Link
                href="/wallet/crypto"
                className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium"
              >
                بازگشت به کیف پول
              </Link>
              <button
                onClick={() => setShowSuccess(false)}
                className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium"
              >
                ثبت برداشت جدید
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <form onSubmit={handleSubmit}>
            {/* Asset Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">انتخاب ارز</label>
              <select
                value={selectedAsset.value}
                onChange={(e) => handleAssetChange(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition"
              >
                {cryptoAssets.map((asset) => (
                  <option key={asset.value} value={asset.value}>
                    {asset.label} - موجودی: {asset.balance}
                  </option>
                ))}
              </select>
            </div>
            
            {/* Amount */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">مقدار</label>
              <div className="relative">
                <input
                  type="text"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={`حداقل ${selectedAsset.minWithdraw} ${selectedAsset.value}`}
                  className={`w-full p-3 pr-4 pl-20 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition ${
                    errors.amount ? "border-red-500" : "border-gray-300"
                  }`}
                />
                <span className="absolute left-4 top-0 h-full flex items-center text-gray-500">
                  {selectedAsset.value}
                </span>
              </div>
              {errors.amount && (
                <p className="mt-1 text-sm text-red-600">{errors.amount}</p>
              )}
              
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-gray-500">
                  موجودی: {selectedAsset.balance} {selectedAsset.value}
                </span>
                <button
                  type="button"
                  onClick={() => setAmount(selectedAsset.balance.toString())}
                  className="text-primary hover:underline"
                >
                  حداکثر
                </button>
              </div>
            </div>
            
            {/* Network Info */}
            <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-100">
              <div className="flex items-start">
                <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 ml-2 flex-shrink-0" />
                <div className="text-sm text-blue-800">
                  <p className="font-medium mb-1">شبکه انتقال: {selectedAsset.value === 'USDT' ? 'Tron (TRC20)' : selectedAsset.value === 'ETH' ? 'Ethereum (ERC20)' : 'Bitcoin'}</p>
                  <p>کارمزد انتقال: {selectedAsset.fee} {selectedAsset.value}</p>
                  <p>مقدار دریافتی: {calculateAmountAfterFee()} {selectedAsset.value}</p>
                </div>
              </div>
            </div>
            
            {/* Withdrawal Address */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">آدرس کیف پول مقصد</label>
              <div className="relative">
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={`آدرس ${selectedAsset.value} خود را وارد کنید`}
                  className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition ${
                    errors.address ? "border-red-500" : "border-gray-300"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.readText().then(text => {
                      setAddress(text);
                    });
                  }}
                  className="absolute left-3 top-0 h-full flex items-center text-gray-500 hover:text-primary"
                >
                  <Copy className="w-5 h-5" />
                </button>
              </div>
              {errors.address && (
                <p className="mt-1 text-sm text-red-600">{errors.address}</p>
              )}
            </div>
            
            {/* Memo/Tag (Optional for some coins) */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                تگ / ممو (اختیاری)
              </label>
              <input
                type="text"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="اگر شبکه نیاز به تگ دارد وارد کنید"
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition"
              />
              <p className="mt-1 text-sm text-gray-500">
                برای برخی آدرس‌ها مانند صرافی‌ها نیاز به وارد کردن تگ است
              </p>
            </div>
            
            {/* Submit Button */}
            <div className="mb-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-primary text-white rounded-lg font-medium transition hover:bg-primary/90 disabled:opacity-50"
              >
                {isSubmitting ? "در حال پردازش..." : "تایید و ادامه"}
              </button>
            </div>
            
            {errors.submit && (
              <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600">
                {errors.submit}
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
} 