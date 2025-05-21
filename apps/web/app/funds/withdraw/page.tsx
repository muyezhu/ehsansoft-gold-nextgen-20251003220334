"use client";

import { useState } from "react";
import { Navbar } from "../../../components/Navbar";
import { Sidebar } from "../../../components/Sidebar";
import { AlertCircle, CheckCircle, CreditCard, Plus, Trash2 } from "lucide-react";

export default function WithdrawInventoryPage() {
  const [amount, setAmount] = useState("");
  const [selectedBankAccount, setSelectedBankAccount] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  
  // Mock bank accounts
  const bankAccounts = [
    { id: "1", bank: "ملت", accountNumber: "۶۱۰۴۳۳۷۸۴۴۱۲۸۸۷۶", sheba: "IR4598000000000123456789" },
    { id: "2", bank: "سامان", accountNumber: "۶۲۱۹۸۶۱۰۳۴۵۲۵۵۹۰", sheba: "IR2398000000000765432100" },
  ];
  
  // Mock wallet balance
  const walletBalance = 5850000;
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real implementation, this would send the data to Supabase
    setTimeout(() => {
      setShowSuccess(true);
      // Reset form
      setTimeout(() => {
        setShowSuccess(false);
        setAmount("");
        setSelectedBankAccount(null);
      }, 3000);
    }, 1000);
  };
  
  // Format number to Persian currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fa-IR').format(amount) + " تومان";
  };
  
  // Calculate fee (0.5% of amount)
  const calculateFee = () => {
    const amountNum = parseInt(amount.replace(/,/g, '')) || 0;
    return Math.ceil(amountNum * 0.005);
  };
  
  // Calculate final amount
  const calculateFinalAmount = () => {
    const amountNum = parseInt(amount.replace(/,/g, '')) || 0;
    return amountNum - calculateFee();
  };
  
  return (
    <>
      <Navbar />
      <div className="flex">
        <Sidebar />
        <div className="flex-1 mr-[280px] p-6">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">برداشت وجه از کیف پول</h1>
            
            <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-4 md:p-6 bg-white/45">
              {/* Success Message */}
              {showSuccess && (
                <div className="bg-success/10 border border-success/25 rounded-xl p-4 mb-6 flex items-center">
                  <CheckCircle className="text-success w-6 h-6 ml-3" />
                  <div>
                    <p className="font-bold text-dark-500">درخواست برداشت وجه با موفقیت ثبت شد</p>
                    <p className="text-dark-300 text-sm">درخواست شما در حال بررسی است و طی 24 ساعت کاری به حساب شما واریز خواهد شد.</p>
                  </div>
                </div>
              )}
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Side - Form */}
                <div className="lg:col-span-2">
                  <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
                    {/* Wallet Balance */}
                    <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex justify-between items-center">
                      <div>
                        <p className="text-dark-300 text-sm mb-1">موجودی کیف پول شما</p>
                        <p className="text-dark-500 font-bold text-xl">{formatCurrency(walletBalance)}</p>
                      </div>
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <CreditCard className="w-6 h-6 text-primary" />
                      </div>
                    </div>
                    
                    {/* Amount */}
                    <div>
                      <label htmlFor="amount" className="block text-dark-500 mb-2">مبلغ برداشت (تومان)</label>
                      <input
                        type="text"
                        id="amount"
                        className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                        placeholder="مبلغ را وارد کنید"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        required
                      />
                      {parseInt(amount.replace(/,/g, '') || "0") > walletBalance && (
                        <p className="text-danger text-sm mt-1">مبلغ وارد شده بیشتر از موجودی حساب شما است.</p>
                      )}
                    </div>
                    
                    {/* Bank Accounts */}
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="block text-dark-500">انتخاب حساب بانکی</label>
                        <button
                          type="button"
                          className="text-primary text-sm flex items-center"
                          onClick={() => alert("این قابلیت در نسخه بعدی اضافه خواهد شد")}
                        >
                          <Plus className="w-4 h-4 ml-1" />
                          افزودن حساب جدید
                        </button>
                      </div>
                      
                      <div className="space-y-3">
                        {bankAccounts.map((account) => (
                          <div
                            key={account.id}
                            className={`border ${selectedBankAccount === account.id ? 'border-success bg-success/5' : 'border-gray-200'} rounded-xl p-4 flex justify-between items-center cursor-pointer`}
                            onClick={() => setSelectedBankAccount(account.id)}
                          >
                            <div className="flex items-center">
                              <input
                                type="radio"
                                id={`account-${account.id}`}
                                name="selectedBankAccount"
                                className="w-4 h-4 accent-primary ml-3"
                                checked={selectedBankAccount === account.id}
                                onChange={() => setSelectedBankAccount(account.id)}
                              />
                              <div>
                                <p className="font-bold text-dark-500">{account.bank}</p>
                                <p className="text-dark-300 text-sm">شماره کارت: {account.accountNumber}</p>
                                <p className="text-dark-300 text-sm dir-ltr text-right">شبا: {account.sheba}</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                alert("این حساب از لیست شما حذف شد");
                              }}
                              className="bg-gray-100 p-2 rounded-lg"
                            >
                              <Trash2 className="w-5 h-5 text-danger" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    {/* Fee and Final Amount */}
                    {amount && amount !== "0" && (
                      <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                        <div className="flex justify-between items-center">
                          <p className="text-dark-300">مبلغ درخواستی:</p>
                          <p className="text-dark-500 font-bold">{formatCurrency(parseInt(amount.replace(/,/g, '')) || 0)}</p>
                        </div>
                        <div className="flex justify-between items-center">
                          <p className="text-dark-300">کارمزد انتقال (0.5%):</p>
                          <p className="text-dark-500 font-bold">{formatCurrency(calculateFee())}</p>
                        </div>
                        <div className="border-t border-gray-200 pt-3 flex justify-between items-center">
                          <p className="text-dark-500 font-bold">مبلغ نهایی واریزی:</p>
                          <p className="text-success font-bold text-lg">{formatCurrency(calculateFinalAmount())}</p>
                        </div>
                      </div>
                    )}
                    
                    <div className="pt-4 border-t border-gray-100">
                      <button
                        type="submit"
                        className="bg-success text-white text-center rounded-xl py-3 w-full"
                        disabled={
                          !amount || 
                          parseInt(amount.replace(/,/g, '') || "0") <= 0 || 
                          parseInt(amount.replace(/,/g, '') || "0") > walletBalance || 
                          !selectedBankAccount
                        }
                      >
                        ثبت درخواست برداشت
                      </button>
                    </div>
                  </form>
                </div>
                
                {/* Right Side - Info */}
                <div className="lg:col-span-1">
                  <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
                    <h2 className="text-xl font-bold text-dark-500">راهنمای برداشت وجه</h2>
                    
                    <div className="space-y-4">
                      <div className="flex items-start">
                        <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center ml-3 mt-0.5">
                          <span className="text-success font-bold">۱</span>
                        </div>
                        <div>
                          <p className="text-dark-500 font-bold mb-1">مبلغ مورد نظر را وارد کنید</p>
                          <p className="text-dark-300 text-sm">حداقل مبلغ قابل برداشت: 100,000 تومان</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start">
                        <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center ml-3 mt-0.5">
                          <span className="text-success font-bold">۲</span>
                        </div>
                        <div>
                          <p className="text-dark-500 font-bold mb-1">حساب بانکی را انتخاب کنید</p>
                          <p className="text-dark-300 text-sm">تنها حساب‌های تایید شده به نام خودتان قابل انتخاب هستند</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start">
                        <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center ml-3 mt-0.5">
                          <span className="text-success font-bold">۳</span>
                        </div>
                        <div>
                          <p className="text-dark-500 font-bold mb-1">تایید و ثبت درخواست</p>
                          <p className="text-dark-300 text-sm">پس از تایید، مبلغ طی 24 ساعت کاری به حساب شما واریز می‌شود</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-warning/10 border border-warning/25 rounded-xl p-4 flex items-start">
                      <AlertCircle className="text-warning w-5 h-5 ml-3 mt-0.5" />
                      <div>
                        <p className="text-dark-500 font-bold mb-1">توجه</p>
                        <p className="text-dark-300 text-sm">
                          کارمزد انتقال وجه 0.5 درصد می‌باشد که از مبلغ درخواستی شما کسر می‌گردد. واریز وجه تنها به حساب‌های بانکی که به نام خودتان هستند امکان‌پذیر است.
                        </p>
                      </div>
                    </div>
                    
                    <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex items-start">
                      <CreditCard className="text-primary w-5 h-5 ml-3 mt-0.5" />
                      <div>
                        <p className="text-dark-500 font-bold mb-1">تاریخچه برداشت‌ها</p>
                        <p className="text-dark-300 text-sm">
                          برای مشاهده تاریخچه برداشت‌های خود می‌توانید به بخش "گزارش فعالیت" مراجعه کنید.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
} 