"use client";

import { useState } from "react";
import { Navbar } from "../../../components/Navbar";
import { Sidebar } from "../../../components/Sidebar";
import { Plus, Copy, CreditCard, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { useSupabase } from "../../../hooks/useSupabase";
import { useNotifications } from "../../../components/Notification";
import { copyToClipboard } from "../../../lib/utils";

export default function IncreaseInventoryPage() {
  const { user, uploadFile } = useSupabase();
  const { addNotification } = useNotifications();
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"direct" | "transfer">("direct");
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [receiptImage, setReceiptImage] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Mock bank cards
  const bankCards = [
    { id: "1", bank: "ملت", cardNumber: "6104-3378-4412-8876", name: "فرهاد احمدی" },
    { id: "2", bank: "سامان", cardNumber: "6219-8610-3452-5590", name: "فرهاد احمدی" },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    
    try {
      if (paymentMethod === "direct") {
        // In a real implementation, redirect to a payment gateway
        addNotification({
          type: 'info',
          title: 'هدایت به درگاه پرداخت',
          message: 'در یک پیاده‌سازی واقعی، کاربر به درگاه بانکی هدایت می‌شد.',
          duration: 5000
        });
        
        // Simulate successful transaction
        setTimeout(() => {
          addNotification({
            type: 'success',
            title: 'پرداخت موفق',
            message: 'مبلغ مورد نظر با موفقیت به کیف پول شما افزوده شد.',
            duration: 5000
          });
          
          setIsSubmitting(false);
          setAmount("");
          setPaymentMethod("direct");
        }, 1000);
        
      } else if (paymentMethod === "transfer") {
        if (!selectedCard) {
          throw new Error("لطفاً یک کارت بانکی را انتخاب کنید");
        }
        
        if (!receiptImage) {
          throw new Error("لطفاً تصویر رسید پرداخت را آپلود کنید");
        }
        
        // Upload receipt image first
        const uploadResult = await uploadFile(receiptImage);
        
        // Create transaction with receipt URL
        const response = await fetch('/api/transactions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            type: 'deposit',
            amount: parseFloat(amount.replace(/,/g, '')),
            description: `افزایش موجودی با انتقال به کارت ${selectedCard}`,
            status: 'pending', // Requires admin confirmation
            payment_method: 'transfer',
            receipt_url: uploadResult.fileUrl
          }),
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'خطا در ثبت تراکنش');
        }
        
        addNotification({
          type: 'success',
          title: 'درخواست ثبت شد',
          message: 'درخواست افزایش موجودی شما با موفقیت ثبت شد و پس از تایید به کیف پول شما افزوده خواهد شد.',
          duration: 5000
        });
        
        // Reset form
        setAmount("");
        setPaymentMethod("direct");
        setSelectedCard(null);
        setReceiptImage(null);
      }
    } catch (err: any) {
      console.error('Error in handleSubmit:', err);
      setError(err.message || 'خطا در ثبت درخواست افزایش موجودی');
      
      addNotification({
        type: 'error',
        title: 'خطا',
        message: err.message || 'خطا در ثبت درخواست افزایش موجودی',
        duration: 8000
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setReceiptImage(e.target.files[0]);
    }
  };

  const handleCopyCardNumber = (cardNumber: string) => {
    const plainNumber = cardNumber.replace(/-/g, '');
    copyToClipboard(plainNumber).then((success) => {
      if (success) {
        addNotification({
          type: 'info',
          title: 'کپی شد',
          message: 'شماره کارت با موفقیت کپی شد.',
          duration: 3000
        });
      } else {
        addNotification({
          type: 'error',
          title: 'خطا',
          message: 'کپی شماره کارت با مشکل مواجه شد.',
          duration: 3000
        });
      }
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">افزایش موجودی کیف پول</h1>
            
            <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-4 md:p-6 bg-white/45">
              {/* Error Message */}
              {error && (
                <div className="bg-red-100 border border-red-300 rounded-xl p-4 mb-6 flex items-center">
                  <AlertCircle className="text-red-500 w-6 h-6 ml-3" />
                  <div>
                    <p className="font-bold text-dark-500">خطا</p>
                    <p className="text-dark-300 text-sm">{error}</p>
                  </div>
                </div>
              )}
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Side - Form */}
                <div className="lg:col-span-2">
                  <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
                    <div>
                      <label htmlFor="amount" className="block text-dark-500 mb-2">مبلغ افزایش موجودی (تومان)</label>
                      <input
                        type="text"
                        id="amount"
                        className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                        placeholder="مبلغ را وارد کنید"
                        value={amount}
                        onChange={(e) => {
                          // Format number with commas
                          const value = e.target.value.replace(/[^\d]/g, '');
                          setAmount(value.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
                        }}
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-dark-500 mb-2">روش پرداخت</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div
                          className={`border-2 ${paymentMethod === "direct" ? 'border-success/30 bg-success/10' : 'border-gray-200'} rounded-xl p-4 flex items-center cursor-pointer`}
                          onClick={() => setPaymentMethod("direct")}
                        >
                          <input
                            type="radio"
                            id="payment-direct"
                            name="paymentMethod"
                            className="w-4 h-4 accent-primary ml-3"
                            checked={paymentMethod === "direct"}
                            onChange={() => setPaymentMethod("direct")}
                          />
                          <label htmlFor="payment-direct" className="cursor-pointer">
                            <p className="font-bold text-dark-500">پرداخت مستقیم</p>
                            <p className="text-dark-300 text-sm">پرداخت آنلاین از طریق درگاه بانکی</p>
                          </label>
                        </div>
                        
                        <div
                          className={`border-2 ${paymentMethod === "transfer" ? 'border-success/30 bg-success/10' : 'border-gray-200'} rounded-xl p-4 flex items-center cursor-pointer`}
                          onClick={() => setPaymentMethod("transfer")}
                        >
                          <input
                            type="radio"
                            id="payment-transfer"
                            name="paymentMethod"
                            className="w-4 h-4 accent-primary ml-3"
                            checked={paymentMethod === "transfer"}
                            onChange={() => setPaymentMethod("transfer")}
                          />
                          <label htmlFor="payment-transfer" className="cursor-pointer">
                            <p className="font-bold text-dark-500">انتقال کارت به کارت</p>
                            <p className="text-dark-300 text-sm">واریز به کارت و ارسال تصویر رسید</p>
                          </label>
                        </div>
                      </div>
                    </div>
                    
                    {paymentMethod === "transfer" && (
                      <>
                        <div>
                          <label className="block text-dark-500 mb-2">انتخاب کارت بانکی برای واریز</label>
                          <div className="space-y-3">
                            {bankCards.map((card) => (
                              <div
                                key={card.id}
                                className={`border ${selectedCard === card.id ? 'border-success' : 'border-gray-200'} rounded-xl p-4 flex justify-between items-center cursor-pointer`}
                                onClick={() => setSelectedCard(card.id)}
                              >
                                <div className="flex items-center">
                                  <input
                                    type="radio"
                                    id={`card-${card.id}`}
                                    name="selectedCard"
                                    className="w-4 h-4 accent-primary ml-3"
                                    checked={selectedCard === card.id}
                                    onChange={() => setSelectedCard(card.id)}
                                  />
                                  <div>
                                    <p className="font-bold text-dark-500">{card.bank}</p>
                                    <p className="text-dark-300 text-sm dir-ltr text-right">{card.cardNumber}</p>
                                    <p className="text-dark-300 text-sm">{card.name}</p>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCopyCardNumber(card.cardNumber);
                                  }}
                                  className="bg-gray-100 p-2 rounded-lg"
                                >
                                  <Copy className="w-5 h-5 text-dark-400" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                        
                        <div>
                          <label htmlFor="receipt" className="block text-dark-500 mb-2">تصویر رسید پرداخت</label>
                          <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center">
                            {receiptImage ? (
                              <div className="flex flex-col items-center">
                                <p className="text-dark-500">{receiptImage.name}</p>
                                <button
                                  type="button"
                                  onClick={() => setReceiptImage(null)}
                                  className="mt-2 text-danger hover:underline"
                                >
                                  حذف تصویر
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-3">
                                  <Plus className="w-6 h-6 text-success" />
                                </div>
                                <p className="text-dark-500 mb-2">تصویر رسید پرداخت را آپلود کنید</p>
                                <p className="text-dark-300 text-sm mb-4">فرمت‌های مجاز: JPG، PNG، PDF</p>
                                <label htmlFor="file-upload" className="bg-primary text-white px-4 py-2 rounded-lg cursor-pointer">
                                  انتخاب فایل
                                </label>
                                <input
                                  id="file-upload"
                                  type="file"
                                  accept="image/jpeg,image/png,application/pdf"
                                  className="hidden"
                                  onChange={handleFileChange}
                                />
                              </>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                    
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex items-center justify-center bg-primary text-white rounded-xl py-3 px-6 w-full font-bold shadow-[0px_2px_6px_0px_#0000001A] hover:bg-primary/90 transition-colors disabled:opacity-70"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                          در حال پردازش...
                        </>
                      ) : (
                        <>
                          <Plus className="w-5 h-5 ml-2" />
                          افزایش موجودی
                        </>
                      )}
                    </button>
                  </form>
                </div>
                
                {/* Right Side - Info */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6 h-fit">
                  <h2 className="text-lg font-bold text-dark-500 mb-4">نکات مهم</h2>
                  <ul className="space-y-3 text-dark-400">
                    <li className="flex">
                      <div className="ml-2 mt-0.5">•</div>
                      <div>پس از واریز وجه، تصویر رسید خود را آپلود کنید.</div>
                    </li>
                    <li className="flex">
                      <div className="ml-2 mt-0.5">•</div>
                      <div>افزایش موجودی با کارت به کارت نیاز به تایید داشته و معمولاً یک روز کاری زمان می‌برد.</div>
                    </li>
                    <li className="flex">
                      <div className="ml-2 mt-0.5">•</div>
                      <div>درصورت بروز هرگونه مشکل با پشتیبانی تماس بگیرید.</div>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 