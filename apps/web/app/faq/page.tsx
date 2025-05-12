"use client";

import React, { useState, useEffect } from 'react';
import { Search, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { allFAQs } from 'contentlayer/generated';

// Enable Incremental Static Regeneration with a 1 hour revalidation period
export const revalidate = 3600;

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

// Convert Contentlayer FAQ documents to our format
function getContentLayerFAQs(): FAQItem[] {
  if (!allFAQs || allFAQs.length === 0) {
    return [];
  }

  return allFAQs.flatMap((doc) => {
    // Extract questions from markdown headings
    const content = doc.body.raw;
    const questions = content.match(/^## (.+)$/gm) || [];
    
    return questions.map((q, index) => {
      const question = q.replace(/^## /, '').trim();
      
      // Find the start of the question
      const startIndex = content.indexOf(q);
      
      // Find the end of the answer (next heading or end of content)
      const nextQuestionMatch = content.indexOf('\n## ', startIndex + q.length);
      const endIndex = nextQuestionMatch > -1 ? nextQuestionMatch : content.length;
      
      // Extract the answer content
      const answer = content
        .substring(startIndex + q.length, endIndex)
        .trim();
      
      return {
        id: `${doc.slug}-q${index + 1}`,
        question,
        answer,
        category: doc.category,
        tags: doc.tags || [],
        views: Math.floor(Math.random() * 1000) + 100, // Mock view count
      };
    });
  });
}

export default function FAQPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [expandedQuestions, setExpandedQuestions] = useState<string[]>([]);
  const [filteredFAQs, setFilteredFAQs] = useState<FAQItem[]>([]);
  const [mostViewedFAQs, setMostViewedFAQs] = useState<FAQItem[]>([]);
  const [faqData, setFaqData] = useState<FAQItem[]>([]);
  
  // Initialize FAQ data from Contentlayer
  useEffect(() => {
    const contentLayerFAQs = getContentLayerFAQs();
    setFaqData(contentLayerFAQs.length > 0 ? contentLayerFAQs : FAQ_DATA);
  }, []);

  // Filter FAQs based on search query and active category
  useEffect(() => {
    let filtered = faqData;
    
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
  }, [searchQuery, activeCategory, faqData]);

  // Get most viewed FAQs
  useEffect(() => {
    if (faqData.length > 0) {
      const sorted = [...faqData].sort((a, b) => b.views - a.views);
      setMostViewedFAQs(sorted.slice(0, 3));
    }
  }, [faqData]);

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

      {/* Category Links - using MDX documents */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
        {allFAQs.map((faq) => {
          const category = CATEGORIES.find((cat) => cat.id === faq.category);
          
          return (
            <Link 
              key={faq.slug}
              href={`/faq/${faq.slug}`}
              className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start">
                <div className="flex-shrink-0 text-primary">
                  {category?.icon || (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-gray-900">{faq.title}</h3>
                  <p className="mt-1 text-sm text-gray-500">{faq.excerpt}</p>
                </div>
              </div>
              <div className="mt-6 flex items-center">
                <div className="text-sm text-gray-500">مشاهده سوالات</div>
                <div className="ml-1">
                  <ExternalLink className="h-4 w-4 text-primary" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Search and filters */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-grow">
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              className="block w-full border-gray-300 rounded-lg pr-10 focus:ring-primary focus:border-primary p-3"
              placeholder="جستجوی سوالات متداول..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.keys(CATEGORIES).length > 0 && 
              CATEGORIES.map((category) => (
                <button
                  key={category.id}
                  className={`px-4 py-2 rounded-lg text-sm font-medium ${
                    activeCategory === category.id
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  onClick={() => setActiveCategory(
                    activeCategory === category.id ? null : category.id
                  )}
                >
                  {category.name}
                </button>
              ))
            }
            {(searchQuery || activeCategory) && (
              <button
                className="px-4 py-2 rounded-lg text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200"
                onClick={clearFilters}
              >
                پاک کردن فیلترها
              </button>
            )}
          </div>
        </div>
      </div>

      {/* FAQ List */}
      {filteredFAQs.length > 0 ? (
        <div className="bg-white rounded-xl shadow-sm divide-y">
          {filteredFAQs.map((faq) => (
            <div key={faq.id} className="p-6">
              <button
                className="flex justify-between items-start w-full text-right"
                onClick={() => toggleQuestion(faq.id)}
              >
                <h3 className="text-lg font-medium text-gray-900">{faq.question}</h3>
                <div className="ml-4 flex-shrink-0">
                  {expandedQuestions.includes(faq.id) ? (
                    <ChevronUp className="h-6 w-6 text-gray-500" />
                  ) : (
                    <ChevronDown className="h-6 w-6 text-gray-500" />
                  )}
                </div>
              </button>
              
              {expandedQuestions.includes(faq.id) && (
                <div className="mt-4">
                  <div className="text-gray-700 space-y-2" 
                    dangerouslySetInnerHTML={{ __html: faq.answer.replace(/\n/g, '<br />') }} 
                  />
                  
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {/* Category badge */}
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                      {CATEGORIES.find(cat => cat.id === faq.category)?.name || faq.category}
                    </span>
                    
                    {/* Tags */}
                    {faq.tags.map((tag) => (
                      <span key={tag} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">هیچ سوالی یافت نشد</h3>
          <p className="text-gray-600">
            لطفاً عبارت جستجو را تغییر دهید یا فیلترها را پاک کنید.
          </p>
        </div>
      )}
    </div>
  );
}

// Fallback FAQ data if Contentlayer data is not available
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
  }
];
