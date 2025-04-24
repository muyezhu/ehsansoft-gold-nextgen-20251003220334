"use client";

import React, { useState, useEffect } from 'react';
import { Search, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import Link from 'next/link';

// Types for our FAQ structure
interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  tags: string[];
  views: number;
}

interface FAQCategory {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
}

// Mock categories with icons
const CATEGORIES: FAQCategory[] = [
  {
    id: 'general',
    name: 'اطلاعات عمومی',
    description: 'پاسخ سوالات متداول درباره ملی‌گلد و خدمات آن',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    id: 'account',
    name: 'حساب کاربری',
    description: 'سوالات مربوط به ثبت نام، ورود و مدیریت حساب',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
  },
  {
    id: 'trading',
    name: 'خرید و فروش',
    description: 'سوالات مربوط به خرید، فروش و معاملات طلا',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    id: 'wallet',
    name: 'کیف پول',
    description: 'سوالات مربوط به کیف پول، شارژ و برداشت',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
      </svg>
    ),
  },
  {
    id: 'physical',
    name: 'تحویل فیزیکی',
    description: 'سوالات مربوط به تحویل فیزیکی طلا',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
      </svg>
    ),
  },
  {
    id: 'security',
    name: 'امنیت و حریم خصوصی',
    description: 'سوالات مربوط به امنیت حساب و اطلاعات شخصی',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    ),
  },
];

