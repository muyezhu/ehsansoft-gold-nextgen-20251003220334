"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Search, Clock, ChevronLeft, BookOpen, Video, FileText, TrendingUp, Users, Filter } from 'lucide-react';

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

// Mock articles data
const ARTICLES: AcademyArticle[] = [
  {
    id: 'article-1',
    title: 'راهنمای جامع برای شروع سرمایه‌گذاری در طلا',
    slug: 'comprehensive-guide-gold-investment',
    excerpt: 'در این مقاله با اصول اولیه سرمایه‌گذاری در طلا آشنا می‌شوید و یاد می‌گیرید چگونه سرمایه‌گذاری خود را شروع کنید.',
    coverImage: 'https://via.placeholder.com/800x450',
    category: 'basics',
    tags: ['سرمایه‌گذاری', 'طلا', 'مبتدی'],
    readTime: 10,
    publishedAt: '2025-04-15',
    popular: true,
  },
  {
    id: 'article-2',
    title: 'استراتژی‌های خرید و فروش طلا برای سود بیشتر',
    slug: 'gold-trading-strategies',
    excerpt: 'در این مقاله با استراتژی‌های حرفه‌ای برای خرید و فروش طلا آشنا می‌شوید که می‌تواند به افزایش سود شما کمک کند.',
    coverImage: 'https://via.placeholder.com/800x450',
    category: 'strategies',
    tags: ['استراتژی', 'سود', 'معامله'],
    readTime: 15,
    publishedAt: '2025-04-10',
    popular: true,
  },
  {
    id: 'article-3',
    title: 'چگونه از نوسانات قیمت طلا به نفع خود استفاده کنیم؟',
    slug: 'gold-price-fluctuations',
    excerpt: 'نوسانات قیمت طلا می‌تواند فرصت‌های خوبی برای سرمایه‌گذاری ایجاد کند. در این مقاله یاد می‌گیرید چگونه از این نوسانات به نفع خود استفاده کنید.',
    coverImage: 'https://via.placeholder.com/800x450',
    category: 'strategies',
    tags: ['نوسانات', 'قیمت', 'تحلیل'],
    readTime: 8,
    publishedAt: '2025-04-05',
    popular: false,
  },
  {
    id: 'article-4',
    title: 'راهنمای استفاده از ابزارهای خرید و فروش خودکار در ملی‌گلد',
    slug: 'automatic-trading-tools-guide',
    excerpt: 'با استفاده از ابزارهای خرید و فروش خودکار در ملی‌گلد، می‌توانید معاملات خود را بهینه‌سازی کنید. در این راهنما با نحوه استفاده از این ابزارها آشنا می‌شوید.',
    coverImage: 'https://via.placeholder.com/800x450',
    category: 'guides',
    tags: ['ابزار', 'خودکار', 'معامله'],
    readTime: 12,
    publishedAt: '2025-03-28',
    popular: false,
  },
  {
    id: 'article-5',
    title: 'بررسی تأثیر عوامل اقتصادی جهانی بر قیمت طلا',
    slug: 'global-economic-factors-gold-price',
    excerpt: 'در این مقاله به بررسی عوامل اقتصادی جهانی که بر قیمت طلا تأثیر می‌گذارند می‌پردازیم و نحوه تحلیل این عوامل را آموزش می‌دهیم.',
    coverImage: 'https://via.placeholder.com/800x450',
    category: 'market-analysis',
    tags: ['اقتصاد', 'جهانی', 'تحلیل'],
    readTime: 18,
    publishedAt: '2025-03-20',
    popular: true,
  },
  {
    id: 'article-6',
    title: 'آموزش ویدیویی: نحوه ثبت سفارش خرید و فروش در ملی‌گلد',
    slug: 'video-tutorial-order-placement',
    excerpt: 'در این ویدیو، مراحل ثبت سفارش خرید و فروش در پلتفرم ملی‌گلد را به صورت گام به گام آموزش می‌دهیم.',
    coverImage: 'https://via.placeholder.com/800x450',
    category: 'video-tutorials',
    tags: ['ویدیو', 'آموزش', 'سفارش'],
    readTime: 5,
    publishedAt: '2025-03-15',
    popular: false,
  },
  {
    id: 'article-7',
    title: 'تجربیات موفق سرمایه‌گذاران طلا: مصاحبه با ۵ سرمایه‌گذار برتر',
    slug: 'successful-investors-interviews',
    excerpt: 'در این مقاله، تجربیات ۵ سرمایه‌گذار موفق در بازار طلا را بررسی می‌کنیم و نکات کلیدی موفقیت آن‌ها را به اشتراک می‌گذاریم.',
    coverImage: 'https://via.placeholder.com/800x450',
    category: 'community',
    tags: ['تجربه', 'مصاحبه', 'موفقیت'],
    readTime: 20,
    publishedAt: '2025-03-10',
    popular: true,
  },
  {
    id: 'article-8',
    title: 'چگونه پورتفوی متنوعی از طلا و سایر فلزات گرانبها داشته باشیم؟',
    slug: 'diverse-portfolio-precious-metals',
    excerpt: 'تنوع‌بخشی به پورتفوی سرمایه‌گذاری یکی از اصول مهم در کاهش ریسک است. در این مقاله، روش‌های ایجاد پورتفوی متنوع از طلا و سایر فلزات گرانبها را بررسی می‌کنیم.',
    coverImage: 'https://via.placeholder.com/800x450',
    category: 'strategies',
    tags: ['پورتفوی', 'تنوع', 'ریسک'],
    readTime: 14,
    publishedAt: '2025-03-05',
    popular: false,
  },
];

