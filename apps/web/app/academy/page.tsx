"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { Search, Clock, ChevronLeft, BookOpen, Video, FileText, TrendingUp, Users, Filter } from 'lucide-react';
import { allAcademyArticles } from 'contentlayer/generated';

// Types for Academy content
interface AcademyArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  coverImage: string;
  category: string;
  tags: string[];
  readTime: number;
  publishedAt: string;
  popular: boolean;
  url: string;
}

interface AcademyCategory {
  id: string;
  name: string;
  description: string;
  count: number;
  icon: React.ReactNode;
}

// Define categories
const CATEGORIES: AcademyCategory[] = [
  {
    id: 'basics',
    name: 'مبانی سرمایه‌گذاری در طلا',
    description: 'اصول اولیه سرمایه‌گذاری در طلا برای مبتدیان',
    count: 8,
    icon: <BookOpen className="w-6 h-6" />,
  },
  {
    id: 'strategies',
    name: 'استراتژی‌های معاملاتی',
    description: 'روش‌های حرفه‌ای برای خرید و فروش طلا',
    count: 12,
    icon: <TrendingUp className="w-6 h-6" />,
  },
  {
    id: 'guides',
    name: 'راهنمای کاربردی',
    description: 'راهنمای استفاده از امکانات ملی‌گلد',
    count: 10,
    icon: <FileText className="w-6 h-6" />,
  },
  {
    id: 'video-tutorials',
    name: 'آموزش‌های ویدیویی',
    description: 'ویدیوهای آموزشی برای استفاده بهتر از پلتفرم',
    count: 6,
    icon: <Video className="w-6 h-6" />,
  },
  {
    id: 'market-analysis',
    name: 'تحلیل بازار',
    description: 'بررسی روندها و اخبار تأثیرگذار بر بازار طلا',
    count: 14,
    icon: <TrendingUp className="w-6 h-6" />,
  },
  {
    id: 'community',
    name: 'انجمن سرمایه‌گذاران',
    description: 'تجربیات و دیدگاه‌های سرمایه‌گذاران موفق',
    count: 7,
    icon: <Users className="w-6 h-6" />,
  },
];

// Transform contentlayer data to our AcademyArticle format
const mapContentLayerToArticles = (): AcademyArticle[] => {
  return allAcademyArticles.map(article => ({
    id: article._id,
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    coverImage: article.coverImage,
    category: article.category,
    tags: article.tags,
    readTime: article.readTime,
    publishedAt: new Date(article.publishedAt).toISOString(),
    popular: article.popular,
    url: article.url
  }));
};