// Mock FAQ data
const FAQ_DATA: FAQItem[] = [
  {
    id: 'faq-1',
    question: 'ملی‌گلد چیست؟',
    answer: 'ملی‌گلد یک پلتفرم آنلاین برای خرید، فروش و نگهداری طلا است. با استفاده از ملی‌گلد، شما می‌توانید بدون مراجعه به طلافروشی، طلا خرید و فروش کنید و از امنیت و سهولت معاملات آنلاین بهره‌مند شوید.',
    category: 'general',
    tags: ['معرفی', 'پلتفرم', 'طلا'],
    views: 1245,
  },
  {
    id: 'faq-2',
    question: 'چگونه در ملی‌گلد ثبت‌نام کنم؟',
    answer: 'برای ثبت‌نام در ملی‌گلد، به صفحه اصلی وب‌سایت مراجعه کرده و روی دکمه «ثبت‌نام» کلیک کنید. سپس اطلاعات مورد نیاز مانند نام، شماره تلفن همراه و ایمیل را وارد کنید. پس از تأیید شماره تلفن همراه، می‌توانید حساب کاربری خود را تکمیل کنید.',
    category: 'account',
    tags: ['ثبت‌نام', 'حساب کاربری', 'اکانت'],
    views: 985,
  },
  {
    id: 'faq-3',
    question: 'چگونه می‌توانم طلا خریداری کنم؟',
    answer: 'برای خرید طلا، ابتدا باید وارد حساب کاربری خود شوید. سپس به بخش «خرید طلا» مراجعه کرده و مقدار مورد نظر خود را وارد کنید. پس از تأیید قیمت، می‌توانید با استفاده از روش‌های پرداخت موجود، مبلغ را پرداخت کرده و طلای خود را خریداری کنید.',
    category: 'trading',
    tags: ['خرید', 'طلا', 'معامله'],
    views: 1567,
  },
  {
    id: 'faq-4',
    question: 'آیا می‌توانم طلای خریداری شده را به صورت فیزیکی تحویل بگیرم؟',
    answer: 'بله، شما می‌توانید طلای خریداری شده در ملی‌گلد را به صورت فیزیکی تحویل بگیرید. برای این کار، به بخش «تحویل فیزیکی» مراجعه کرده و درخواست خود را ثبت کنید. پس از بررسی درخواست، کارشناسان ما برای هماهنگی زمان و مکان تحویل با شما تماس خواهند گرفت.',
    category: 'physical',
    tags: ['تحویل فیزیکی', 'طلا'],
    views: 1123,
  },
  {
    id: 'faq-5',
    question: 'چگونه می‌توانم کیف پول خود را شارژ کنم؟',
    answer: 'برای شارژ کیف پول، به بخش «کیف پول» مراجعه کرده و روی گزینه «شارژ کیف پول» کلیک کنید. سپس مبلغ مورد نظر خود را وارد کرده و یکی از روش‌های پرداخت را انتخاب کنید. پس از پرداخت موفق، مبلغ به کیف پول شما اضافه خواهد شد.',
    category: 'wallet',
    tags: ['کیف پول', 'شارژ', 'پرداخت'],
    views: 879,
  },
  {
    id: 'faq-6',
    question: 'چگونه می‌توانم از حساب خود برداشت کنم؟',
    answer: 'برای برداشت از حساب، به بخش «کیف پول» مراجعه کرده و روی گزینه «برداشت» کلیک کنید. سپس مبلغ مورد نظر و اطلاعات حساب بانکی خود را وارد کنید. پس از تأیید، مبلغ درخواستی به حساب شما واریز خواهد شد.',
    category: 'wallet',
    tags: ['کیف پول', 'برداشت', 'حساب بانکی'],
    views: 765,
  },
  {
    id: 'faq-7',
    question: 'آیا ملی‌گلد امن است؟',
    answer: 'بله، ملی‌گلد از بالاترین استانداردهای امنیتی برای حفظ اطلاعات و دارایی‌های کاربران استفاده می‌کند. تمامی تراکنش‌ها رمزنگاری شده و سیستم احراز هویت دو مرحله‌ای برای محافظت از حساب کاربران فعال است. همچنین، طلای خریداری شده توسط کاربران در خزانه‌های امن نگهداری می‌شود و تحت پوشش بیمه قرار دارد.',
    category: 'security',
    tags: ['امنیت', 'حفاظت', 'رمزنگاری'],
    views: 1432,
  },
  {
    id: 'faq-8',
    question: 'چگونه می‌توانم رمز عبور خود را تغییر دهم؟',
    answer: 'برای تغییر رمز عبور، به بخش «تنظیمات حساب کاربری» مراجعه کرده و گزینه «تغییر رمز عبور» را انتخاب کنید. سپس رمز عبور فعلی و رمز عبور جدید را وارد کرده و تأیید کنید.',
    category: 'account',
    tags: ['رمز عبور', 'امنیت', 'حساب کاربری'],
    views: 543,
  },
  {
    id: 'faq-9',
    question: 'قیمت طلا در ملی‌گلد چگونه تعیین می‌شود؟',
    answer: 'قیمت طلا در ملی‌گلد بر اساس قیمت جهانی طلا و نرخ ارز تعیین می‌شود. این قیمت به صورت لحظه‌ای و با توجه به تغییرات بازار به‌روزرسانی می‌شود تا کاربران بتوانند با قیمت واقعی و شفاف معامله کنند.',
    category: 'trading',
    tags: ['قیمت', 'طلا', 'معامله'],
    views: 987,
  },
  {
    id: 'faq-10',
    question: 'چه مقدار طلا می‌توانم خریداری کنم؟',
    answer: 'شما می‌توانید از حداقل 0.1 گرم تا هر مقدار دلخواه طلا خریداری کنید. این امکان به شما اجازه می‌دهد با هر بودجه‌ای که دارید، در بازار طلا سرمایه‌گذاری کنید.',
    category: 'trading',
    tags: ['خرید', 'طلا', 'مقدار'],
    views: 654,
  },
  {
    id: 'faq-11',
    question: 'آیا می‌توانم طلای خود را به صورت خودکار خرید و فروش کنم؟',
    answer: 'بله، ملی‌گلد امکان خرید و فروش خودکار طلا را فراهم می‌کند. با استفاده از این قابلیت، می‌توانید سفارش‌هایی تنظیم کنید که در قیمت‌های مشخص یا در زمان‌های معین به صورت خودکار اجرا شوند.',
    category: 'trading',
    tags: ['خرید خودکار', 'فروش خودکار', 'سفارش'],
    views: 432,
  },
  {
    id: 'faq-12',
    question: 'چگونه می‌توانم با پشتیبانی ملی‌گلد تماس بگیرم؟',
    answer: 'شما می‌توانید از طریق چت آنلاین در وب‌سایت، ارسال ایمیل به info@melligold.com یا تماس با شماره 021-12345678 با پشتیبانی ملی‌گلد در ارتباط باشید. کارشناسان ما در روزهای کاری از ساعت 8 صبح تا 8 شب آماده پاسخگویی به سؤالات شما هستند.',
    category: 'general',
    tags: ['پشتیبانی', 'تماس', 'سوال'],
    views: 876,
  },
];