export default function AcademyPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [filteredArticles, setFilteredArticles] = useState<AcademyArticle[]>(ARTICLES);
  const [popularArticles, setPopularArticles] = useState<AcademyArticle[]>([]);

  // Filter articles based on search query and active category
  useEffect(() => {
    let filtered = ARTICLES;
    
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
  }, [searchQuery, activeCategory]);

  // Get popular articles
  useEffect(() => {
    setPopularArticles(ARTICLES.filter((article) => article.popular));
  }, []);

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
              className="text-sm text-red-600 mr-2 hover:text-red-800"
            >
              پاک کردن فیلترها
            </button>
          </div>
        )}
      </div>

      {/* Featured content */}
      {!searchQuery && !activeCategory && (
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6">محتوای ویژه</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {popularArticles.slice(0, 3).map((article) => (
              <Link
                key={article.id}
                href={`/academy/${article.slug}`}
                className="block group"
              >
                <div className="relative h-48 mb-4 overflow-hidden rounded-lg">
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10"></div>
                  <Image
                    src={article.coverImage}
                    alt={article.title}
                    width={800}
                    height={450}
                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                  />
                  <div className="absolute bottom-4 left-4 right-4 z-20">
                    <div className="bg-primary/90 text-white text-xs px-2 py-1 rounded inline-block mb-2">
                      {CATEGORIES.find((cat) => cat.id === article.category)?.name}
                    </div>
                    <h3 className="text-white font-bold text-lg">{article.title}</h3>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Categories */}
      <div className="mb-10">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">دسته‌بندی‌ها</h2>
          <button
            onClick={clearFilters}
            className="text-blue-600 hover:text-blue-800 flex items-center text-sm"
          >
            <Filter className="w-4 h-4 ml-1" />
            مشاهده همه
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((category) => (
            <button
              key={category.id}
              onClick={() => setActiveCategory(category.id === activeCategory ? null : category.id)}
              className={`
                flex items-start p-4 rounded-lg transition-colors text-right
                ${category.id === activeCategory
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-800 hover:bg-gray-100'
                } border border-gray-200 shadow-sm
              `}
            >
              <div className={`p-2 rounded-full mr-3 ${
                category.id === activeCategory 
                  ? 'bg-white/20' 
                  : 'bg-blue-100'
              }`}>
                <span className={category.id === activeCategory ? 'text-white' : 'text-blue-600'}>
                  {category.icon}
                </span>
              </div>
              <div>
                <h3 className="font-medium mb-1">{category.name}</h3>
                <p className={`text-sm ${
                  category.id === activeCategory ? 'text-white/80' : 'text-gray-600'
                }`}>
                  {category.description}
                </p>
                <span className={`text-xs mt-2 inline-block ${
                  category.id === activeCategory ? 'text-white/70' : 'text-gray-500'
                }`}>
                  {category.count} مقاله
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Articles listing */}
      <div className="mb-10">
        <h2 className="text-2xl font-bold mb-6">
          {activeCategory 
            ? `${CATEGORIES.find((cat) => cat.id === activeCategory)?.name} (${filteredArticles.length})`
            : `همه مقالات (${filteredArticles.length})`}
        </h2>
        
        {filteredArticles.length === 0 ? (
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredArticles.map((article) => (
              <Link
                key={article.id}
                href={`/academy/${article.slug}`}
                className="block bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="relative h-48">
                  <Image
                    src={article.coverImage}
                    alt={article.title}
                    width={800}
                    height={450}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 right-2 bg-white text-xs px-2 py-1 rounded-full text-gray-700">
                    {CATEGORIES.find((cat) => cat.id === article.category)?.name}
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-lg mb-2 line-clamp-2">{article.title}</h3>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-3">{article.excerpt}</p>
                  <div className="flex justify-between items-center text-xs text-gray-500">
                    <div className="flex items-center">
                      <Clock className="w-4 h-4 ml-1" />
                      {article.readTime} دقیقه مطالعه
                    </div>
                    <div>{formatDate(article.publishedAt)}</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Newsletter subscription */}
      <div className="bg-blue-50 rounded-lg p-6 md:p-8 border border-blue-100 mb-10">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-xl md:text-2xl font-bold mb-3 text-blue-800">عضویت در خبرنامه آکادمی ملی‌گلد</h2>
          <p className="text-blue-700 mb-6">
            با عضویت در خبرنامه ما، جدیدترین مقالات آموزشی و تحلیل‌های بازار طلا را دریافت کنید.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              placeholder="ایمیل خود را وارد کنید..."
              className="flex-1 px-4 py-3 rounded-lg border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              عضویت در خبرنامه
            </button>
          </div>
        </div>
      </div>

      {/* Popular tags */}
      <div className="mb-10">
        <h2 className="text-2xl font-bold mb-4">برچسب‌های محبوب</h2>
        <div className="flex flex-wrap gap-2">
          {Array.from(new Set(ARTICLES.flatMap(article => article.tags))).map(tag => (
            <button
              key={tag}
              onClick={() => setSearchQuery(tag)}
              className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-3 py-1 rounded-full text-sm transition-colors"
            >
              #{tag}
            </button>
          ))}
        </div>
      </div>

      {/* Call to action */}
      <div className="text-center">
        <h2 className="text-xl font-bold mb-4">نیاز به راهنمایی بیشتر دارید؟</h2>
        <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
          کارشناسان ما آماده پاسخگویی به سوالات شما هستند. همچنین می‌توانید در وبینارهای رایگان ما شرکت کنید.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/contact"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            تماس با کارشناسان
          </Link>
          <Link
            href="/academy/webinars"
            className="px-6 py-3 bg-gray-100 text-gray-800 rounded-lg hover:bg-gray-200 transition-colors"
          >
            مشاهده وبینارها
          </Link>
        </div>
      </div>
    </div>
  );
}
