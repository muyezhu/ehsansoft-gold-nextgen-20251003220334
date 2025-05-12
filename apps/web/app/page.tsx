import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '../components/Navbar';

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-32 pb-16 md:pt-40 md:pb-24">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
              <div className="text-center md:text-right">
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-dark mb-6">
                  سرمایه‌گذاری <span className="text-primary">طلا</span> را <br />
                  آسان کرده‌ایم
                </h1>
                <p className="text-lg md:text-xl text-dark-300 mb-8">
                  با ملی‌گلد می‌توانید به راحتی طلا خریداری کنید، در حساب خود نگهداری کنید یا در زمان مناسب بفروشید.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center md:justify-end gap-4 mb-8">
                  <a href="/account/login" className="w-full sm:w-auto bg-primary hover:bg-primary-dark transition-colors duration-300 text-white font-medium py-3 px-8 rounded-xl">
                    شروع سرمایه‌گذاری
                  </a>
                  <a href="/fast-buy" className="w-full sm:w-auto border border-primary text-primary hover:bg-primary-light/10 transition-colors duration-300 font-medium py-3 px-8 rounded-xl">
                    خرید سریع
                  </a>
                </div>
                <div className="flex flex-wrap justify-center md:justify-end gap-8">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-primary">۲۵۰ هزار+</p>
                    <p className="text-dark-400">کاربر فعال</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-primary">۹۹.۹٪</p>
                    <p className="text-dark-400">خلوص طلا</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-primary">۲۴/۷</p>
                    <p className="text-dark-400">پشتیبانی</p>
                  </div>
                </div>
              </div>
              <div className="relative">
                <div className="relative aspect-square max-w-md mx-auto">
                  <div className="w-full h-full flex items-center justify-center bg-primary/10 rounded-full">
                    <img
                      src="/images/gold-coins.png"
                      alt="سکه‌های طلا"
                      width={500}
                      height={500}
                      className="object-contain"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16 md:py-24 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-dark mb-4">مزایای سرمایه‌گذاری با ملی‌گلد</h2>
              <p className="text-lg text-dark-300 max-w-3xl mx-auto">
                سرمایه‌گذاری در طلا هیچوقت به این آسانی نبوده است
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-white p-8 rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-100">
                <div className="w-16 h-16 bg-primary-light/30 rounded-full flex items-center justify-center mb-6">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-dark mb-3">بدون کارمزد خرید</h3>
                <p className="text-dark-300">
                  در ملی‌گلد هیچ کارمزدی برای خرید طلا دریافت نمی‌شود و قیمت‌ها بر اساس قیمت روز طلا محاسبه می‌شود.
                </p>
              </div>
              
              <div className="bg-white p-8 rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-100">
                <div className="w-16 h-16 bg-primary-light/30 rounded-full flex items-center justify-center mb-6">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <circle cx="12" cy="12" r="4" />
                    <path d="M18 7v.01" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-dark mb-3">امنیت بالا</h3>
                <p className="text-dark-300">
                  با رمزنگاری پیشرفته و استانداردهای بالای امنیتی، دارایی شما در ملی‌گلد با بالاترین سطح امنیت حفظ می‌شود.
                </p>
              </div>
              
              <div className="bg-white p-8 rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-100">
                <div className="w-16 h-16 bg-primary-light/30 rounded-full flex items-center justify-center mb-6">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 8c-2.8 0-5 2.2-5 5s2.2 5 5 5 5-2.2 5-5-2.2-5-5-5zM3 6h18M3 18h18" />
                    <path d="M3 12h4M17 12h4" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-dark mb-3">تحویل فیزیکی</h3>
                <p className="text-dark-300">
                  امکان تحویل فیزیکی طلا در هر زمان به شما این اطمینان را می‌دهد که طلای واقعی در اختیار دارید.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Why Choose Us */}
        <section className="py-16 md:py-24 bg-gray-50">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-dark mb-4">چرا ملی‌گلد را انتخاب کنیم؟</h2>
              <p className="text-lg text-dark-300 max-w-3xl mx-auto">
                با ملی‌گلد، شما تجربه متفاوتی از سرمایه‌گذاری در طلا خواهید داشت
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-dark mb-2">پشتوانه کامل</h3>
                  <p className="text-dark-300">
                    تمام طلاهای خریداری شده توسط مشتریان دارای پشتوانه فیزیکی طلا با خلوص ۹۹.۹٪ است.
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-dark mb-2">معاملات ۲۴ ساعته</h3>
                  <p className="text-dark-300">
                    در ملی‌گلد می‌توانید در هر ساعت از شبانه‌روز و هر روز هفته خرید و فروش کنید.
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14" />
                    <path d="M12 5v14" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-dark mb-2">سرمایه‌گذاری خرد</h3>
                  <p className="text-dark-300">
                    امکان خرید طلا به صورت گرمی و حتی کمتر از آن برای سرمایه‌گذاری‌های کوچک وجود دارد.
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-dark mb-2">پشتیبانی حرفه‌ای</h3>
                  <p className="text-dark-300">
                    تیم پشتیبانی ما آماده پاسخگویی به سوالات و راهنمایی شما در تمام مراحل است.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 md:py-24 bg-gradient-to-r from-primary/10 to-primary/5">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="text-3xl md:text-4xl font-bold text-dark mb-6">
                آماده شروع سرمایه‌گذاری هستید؟
              </h2>
              <p className="text-lg text-dark-300 mb-8">
                همین امروز حساب خود را باز کنید و سفر سرمایه‌گذاری در طلا را آغاز کنید.
                تنها با چند کلیک می‌توانید اولین خرید طلای خود را انجام دهید.
              </p>
              <a href="/account/login" className="bg-primary hover:bg-primary-dark transition-colors duration-300 text-white font-medium py-3 px-8 rounded-xl inline-block">
                ایجاد حساب کاربری
              </a>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-white py-12 border-t border-gray-100">
          <div className="container mx-auto px-4">
            <div className="flex flex-col md:flex-row justify-between items-center">
              <div className="mb-6 md:mb-0">
                <a href="/" className="text-2xl font-bold text-dark flex items-center">
                  <span className="text-primary">ملی</span>گلد
                </a>
                <p className="text-dark-400 mt-2">سامانه خرید و فروش آنلاین طلا</p>
              </div>
              <div className="flex flex-wrap gap-6">
                <a href="/about-us" className="text-dark-300 hover:text-primary transition-colors">
                  درباره ما
                </a>
                <a href="/contact-us" className="text-dark-300 hover:text-primary transition-colors">
                  تماس با ما
                </a>
                <a href="/blog" className="text-dark-300 hover:text-primary transition-colors">
                  وبلاگ
                </a>
                <a href="/security" className="text-dark-300 hover:text-primary transition-colors">
                  امنیت
                </a>
              </div>
            </div>
            <div className="mt-8 pt-8 border-t border-gray-100 text-center text-dark-400">
              <p>© {new Date().getFullYear()} ملی‌گلد. تمامی حقوق محفوظ است.</p>
            </div>
        </div>
        </footer>
      </main>
    </>
  );
} 