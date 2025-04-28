"use client";

import React, { useState } from "react";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { MapPin, Phone, Mail, MessageSquare, Check, Loader2 } from "lucide-react";
import Link from "next/link";

export default function ContactUsPage() {
  const [formState, setFormState] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: ""
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormState({
      ...formState,
      [e.target.name]: e.target.value
    });
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate form submission
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      
      // Reset form after 3 seconds
      setTimeout(() => {
        setIsSubmitted(false);
        setFormState({
          name: "",
          email: "",
          phone: "",
          subject: "",
          message: ""
        });
      }, 3000);
    }, 1500);
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            {/* Hero Section */}
            <div className="bg-gradient-to-r from-primary to-purple-700 rounded-2xl p-10 mb-12 relative overflow-hidden">
              <div className="absolute inset-0 opacity-10">
                <div className="absolute -right-20 -top-20 w-64 h-64 bg-white rounded-full"></div>
                <div className="absolute left-20 bottom-10 w-40 h-40 bg-white rounded-full"></div>
                <div className="absolute right-1/3 bottom-5 w-20 h-20 bg-white rounded-full"></div>
              </div>
              <div className="relative z-10 text-white">
                <h1 className="text-3xl md:text-4xl font-bold mb-4 text-center">تماس با ما</h1>
                <p className="text-lg opacity-90 leading-relaxed mb-6 text-center max-w-2xl mx-auto">
                  تیم پشتیبانی ملی گلد همه روزه، از ساعت ۸ صبح تا ۸ شب، آماده پاسخگویی به سوالات و مشکلات شماست. با ما در تماس باشید.
                </p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
              {/* Contact Info Cards */}
              <div className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all flex items-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center ml-4">
                  <Phone className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold mb-1">تلفن تماس</h3>
                  <p className="text-gray-600 text-sm">۰۲۱-۸۸۷۷۶۶۵۵</p>
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all flex items-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center ml-4">
                  <Mail className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold mb-1">پست الکترونیکی</h3>
                  <p className="text-gray-600 text-sm">info@melligold.com</p>
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all flex items-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center ml-4">
                  <MapPin className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold mb-1">آدرس</h3>
                  <p className="text-gray-600 text-sm">تهران، خیابان ولیعصر، برج طلا، طبقه ۱۰، واحد ۵</p>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 mb-12">
              {/* Contact Form */}
              <div className="lg:col-span-3 bg-white p-8 rounded-xl shadow-sm">
                <div className="flex items-center mb-6">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center ml-3">
                    <MessageSquare className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">ارسال پیام</h2>
                    <p className="text-gray-600 text-sm">فرم زیر را پر کنید و ما در اسرع وقت پاسخگوی شما خواهیم بود</p>
                  </div>
                </div>
                
                {isSubmitted ? (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-6 flex items-center">
                    <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center ml-3">
                      <Check className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-green-800">پیام شما با موفقیت ارسال شد</h3>
                      <p className="text-green-700 text-sm">کارشناسان ما در اسرع وقت پاسخگوی شما خواهند بود.</p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label htmlFor="name" className="block text-gray-700 text-sm font-medium mb-2">
                          نام و نام خانوادگی *
                        </label>
                        <input
                          type="text"
                          id="name"
                          name="name"
                          value={formState.name}
                          onChange={handleChange}
                          required
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                      </div>
                      <div>
                        <label htmlFor="email" className="block text-gray-700 text-sm font-medium mb-2">
                          پست الکترونیکی *
                        </label>
                        <input
                          type="email"
                          id="email"
                          name="email"
                          value={formState.email}
                          onChange={handleChange}
                          required
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label htmlFor="phone" className="block text-gray-700 text-sm font-medium mb-2">
                          شماره تماس
                        </label>
                        <input
                          type="tel"
                          id="phone"
                          name="phone"
                          value={formState.phone}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                      </div>
                      <div>
                        <label htmlFor="subject" className="block text-gray-700 text-sm font-medium mb-2">
                          موضوع *
                        </label>
                        <select
                          id="subject"
                          name="subject"
                          value={formState.subject}
                          onChange={handleChange}
                          required
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                        >
                          <option value="">انتخاب کنید</option>
                          <option value="general">سوالات عمومی</option>
                          <option value="technical">مشکلات فنی</option>
                          <option value="account">حساب کاربری</option>
                          <option value="transaction">تراکنش‌ها</option>
                          <option value="delivery">تحویل طلا</option>
                          <option value="other">سایر موارد</option>
                        </select>
                      </div>
                    </div>
                    
                    <div className="mb-6">
                      <label htmlFor="message" className="block text-gray-700 text-sm font-medium mb-2">
                        متن پیام *
                      </label>
                      <textarea
                        id="message"
                        name="message"
                        value={formState.message}
                        onChange={handleChange}
                        required
                        rows={5}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                      ></textarea>
                    </div>
                    
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="bg-primary text-white font-medium py-3 px-6 rounded-lg hover:bg-primary/90 transition-colors flex items-center justify-center w-full md:w-auto"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                          در حال ارسال...
                        </>
                      ) : (
                        "ارسال پیام"
                      )}
                    </button>
                  </form>
                )}
              </div>
              
              {/* Map & More Info */}
              <div className="lg:col-span-2 space-y-8">
                <div className="bg-white p-6 rounded-xl shadow-sm">
                  <h3 className="font-bold text-lg mb-4">ساعات کاری</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-600">شنبه تا چهارشنبه</span>
                      <span className="font-medium">۸ صبح تا ۸ شب</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-600">پنج‌شنبه</span>
                      <span className="font-medium">۸ صبح تا ۵ عصر</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-gray-600">جمعه</span>
                      <span className="font-medium text-red-500">تعطیل</span>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white rounded-xl shadow-sm overflow-hidden h-64">
                  <div className="h-full bg-gray-200 flex items-center justify-center">
                    <div className="text-center">
                      <MapPin className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-500">نقشه موقعیت دفتر</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white p-6 rounded-xl shadow-sm">
                  <h3 className="font-bold text-lg mb-4">پشتیبانی سریع</h3>
                  <p className="text-gray-600 mb-4">
                    برای دریافت پاسخ سریع‌تر، با شماره تلفن ما تماس بگیرید یا به صفحه سوالات متداول مراجعه کنید.
                  </p>
                  <Link href="/ticket" className="text-primary font-medium hover:underline inline-block">
                    مشاهده سوالات متداول
                  </Link>
                </div>
              </div>
            </div>
            
            {/* FAQ Section */}
            <div className="bg-white p-8 rounded-xl shadow-sm mb-8">
              <h2 className="text-2xl font-bold mb-6 text-center">سوالات متداول</h2>
              
              <div className="space-y-4">
                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="font-bold mb-2">هزینه انتقال طلا به کیف پول چقدر است؟</h3>
                  <p className="text-gray-600">
                    انتقال طلا به کیف پول الکترونیکی ملی گلد کاملاً رایگان است و هیچ کارمزدی ندارد.
                  </p>
                </div>
                
                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="font-bold mb-2">چگونه می‌توانم طلای خریداری شده را تحویل بگیرم؟</h3>
                  <p className="text-gray-600">
                    برای تحویل فیزیکی طلا، کافیست از قسمت "تحویل طلا" در داشبورد خود، درخواست خود را ثبت کنید و سپس به یکی از شعب ما مراجعه کنید.
                  </p>
                </div>
                
                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="font-bold mb-2">آیا امکان خرید اقساطی طلا وجود دارد؟</h3>
                  <p className="text-gray-600">
                    بله، شما می‌توانید با استفاده از طرح "خرید زمانی طلا" از سرویس خرید اقساطی ما استفاده کنید. برای اطلاعات بیشتر به صفحه خرید زمانی مراجعه کنید.
                  </p>
                </div>
              </div>
              
              <div className="mt-6 text-center">
                <Link href="/ticket" className="text-primary font-medium hover:underline inline-block">
                  مشاهده همه سوالات متداول
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 