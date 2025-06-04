"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Gift, Copy, CheckCircle, Send, AlertCircle, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { useSupabase } from "@/hooks/useSupabase";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

// Types
type GiftCard = {
  id: string;
  amount: number;
  receiver_name: string;
  receiver_email: string;
  message: string;
  status: "pending" | "sent" | "claimed" | "expired";
  created_at: string;
  expires_at: string;
  code: string;
  template_id: number;
};

type GiftCardTemplate = {
  id: number;
  name: string;
  image: string;
  description: string;
};

export default function GiftCardPage() {
  const router = useRouter();
  const { supabase } = useSupabase();
  
  // States
  const [activeTab, setActiveTab] = useState<"create" | "history">("create");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  
  // Form states
  const [selectedTemplate, setSelectedTemplate] = useState<number>(1);

  const giftSchema = z.object({
    amount: z
      .string()
      .refine((val) => parseFloat(val) > 0, {
        message: "مقدار طلا باید بیشتر از صفر باشد",
      }),
    receiverName: z.string().min(1, "لطفاً نام گیرنده را وارد کنید"),
    receiverEmail: z.string().email("لطفاً ایمیل معتبر وارد کنید"),
    message: z.string().max(200).optional(),
  });

  type GiftFormData = z.infer<typeof giftSchema>;

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<GiftFormData>({
    resolver: zodResolver(giftSchema),
    defaultValues: {
      amount: "0.1",
      receiverName: "",
      receiverEmail: "",
      message: "",
    },
  });

  const messageValue = watch("message");
  
  // Mock gift card history
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  
  // Mock gift card templates
  const templates: GiftCardTemplate[] = [
    {
      id: 1,
      name: "تولد",
      image: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      description: "هدیه‌ای ماندگار برای جشن تولد عزیزانتان"
    },
    {
      id: 2,
      name: "ازدواج",
      image: "https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      description: "شروعی طلایی برای زندگی مشترک"
    },
    {
      id: 3,
      name: "دستاورد",
      image: "https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      description: "پاداشی ارزشمند برای موفقیت‌های بزرگ"
    },
    {
      id: 4,
      name: "کلاسیک",
      image: "https://images.unsplash.com/photo-1511268011841-e8e96e06f7ee?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      description: "طرح ساده و کلاسیک برای هر مناسبت"
    }
  ];

  // Load gift cards history
  useEffect(() => {
    async function loadGiftCards() {
      try {
        setIsLoading(true);
        
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          router.push('/account/login');
          return;
        }
        
        // Mock data for development
        const mockGiftCards: GiftCard[] = [
          {
            id: "gift-10001",
            amount: 0.5,
            receiver_name: "مریم احمدی",
            receiver_email: "maryam@example.com",
            message: "تولدت مبارک! امیدوارم سالی پر از موفقیت داشته باشی.",
            status: "claimed",
            created_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
            expires_at: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
            code: "GOLD-ABCD-1234",
            template_id: 1
          },
          {
            id: "gift-10002",
            amount: 0.2,
            receiver_name: "علی محمدی",
            receiver_email: "ali@example.com",
            message: "به مناسبت قبولی در دانشگاه، این هدیه ناقابل را بپذیر.",
            status: "sent",
            created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            expires_at: new Date(Date.now() + 55 * 24 * 60 * 60 * 1000).toISOString(),
            code: "GOLD-EFGH-5678",
            template_id: 3
          },
          {
            id: "gift-10003",
            amount: 0.1,
            receiver_name: "سارا رضایی",
            receiver_email: "sara@example.com",
            message: "با آرزوی سلامتی و شادکامی",
            status: "pending",
            created_at: new Date().toISOString(),
            expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
            code: "GOLD-IJKL-9012",
            template_id: 4
          }
        ];
        
        setGiftCards(mockGiftCards);
        
      } catch (err) {
        console.error('Error loading gift cards:', err);
        setError('خطا در بارگذاری تاریخچه کارت‌های هدیه');
      } finally {
        setIsLoading(false);
      }
    }
    
    loadGiftCards();
  }, [supabase, router]);

  // Handle form submission
  const onSubmit = async (data: GiftFormData) => {
    try {
      setIsSubmitting(true);
      setError(null);

      // Mock API call
      // In production, you would make a real API call to create the gift card
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Generate a random code for demo
      const newCode = `GOLD-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
      
      // Add to gift cards list
      const newGiftCard: GiftCard = {
        id: `gift-${10000 + giftCards.length + 1}`,
        amount: parseFloat(data.amount),
        receiver_name: data.receiverName,
        receiver_email: data.receiverEmail,
        message: data.message || "",
        status: "pending",
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
        code: newCode,
        template_id: selectedTemplate
      };

      setGiftCards(prev => [newGiftCard, ...prev]);

      // Reset form
      reset();
      setSelectedTemplate(1);
      
      // Show success message
      setSuccess('کارت هدیه با موفقیت ایجاد شد');
      setActiveTab("history");
      
      // Clear success message after some time
      setTimeout(() => {
        setSuccess(null);
      }, 5000);
      
    } catch (err) {
      console.error('Error creating gift card:', err);
      setError('خطا در ایجاد کارت هدیه');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Copy gift code to clipboard
  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code).then(
      () => {
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(null), 2000);
      },
      () => {
        setError('خطا در کپی کردن کد');
      }
    );
  };

  // Format date to readable string
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(date);
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="bg-yellow-50 text-yellow-600 text-xs rounded-full px-2 py-1">در انتظار ارسال</span>;
      case 'sent':
        return <span className="bg-blue-50 text-blue-600 text-xs rounded-full px-2 py-1">ارسال شده</span>;
      case 'claimed':
        return <span className="bg-green-50 text-green-600 text-xs rounded-full px-2 py-1">دریافت شده</span>;
      case 'expired':
        return <span className="bg-gray-50 text-gray-600 text-xs rounded-full px-2 py-1">منقضی شده</span>;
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
              <h1 className="text-2xl font-bold text-dark-500">کارت هدیه طلا</h1>
              <Link href="/customer/panel" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به پنل کاربری
              </Link>
            </div>
            
            {/* Tabs */}
            <div className="bg-white rounded-2xl shadow-sm mb-6 p-1">
              <div className="flex space-x-1 space-x-reverse">
                <button
                  onClick={() => setActiveTab("create")}
                  className={`flex-1 py-3 rounded-xl text-sm font-medium ${
                    activeTab === "create"
                      ? "bg-primary text-white"
                      : "text-dark-400 hover:bg-gray-50"
                  }`}
                >
                  ایجاد کارت هدیه جدید
                </button>
                <button
                  onClick={() => setActiveTab("history")}
                  className={`flex-1 py-3 rounded-xl text-sm font-medium ${
                    activeTab === "history"
                      ? "bg-primary text-white"
                      : "text-dark-400 hover:bg-gray-50"
                  }`}
                >
                  تاریخچه کارت‌های هدیه
                </button>
              </div>
            </div>
            
            {/* Error/Success Messages */}
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center mb-6">
                <AlertCircle className="h-5 w-5 ml-2 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            
            {success && (
              <div className="bg-green-50 text-green-600 p-4 rounded-lg flex items-center mb-6">
                <CheckCircle className="h-5 w-5 ml-2 flex-shrink-0" />
                <span>{success}</span>
              </div>
            )}
            
            {/* Create Gift Card Tab */}
            {activeTab === "create" && (
              <div className="bg-white rounded-2xl shadow-sm p-6">
                <div className="max-w-3xl mx-auto">
                  <div className="flex items-center justify-center mb-6">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <Gift className="h-6 w-6 text-primary" />
                    </div>
                  </div>
                  
                  <h2 className="text-xl font-bold text-dark-500 text-center mb-6">
                    هدیه دادن طلا به عزیزان‌تان
                  </h2>
                  
                  <p className="text-dark-400 text-center mb-8">
                    با خرید کارت هدیه طلا، می‌توانید به دوستان و خانواده خود هدیه‌ای ارزشمند بدهید.
                    کارت هدیه از طریق ایمیل ارسال می‌شود و گیرنده می‌تواند آن را به حساب خود در ملی گلد منتقل کند.
                  </p>
                  
                  <form onSubmit={handleSubmit(onSubmit)}>
                    {/* Template Selection */}
                    <div className="mb-8">
                      <h3 className="text-dark-500 font-medium mb-4">انتخاب طرح کارت هدیه</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                        {templates.map(template => (
                          <div 
                            key={template.id}
                            onClick={() => setSelectedTemplate(template.id)}
                            className={`border rounded-xl overflow-hidden cursor-pointer transition-all ${
                              selectedTemplate === template.id
                                ? "border-primary ring-2 ring-primary/20"
                                : "border-gray-200 hover:border-gray-300"
                            }`}
                          >
                          <div className="relative h-36">
                              <Image
                                src={template.image}
                                alt={template.name}
                                fill
                                style={{ objectFit: 'cover' }}
                                sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 25vw"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                              <div className="absolute bottom-2 right-2 text-white font-medium">
                                {template.name}
                              </div>
                              {selectedTemplate === template.id && (
                                <div className="absolute top-2 right-2">
                                  <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center">
                                    <CheckCircle className="h-4 w-4 text-white" />
                                  </div>
                                </div>
                              )}
                            </div>
                            <div className="p-3">
                              <p className="text-dark-400 text-xs">{template.description}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    {/* Gift Card Details */}
                    <div className="space-y-6 mb-8">
                      <div>
                        <label htmlFor="amount" className="block text-dark-500 mb-2">
                          مقدار طلا (گرم)
                        </label>
                        <input
                          type="number"
                          id="amount"
                          step="0.001"
                          min="0.01"
                          max="10"
                          {...register("amount")}
                          className="w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                        />
                        {errors.amount && (
                          <p className="text-xs text-red-500 mt-1">{errors.amount.message}</p>
                        )}
                        <p className="text-dark-300 text-xs mt-1">حداقل مقدار: 0.01 گرم، حداکثر: 10 گرم</p>
                      </div>
                      
                      <div>
                        <label htmlFor="receiverName" className="block text-dark-500 mb-2">
                          نام گیرنده
                        </label>
                        <input
                          type="text"
                          id="receiverName"
                          {...register("receiverName")}
                          placeholder="نام و نام خانوادگی گیرنده"
                          className="w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                        />
                        {errors.receiverName && (
                          <p className="text-xs text-red-500 mt-1">{errors.receiverName.message}</p>
                        )}
                      </div>
                      
                      <div>
                        <label htmlFor="receiverEmail" className="block text-dark-500 mb-2">
                          ایمیل گیرنده
                        </label>
                        <input
                          type="email"
                          id="receiverEmail"
                          {...register("receiverEmail")}
                          placeholder="example@email.com"
                          className="w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                        />
                        {errors.receiverEmail && (
                          <p className="text-xs text-red-500 mt-1">{errors.receiverEmail.message}</p>
                        )}
                      </div>
                      
                      <div>
                        <label htmlFor="message" className="block text-dark-500 mb-2">
                          پیام شخصی (اختیاری)
                        </label>
                        <textarea
                          id="message"
                          {...register("message")}
                          placeholder="پیام خود را برای گیرنده بنویسید"
                          className="w-full border border-gray-300 rounded-xl h-32 px-4 py-3 focus:outline-none resize-none"
                          maxLength={200}
                        />
                        <p className="text-dark-300 text-xs mt-1">
                          {(messageValue || "").length}/200 کاراکتر
                        </p>
                      </div>
                    </div>
                    
                    {/* Submit Button */}
                    <div className="flex justify-center">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-primary text-white rounded-xl py-3 px-8 font-medium flex items-center disabled:opacity-70"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="h-5 w-5 ml-2 animate-spin" />
                            در حال پردازش...
                          </>
                        ) : (
                          <>
                            <Send className="h-5 w-5 ml-2" />
                            ایجاد و ارسال کارت هدیه
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
            
            {/* Gift Cards History Tab */}
            {activeTab === "history" && (
              <div className="bg-white rounded-2xl shadow-sm p-6">
                <h2 className="text-lg font-bold text-dark-500 mb-6">
                  تاریخچه کارت‌های هدیه
                </h2>
                
                {isLoading ? (
                  <div className="flex justify-center items-center h-64">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  </div>
                ) : giftCards.length === 0 ? (
                  <div className="text-center py-12">
                    <Gift className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                    <h3 className="text-dark-500 font-medium mb-2">هیچ کارت هدیه‌ای یافت نشد</h3>
                    <p className="text-dark-400 mb-6">
                      شما هنوز هیچ کارت هدیه‌ای ایجاد نکرده‌اید.
                    </p>
                    <button
                      onClick={() => setActiveTab("create")}
                      className="bg-primary text-white rounded-xl py-2 px-4 font-medium"
                    >
                      ایجاد کارت هدیه جدید
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {giftCards.map((card) => (
                      <div key={card.id} className="border border-gray-100 rounded-xl overflow-hidden">
                        <div className="flex flex-col md:flex-row">
                          <div className="relative md:w-1/3 h-48 md:h-auto">
                            <Image
                              src={templates.find(t => t.id === card.template_id)?.image || templates[0].image}
                              alt={templates.find(t => t.id === card.template_id)?.name || 'Gift Card Design'}
                              fill
                              style={{ objectFit: 'cover' }}
                              sizes="(max-width: 768px) 100vw, 33vw"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                            <div className="absolute bottom-4 right-4 text-white">
                              <div className="text-2xl font-bold">{card.amount.toFixed(3)} گرم</div>
                              <div className="text-sm">طلای 24 عیار</div>
                            </div>
                          </div>
                          
                          <div className="p-4 md:p-6 md:w-2/3">
                            <div className="flex items-center justify-between mb-4">
                              <h3 className="font-bold text-dark-500">
                                کارت هدیه برای {card.receiver_name}
                              </h3>
                              {getStatusBadge(card.status)}
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                              <div>
                                <p className="text-dark-400 text-sm">ایمیل گیرنده:</p>
                                <p className="text-dark-500">{card.receiver_email}</p>
                              </div>
                              <div>
                                <p className="text-dark-400 text-sm">تاریخ ایجاد:</p>
                                <p className="text-dark-500">{formatDate(card.created_at)}</p>
                              </div>
                              <div>
                                <p className="text-dark-400 text-sm">تاریخ انقضا:</p>
                                <p className="text-dark-500">{formatDate(card.expires_at)}</p>
                              </div>
                              <div>
                                <p className="text-dark-400 text-sm">کد کارت هدیه:</p>
                                <div className="flex items-center">
                                  <code className="text-dark-500 font-mono">{card.code}</code>
                                  <button
                                    onClick={() => copyToClipboard(card.code)}
                                    className="ml-2 text-primary hover:text-primary-dark"
                                    aria-label="Copy code"
                                  >
                                    {copiedCode === card.code ? (
                                      <CheckCircle className="h-4 w-4" />
                                    ) : (
                                      <Copy className="h-4 w-4" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>
                            
                            {card.message && (
                              <div className="mb-4">
                                <p className="text-dark-400 text-sm">پیام:</p>
                                <p className="text-dark-500 bg-gray-50 p-3 rounded-lg mt-1">
                                  {card.message}
                                </p>
                              </div>
                            )}
                            
                            <div className="flex justify-end">
                              <button
                                onClick={() => {
                                  // In a real app, this would resend the gift card email
                                  setSuccess('کارت هدیه مجدداً ارسال شد');
                                  setTimeout(() => setSuccess(null), 3000);
                                }}
                                className="text-primary hover:underline text-sm flex items-center"
                                disabled={card.status === "claimed" || card.status === "expired"}
                              >
                                <Send className="h-4 w-4 ml-1" />
                                ارسال مجدد
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