export default function AcademyPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [filteredArticles, setFilteredArticles] = useState<AcademyArticle[]>([]);
  const [popularArticles, setPopularArticles] = useState<AcademyArticle[]>([]);
  const [articles, setArticles] = useState<AcademyArticle[]>([]);

  // Initialize with contentlayer data
  useEffect(() => {
    const articleData = mapContentLayerToArticles();
    setArticles(articleData);
    setFilteredArticles(articleData);
    setPopularArticles(articleData.filter(article => article.popular));
  }, []);

  // Filter articles based on search query and active category
  useEffect(() => {
    let filtered = articles;
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (article) =>
          article.title.toLowerCase().includes(query) ||
          article.excerpt.toLowerCase().includes(query) ||
          article.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }
    
    if (activeCategory) {
      filtered = filtered.filter((article) => article.category === activeCategory);
    }
    
    setFilteredArticles(filtered);
  }, [searchQuery, activeCategory, articles]);

  // Format published date
  const formatDate = (dateString: string) => {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(dateString));
  };

  // Clear filters
  const clearFilters = () => {
    setSearchQuery('');
    setActiveCategory(null);
  };

  // Update category counts based on actual article data
  const getCategoryCount = (categoryId: string) => {
    return articles.filter(article => article.category === categoryId).length;
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold mb-4">آکادمی ملی‌گلد</h1>
        <p className="text-gray-600 max-w-3xl mx-auto">
          مقالات آموزشی، راهنماها و استراتژی‌های سرمایه‌گذاری در طلا. 
          با مطالعه این محتوا می‌توانید به سرمایه‌گذار آگاه‌تری تبدیل شوید.
        </p>
      </div>

      {/* Search bar */}
      <div className="relative max-w-2xl mx-auto mb-10">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجوی محتوای آموزشی..."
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
              className="text-sm text-blue-600 hover:text-blue-800 mr-2"
            >
              پاک کردن
            </button>
          </div>
        )}
      </div>

      {/* Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
        {CATEGORIES.map((category) => (
          <div
            key={category.id}
            onClick={() => setActiveCategory(category.id === activeCategory ? null : category.id)}
            className={`p-6 rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition duration-300 cursor-pointer ${
              activeCategory === category.id ? 'border-blue-500 bg-blue-50' : ''
            }`}
          >
            <div className="flex items-center mb-3">
              <div className={`p-3 rounded-full ${
                activeCategory === category.id ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
              }`}>
                {category.icon}
              </div>
              <div className="mr-4">
                <h3 className="text-lg font-semibold">{category.name}</h3>
                <p className="text-sm text-gray-600">{category.description}</p>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500">
                {getCategoryCount(category.id)} مقاله
              </span>
              <span className={`text-sm ${
                activeCategory === category.id ? 'text-blue-600' : 'text-gray-500'
              }`}>
                {activeCategory === category.id ? 'حذف فیلتر' : 'مشاهده مقالات'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Popular Articles */}
      {!activeCategory && !searchQuery && popularArticles.length > 0 && (
        <div className="mb-12">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">محبوب‌ترین مقالات</h2>
            <Link href="/academy?filter=popular" className="text-blue-600 hover:text-blue-800 flex items-center">
              مشاهده همه <ChevronLeft size={16} className="mr-1" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {popularArticles.slice(0, 3).map((article) => (
              <Link key={article.id} href={article.url || `/academy/${article.slug}`} className="group">
                <div className="bg-white rounded-lg shadow-md overflow-hidden transition-transform group-hover:shadow-lg group-hover:-translate-y-1 duration-300">
                  <div className="relative h-48">
                    <OptimizedImage
                      src={article.coverImage}
                      alt={article.title}
                      fill
                      className="object-cover"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                    <div className="absolute top-3 right-3 bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
                      محبوب
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center mb-2">
                      <span className="bg-blue-100 text-blue-800 text-xs px-2.5 py-0.5 rounded-full">
                        {CATEGORIES.find((cat) => cat.id === article.category)?.name}
                      </span>
                      <span className="text-gray-500 text-xs flex items-center mr-3">
                        <Clock className="w-3 h-3 ml-1" />
                        {article.readTime} دقیقه
                      </span>
                    </div>
                    <h3 className="text-xl font-bold mb-2 group-hover:text-blue-600">{article.title}</h3>
                    <p className="text-gray-600 text-sm mb-4 line-clamp-2">{article.excerpt}</p>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-500">
                        {formatDate(article.publishedAt)}
                      </span>
                      <span className="text-blue-600 group-hover:text-blue-800">ادامه مطلب</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* All Articles / Search Results */}
      <div>
        <h2 className="text-2xl font-bold mb-6">
          {searchQuery
            ? `نتایج جستجو برای "${searchQuery}"`
            : activeCategory
            ? `مقالات ${CATEGORIES.find((cat) => cat.id === activeCategory)?.name}`
            : 'همه مقالات'}
        </h2>
        
        {filteredArticles.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <Search className="w-12 h-12 mx-auto" />
            </div>
            <h3 className="text-lg font-medium mb-2">نتیجه‌ای یافت نشد</h3>
            <p className="text-gray-600">
              متأسفانه هیچ مقاله‌ای با معیارهای جستجوی شما یافت نشد. لطفاً با عبارت دیگری جستجو کنید یا فیلترها را تغییر دهید.
            </p>
            {(searchQuery || activeCategory) && (
              <button
                onClick={clearFilters}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition"
              >
                پاک کردن فیلترها
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredArticles.map((article) => (
              <Link key={article.id} href={article.url || `/academy/${article.slug}`} className="group">
                <div className="bg-white rounded-lg shadow-md overflow-hidden transition-transform group-hover:shadow-lg group-hover:-translate-y-1 duration-300">
                  <div className="relative h-48">
                    <OptimizedImage
                      src={article.coverImage}
                      alt={article.title}
                      fill
                      className="object-cover"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                    {article.popular && (
                      <div className="absolute top-3 right-3 bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
                        محبوب
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <div className="flex items-center mb-2">
                      <span className="bg-blue-100 text-blue-800 text-xs px-2.5 py-0.5 rounded-full">
                        {CATEGORIES.find((cat) => cat.id === article.category)?.name}
                      </span>
                      <span className="text-gray-500 text-xs flex items-center mr-3">
                        <Clock className="w-3 h-3 ml-1" />
                        {article.readTime} دقیقه
                      </span>
                    </div>
                    <h3 className="text-xl font-bold mb-2 group-hover:text-blue-600">{article.title}</h3>
                    <p className="text-gray-600 text-sm mb-4 line-clamp-2">{article.excerpt}</p>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-500">
                        {formatDate(article.publishedAt)}
                      </span>
                      <span className="text-blue-600 group-hover:text-blue-800">ادامه مطلب</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
