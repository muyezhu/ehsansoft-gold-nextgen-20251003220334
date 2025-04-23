"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Users, Copy, CheckCircle, Share2, AlertCircle, Loader2, GiftIcon, Award, Coins } from "lucide-react";
import { useSupabase } from "@/hooks/useSupabase";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

// Types
type Referral = {
  id: string;
  name: string;
  email: string;
  status: "pending" | "registered" | "purchased";
  date: string;
  reward?: number;
};

type ReferralStat = {
  total: number;
  completed: number;
  pending: number;
  totalRewards: number;
};

export default function ReferralPage() {
  const router = useRouter();
  const { supabase } = useSupabase();
  
  // States
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState<string>("");
  const [referralLink, setReferralLink] = useState<string>("");
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [stats, setStats] = useState<ReferralStat>({
    total: 0,
    completed: 0,
    pending: 0,
    totalRewards: 0
  });
  const [copiedLink, setCopiedLink] = useState(false);
  
  // Initialize referral data
  useEffect(() => {
    async function loadReferralData() {
      try {
        setIsLoading(true);
        
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          router.push('/account/login');
          return;
        }
        
        // Mock data for development
        const mockReferralCode = "MG" + Math.floor(10000 + Math.random() * 90000);
        const mockReferralLink = `https://melligold.com/register?ref=${mockReferralCode}`;
        
        const mockReferrals: Referral[] = [
          {
            id: "ref-1001",
            name: "سعید محمدی",
            email: "saeed@example.com",
            status: "purchased",
            date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            reward: 0.05
          },
          {
            id: "ref-1002",
            name: "مینا رضایی",
            email: "mina@example.com",
            status: "registered",
            date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "ref-1003",
            name: "امیر علوی",
            email: "amir@example.com",
            status: "pending",
            date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "ref-1004",
            name: "فاطمه کریمی",
            email: "fateme@example.com",
            status: "purchased",
            date: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
            reward: 0.07
          }
        ];
        
        // Calculate stats
        const totalReferrals = mockReferrals.length;
        const completedReferrals = mockReferrals.filter(ref => ref.status === "purchased").length;
        const pendingReferrals = mockReferrals.filter(ref => ref.status === "pending" || ref.status === "registered").length;
        const totalRewards = mockReferrals.reduce((sum, ref) => sum + (ref.reward || 0), 0);
        
        setReferralCode(mockReferralCode);
        setReferralLink(mockReferralLink);
        setReferrals(mockReferrals);
        setStats({
          total: totalReferrals,
          completed: completedReferrals,
          pending: pendingReferrals,
          totalRewards: totalRewards
        });
        
      } catch (err) {
        console.error('Error loading referral data:', err);
        setError('خطا در بارگذاری اطلاعات معرفی دوستان');
      } finally {
        setIsLoading(false);
      }
    }
    
    loadReferralData();
  }, [supabase, router]);

  // Copy referral link to clipboard
  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralLink).then(
      () => {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      },
      () => {
        setError('خطا در کپی کردن لینک');
      }
    );
  };

  // Share referral link
  const shareReferralLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'دعوت به ملی گلد',
          text: 'به ملی گلد بپیوندید و از مزایای سرمایه‌گذاری در طلا بهره‌مند شوید!',
          url: referralLink,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      copyToClipboard();
    }
  };

  // Format date
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="bg-yellow-50 text-yellow-600 text-xs rounded-full px-2 py-1">در انتظار ثبت‌نام</span>;
      case 'registered':
        return <span className="bg-blue-50 text-blue-600 text-xs rounded-full px-2 py-1">ثبت‌نام شده</span>;
      case 'purchased':
        return <span className="bg-green-50 text-green-600 text-xs rounded-full px-2 py-1">خرید انجام شده</span>;
      default:
        return <span className="bg-gray-50 text-gray-600 text-xs rounded-full px-2 py-1">نامشخص</span>;
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-dark-500">برنامه معرفی دوستان</h1>
              <Link href="/customer/panel" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به پنل کاربری
              </Link>
            </div>
            
            {/* Error message */}
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center mb-6">
                <AlertCircle className="h-5 w-5 ml-2 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            
            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <>
                {/* Referral Banner */}
                <div className="bg-primary/10 rounded-2xl p-6 mb-8">
                  <div className="flex flex-col md:flex-row md:items-center">
                    <div className="md:w-2/3 mb-6 md:mb-0">
                      <h2 className="text-xl font-bold text-dark-500 mb-4">
                        دوستان خود را به ملی گلد دعوت کنید و پاداش بگیرید
                      </h2>
                      <p className="text-dark-400 mb-6">
                        با معرفی دوستان خود به ملی گلد، برای هر دوست که ثبت‌نام کند و اولین خرید خود را انجام دهد،
                        <span className="font-bold text-primary"> 0.05 گرم طلا </span>
                        به عنوان پاداش دریافت کنید. دوستان شما نیز از
                        <span className="font-bold text-primary"> 10% تخفیف </span>
                        در اولین خرید بهره‌مند می‌شوند.
                      </p>
                      
                      <div className="flex flex-col sm:flex-row gap-4">
                        <button
                          onClick={copyToClipboard}
                          className="bg-white border border-primary text-primary rounded-xl py-3 px-6 font-medium flex items-center justify-center"
                        >
                          {copiedLink ? (
                            <>
                              <CheckCircle className="h-5 w-5 ml-2" />
                              کپی شد!
                            </>
                          ) : (
                            <>
                              <Copy className="h-5 w-5 ml-2" />
                              کپی لینک دعوت
                            </>
                          )}
                        </button>
                        
                        <button
                          onClick={shareReferralLink}
                          className="bg-primary text-white rounded-xl py-3 px-6 font-medium flex items-center justify-center"
                        >
                          <Share2 className="h-5 w-5 ml-2" />
                          اشتراک‌گذاری
                        </button>
                      </div>
                    </div>
                    
                    <div className="md:w-1/3 md:pl-6">
                      <div className="bg-white rounded-xl p-5 shadow-sm">
                        <h3 className="font-bold text-dark-500 mb-4">لینک دعوت شما</h3>
                        <div className="bg-gray-50 rounded-lg p-3 flex items-center justify-between mb-4">
                          <code className="text-dark-500 text-sm font-mono overflow-hidden overflow-ellipsis whitespace-nowrap">
                            {referralLink}
                          </code>
                          <button
                            onClick={copyToClipboard}
                            className="ml-2 text-primary hover:text-primary-dark flex-shrink-0"
                          >
                            {copiedLink ? (
                              <CheckCircle className="h-4 w-4" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        <h3 className="font-bold text-dark-500 mb-2">کد دعوت شما</h3>
                        <div className="bg-gray-50 rounded-lg p-3 text-center">
                          <span className="text-xl font-bold text-primary">{referralCode}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                  <div className="bg-white rounded-2xl shadow-sm p-5">
                    <div className="flex items-center">
                      <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center ml-4">
                        <Users className="h-6 w-6 text-blue-500" />
                      </div>
                      <div>
                        <p className="text-dark-400 text-sm">تعداد کل دعوت‌ها</p>
                        <p className="text-2xl font-bold text-dark-500">{stats.total}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white rounded-2xl shadow-sm p-5">
                    <div className="flex items-center">
                      <div className="h-12 w-12 rounded-full bg-green-50 flex items-center justify-center ml-4">
                        <CheckCircle className="h-6 w-6 text-green-500" />
                      </div>
                      <div>
                        <p className="text-dark-400 text-sm">دعوت‌های تکمیل شده</p>
                        <p className="text-2xl font-bold text-dark-500">{stats.completed}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white rounded-2xl shadow-sm p-5">
                    <div className="flex items-center">
                      <div className="h-12 w-12 rounded-full bg-yellow-50 flex items-center justify-center ml-4">
                        <Loader2 className="h-6 w-6 text-yellow-500" />
                      </div>
                      <div>
                        <p className="text-dark-400 text-sm">دعوت‌های در انتظار</p>
                        <p className="text-2xl font-bold text-dark-500">{stats.pending}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white rounded-2xl shadow-sm p-5">
                    <div className="flex items-center">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center ml-4">
                        <Coins className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-dark-400 text-sm">پاداش کل (گرم)</p>
                        <p className="text-2xl font-bold text-primary">{stats.totalRewards.toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* How it works */}
                <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
                  <h2 className="text-lg font-bold text-dark-500 mb-6">
                    چگونه برنامه معرفی دوستان کار می‌کند؟
                  </h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-gray-50 rounded-xl p-4">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                        <span className="text-lg font-bold text-primary">1</span>
                      </div>
                      <h3 className="font-bold text-dark-500 mb-2">دوستان خود را دعوت کنید</h3>
                      <p className="text-dark-400 text-sm">
                        لینک یا کد دعوت خود را با دوستان و آشنایان به اشتراک بگذارید.
                      </p>
                    </div>
                    
                    <div className="bg-gray-50 rounded-xl p-4">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                        <span className="text-lg font-bold text-primary">2</span>
                      </div>
                      <h3 className="font-bold text-dark-500 mb-2">دوستان شما ثبت‌نام می‌کنند</h3>
                      <p className="text-dark-400 text-sm">
                        دوستان شما با استفاده از لینک یا کد دعوت، در ملی گلد ثبت‌نام کرده و احراز هویت می‌شوند.
                      </p>
                    </div>
                    
                    <div className="bg-gray-50 rounded-xl p-4">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                        <span className="text-lg font-bold text-primary">3</span>
                      </div>
                      <h3 className="font-bold text-dark-500 mb-2">پاداش دریافت کنید</h3>
                      <p className="text-dark-400 text-sm">
                        پس از انجام اولین خرید توسط دوستان‌تان، پاداش طلای خود را در کیف پول دریافت می‌کنید.
                      </p>
                    </div>
                  </div>
                </div>
                
                {/* Referral List */}
                <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
                  <h2 className="text-lg font-bold text-dark-500 mb-6">
                    لیست دعوت‌های شما
                  </h2>
                  
                  {referrals.length === 0 ? (
                    <div className="text-center py-8">
                      <Users className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                      <h3 className="text-dark-500 font-medium mb-2">هنوز کسی را دعوت نکرده‌اید</h3>
                      <p className="text-dark-400 mb-6">
                        با اشتراک‌گذاری لینک دعوت خود، دوستان‌تان را به ملی گلد دعوت کنید.
                      </p>
                      <button
                        onClick={shareReferralLink}
                        className="bg-primary text-white rounded-xl py-2 px-4 font-medium"
                      >
                        <Share2 className="h-4 w-4 ml-1 inline-block" />
                        اشتراک‌گذاری لینک دعوت
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[600px]">
                        <thead>
                          <tr className="border-b border-gray-100">
                            <th className="px-4 py-3 text-right text-sm font-medium text-dark-400">نام</th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-dark-400">ایمیل</th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-dark-400">تاریخ</th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-dark-400">وضعیت</th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-dark-400">پاداش (گرم)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {referrals.map((referral) => (
                            <tr key={referral.id} className="hover:bg-gray-50">
                              <td className="px-4 py-4 text-dark-500">
                                {referral.name}
                              </td>
                              <td className="px-4 py-4 text-dark-500">
                                {referral.email}
                              </td>
                              <td className="px-4 py-4 text-dark-500">
                                {formatDate(referral.date)}
                              </td>
                              <td className="px-4 py-4">
                                {getStatusBadge(referral.status)}
                              </td>
                              <td className="px-4 py-4 text-dark-500 font-medium">
                                {referral.reward 
                                  ? <span className="text-primary">{referral.reward.toFixed(2)}</span>
                                  : <span className="text-dark-300">-</span>
                                }
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
                
                {/* Terms */}
                <div className="bg-gray-100 rounded-2xl p-6">
                  <h3 className="text-lg font-bold text-dark-500 mb-4">
                    شرایط و قوانین
                  </h3>
                  
                  <ul className="space-y-2 text-dark-400 text-sm">
                    <li className="flex items-start">
                      <span className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs ml-2 mt-0.5">•</span>
                      پاداش تنها برای دوستانی که با لینک یا کد دعوت شما ثبت‌نام کرده و احراز هویت کامل انجام داده باشند پرداخت می‌شود.
                    </li>
                    <li className="flex items-start">
                      <span className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs ml-2 mt-0.5">•</span>
                      پاداش پس از اولین خرید (حداقل 0.1 گرم طلا) توسط دوست معرفی شده به کیف پول طلای شما واریز می‌شود.
                    </li>
                    <li className="flex items-start">
                      <span className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs ml-2 mt-0.5">•</span>
                      تخفیف 10% برای اولین خرید دوست شما تا سقف 1 گرم طلا اعمال می‌شود.
                    </li>
                    <li className="flex items-start">
                      <span className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs ml-2 mt-0.5">•</span>
                      ملی گلد حق تغییر در شرایط و قوانین برنامه معرفی دوستان را برای خود محفوظ می‌دارد.
                    </li>
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
