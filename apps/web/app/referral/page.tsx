"use client";

import { useState } from "react";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { Users, Gift, Copy, Check, MessageSquare, Twitter, Share2 } from "lucide-react";

export default function ReferralPage() {
  const [copied, setCopied] = useState(false);
  const referralCode = "MELLI1402RF";
  const referralUrl = `https://melligold.com/signup?ref=${referralCode}`;
  
  const [referrals, setReferrals] = useState([
    { id: 1, name: "علی محمدی", date: "1402/02/15", status: "registered" },
    { id: 2, name: "سارا احمدی", date: "1402/03/10", status: "purchased" },
    { id: 3, name: "محمد کریمی", date: "1402/04/05", status: "registered" },
  ]);
  
  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  const totalReferrals = referrals.length;
  const successfulReferrals = referrals.filter(r => r.status === "purchased").length;
  const pendingReferrals = referrals.filter(r => r.status === "registered").length;
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">برنامه معرفی دوستان</h1>
            
            {/* Referral Banner */}
            <div className="bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl shadow-sm p-6 mb-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                <div>
                  <h2 className="text-2xl font-bold mb-4">دوستان خود را دعوت کنید و پاداش بگیرید!</h2>
                  <p className="mb-6">
                    با معرفی دوستان خود به ملی گلد، هر دو نفر شما 50,000 تومان اعتبار هدیه دریافت خواهید کرد. هر چه افراد بیشتری را دعوت کنید، پاداش بیشتری می‌گیرید!
                  </p>
                  
                  <div className="bg-white rounded-lg p-3 text-dark-500 flex items-center justify-between">
                    <span dir="ltr" className="text-sm">{referralUrl}</span>
                    <button 
                      onClick={copyToClipboard}
                      className="text-primary hover:text-primary-dark transition"
                    >
                      {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
                
                <div className="flex items-center justify-center">
                  <div className="bg-white bg-opacity-10 rounded-full p-4">
                    <Users className="w-20 h-20 text-white" />
                  </div>
                </div>
              </div>
            </div>
            
            {/* Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center">
                  <div className="bg-blue-100 p-3 rounded-full ml-4">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-sm text-gray-500">کل دعوت‌ها</h3>
                    <p className="text-2xl font-bold">{totalReferrals}</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center">
                  <div className="bg-green-100 p-3 rounded-full ml-4">
                    <Gift className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <h3 className="text-sm text-gray-500">دعوت‌های موفق</h3>
                    <p className="text-2xl font-bold">{successfulReferrals}</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center">
                  <div className="bg-yellow-100 p-3 rounded-full ml-4">
                    <Users className="w-6 h-6 text-yellow-600" />
                  </div>
                  <div>
                    <h3 className="text-sm text-gray-500">در انتظار خرید</h3>
                    <p className="text-2xl font-bold">{pendingReferrals}</p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Sharing Options */}
            <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
              <h2 className="text-lg font-semibold mb-4">اشتراک‌گذاری</h2>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <button className="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                  <div className="w-10 h-10 flex items-center justify-center bg-blue-500 text-white rounded-full mb-2">
                    <Twitter className="w-5 h-5" />
                  </div>
                  <span className="text-sm">توییتر</span>
                </button>
                
                <button className="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                  <div className="w-10 h-10 flex items-center justify-center bg-green-500 text-white rounded-full mb-2">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <span className="text-sm">واتساپ</span>
                </button>
                
                <button className="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                  <div className="w-10 h-10 flex items-center justify-center bg-blue-600 text-white rounded-full mb-2">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <span className="text-sm">تلگرام</span>
                </button>
                
                <button className="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                  <div className="w-10 h-10 flex items-center justify-center bg-gray-800 text-white rounded-full mb-2">
                    <Share2 className="w-5 h-5" />
                  </div>
                  <span className="text-sm">سایر</span>
                </button>
              </div>
            </div>
            
            {/* Referrals List */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-100">
                <h2 className="text-lg font-semibold">تاریخچه دعوت‌ها</h2>
              </div>
              
              <div className="overflow-x-auto">
                {referrals.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <Users className="w-12 h-12 mx-auto opacity-20 mb-3" />
                    <p>هنوز کسی را دعوت نکرده‌اید</p>
                  </div>
                ) : (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">نام</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">تاریخ دعوت</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">وضعیت</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {referrals.map((referral) => (
                        <tr key={referral.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{referral.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{referral.date}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {referral.status === "purchased" ? (
                              <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                                خرید انجام شده
                              </span>
                            ) : (
                              <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                ثبت‌نام شده
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 