export default function FAQPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [expandedQuestions, setExpandedQuestions] = useState<string[]>([]);
  const [filteredFAQs, setFilteredFAQs] = useState<FAQItem[]>(FAQ_DATA);
  const [mostViewedFAQs, setMostViewedFAQs] = useState<FAQItem[]>([]);

  // Filter FAQs based on search query and active category
  useEffect(() => {
    let filtered = FAQ_DATA;
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (faq) =>
          faq.question.toLowerCase().includes(query) ||
          faq.answer.toLowerCase().includes(query) ||
          faq.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }
    
    if (activeCategory) {
      filtered = filtered.filter((faq) => faq.category === activeCategory);
    }
    
    setFilteredFAQs(filtered);
  }, [searchQuery, activeCategory]);

  // Get most viewed FAQs
  useEffect(() => {
    const sorted = [...FAQ_DATA].sort((a, b) => b.views - a.views);
    setMostViewedFAQs(sorted.slice(0, 3));
  }, []);

  // Toggle FAQ item expansion
  const toggleQuestion = (id: string) => {
    setExpandedQuestions((prev) =>
      prev.includes(id) ? prev.filter((q) => q !== id) : [...prev, id]
    );
    
    // Track view when expanding
    if (!expandedQuestions.includes(id)) {
      // In a real app, this would be an API call to track views
      console.log(`Tracking view for FAQ: ${id}`);
    }
  };

  // Clear all filters
  const clearFilters = () => {
    setSearchQuery('');
    setActiveCategory(null);
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold mb-4">سوالات متداول</h1>
        <p className="text-gray-600 max-w-3xl mx-auto">
          پاسخ به سوالات رایج درباره ملی‌گلد، خرید و فروش طلا، و سایر خدمات ما. 
          اگر پاسخ سوال خود را پیدا نکردید، می‌توانید با پشتیبانی ما تماس بگیرید.
        </p>
      </div>

      {/* Search bar */}
      <div className="relative max-w-2xl mx-auto mb-10">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجوی سوال..."
            className="w-full py-3 pr-10 pl-4 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
        </div>
        
        {activeCategory && (
          <div className="mt-2 flex items-center">
            <span className="text-sm text-gray-600 ml-2">فیلتر فعال:</span>
            <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
              {CATEGORIES.find((cat) => cat.id === activeCategory)?.name}
            </span>
            <button
              onClick={clearFilters}
              className="text-sm text-red-600 mr-2 hover:text-red-800"
            >
              پاک کردن فیلترها
            </button>
          </div>
        )}
      </div>

      {/* Category selection */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10">
        {CATEGORIES.map((category) => (
          <button
            key={category.id}
            onClick={() => setActiveCategory(category.id === activeCategory ? null : category.id)}
            className={`flex flex-col items-center p-4 rounded-lg transition-colors ${
              category.id === activeCategory
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-800 hover:bg-gray-100'
            } border border-gray-200 shadow-sm`}
          >
            <div className={`mb-2 ${category.id === activeCategory ? 'text-white' : 'text-blue-600'}`}>
              {category.icon}
            </div>
            <h3 className="font-medium text-sm">{category.name}</h3>
          </button>
        ))}
      </div>

      {/* Mobile category dropdown (visible on small screens) */}
      <div className="block md:hidden mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">انتخاب دسته‌بندی</label>
        <select
          value={activeCategory || ''}
          onChange={(e) => setActiveCategory(e.target.value === '' ? null : e.target.value)}
          className="w-full p-2 border border-gray-300 rounded-md"
        >
          <option value="">همه دسته‌بندی‌ها</option>
          {CATEGORIES.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Main FAQ listing */}
        <div className="flex-1">
          {filteredFAQs.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <Search className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium mb-2">نتیجه‌ای یافت نشد</h3>
              <p className="text-gray-600">
                برای جستجوی "{searchQuery}" نتیجه‌ای یافت نشد. لطفاً جستجوی دیگری را امتحان کنید.
              </p>
              <button 
                onClick={clearFilters}
                className="mt-4 text-blue-600 hover:text-blue-800"
              >
                پاک کردن جستجو
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredFAQs.map((faq) => (
                <div 
                  key={faq.id} 
                  className="border border-gray-200 rounded-lg overflow-hidden shadow-sm"
                >
                  <button
                    onClick={() => toggleQuestion(faq.id)}
                    className={`w-full flex justify-between items-center p-4 text-right transition-colors ${
                      expandedQuestions.includes(faq.id) 
                        ? 'bg-blue-50' 
                        : 'bg-white hover:bg-gray-50'
                    }`}
                  >
                    <span className="font-medium">{faq.question}</span>
                    {expandedQuestions.includes(faq.id) ? (
                      <ChevronUp className="flex-shrink-0 w-5 h-5 text-blue-600" />
                    ) : (
                      <ChevronDown className="flex-shrink-0 w-5 h-5 text-gray-400" />
                    )}
                  </button>
                  
                  {expandedQuestions.includes(faq.id) && (
                    <div className="p-4 bg-white border-t border-gray-200">
                      <p className="text-gray-700 mb-4">{faq.answer}</p>
                      <div className="flex flex-wrap gap-2">
                        {faq.tags.map((tag) => (
                          <span 
                            key={tag} 
                            className="bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded-full"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="lg:w-80 space-y-6">
          {/* Most viewed questions */}
          <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
            <h3 className="font-bold text-lg mb-4 text-gray-800">پربازدیدترین سوالات</h3>
            <div className="space-y-3">
              {mostViewedFAQs.map((faq) => (
                <button
                  key={faq.id}
                  onClick={() => {
                    toggleQuestion(faq.id);
                    const element = document.getElementById(faq.id);
                    if (element) {
                      element.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                  className="text-blue-600 hover:text-blue-800 text-right block w-full"
                >
                  {faq.question}
                </button>
              ))}
            </div>
          </div>
          
          {/* Need help section */}
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
            <h3 className="font-bold text-lg mb-2 text-blue-800">پاسخ خود را پیدا نکردید؟</h3>
            <p className="text-blue-700 mb-4 text-sm">
              کارشناسان ما آماده پاسخگویی به سوالات شما هستند. با ما تماس بگیرید.
            </p>
            <Link 
              href="/contact" 
              className="flex items-center justify-center w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              تماس با پشتیبانی
            </Link>
          </div>
          
          {/* Related resources */}
          <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
            <h3 className="font-bold text-lg mb-4 text-gray-800">منابع آموزشی</h3>
            <div className="space-y-2">
              <Link 
                href="/academy" 
                className="flex items-center text-blue-600 hover:text-blue-800"
              >
                <span>آکادمی ملی‌گلد</span>
                <ExternalLink className="w-4 h-4 mr-1" />
              </Link>
              <Link 
                href="/academy/gold-trading-guide" 
                className="flex items-center text-blue-600 hover:text-blue-800"
              >
                <span>راهنمای خرید و فروش طلا</span>
                <ExternalLink className="w-4 h-4 mr-1" />
              </Link>
              <Link 
                href="/academy/investment-strategies" 
                className="flex items-center text-blue-600 hover:text-blue-800"
              >
                <span>استراتژی‌های سرمایه‌گذاری</span>
                <ExternalLink className="w-4 h-4 mr-1" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
