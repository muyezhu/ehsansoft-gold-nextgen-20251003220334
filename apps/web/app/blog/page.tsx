"use client";

import { useState } from "react";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { Search, Clock, ArrowLeft, Calendar, User, MessageCircle, Tag } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

// Blog post type definition
type BlogPost = {
  id: number;
  title: string;
  excerpt: string;
  content: string;
  image: string;
  category: string;
  publishDate: string;
  author: string;
  comments: number;
  tags: string[];
};

// Sample blog data
const blogPosts: BlogPost[] = [
  {
    id: 1,
    title: "آینده قیمت طلا در سال ۲۰۲۴ چگونه خواهد بود؟",
    excerpt: "بررسی عوامل موثر بر قیمت جهانی طلا و پیش‌بینی روند بازار در سال ۲۰۲۴",
    content: "",
    image: "https://images.unsplash.com/photo-1610375461369-d613b564bad9?q=80&w=2070",
    category: "تحلیل بازار",
    publishDate: "۱۵ اردیبهشت ۱۴۰۳",
    author: "علی رضایی",
    comments: 24,
    tags: ["طلا", "سرمایه‌گذاری", "تحلیل بازار"],
  },
  {
    id: 2,
    title: "معرفی سرویس خرید زمانی طلا در ملی گلد",
    excerpt: "آشنایی با سرویس جدید خرید اقساطی طلا و شرایط استفاده از آن",
    content: "",
    image: "https://images.unsplash.com/photo-1586861256632-5e31553dbeee?q=80&w=2070",
    category: "خدمات",
    publishDate: "۸ اردیبهشت ۱۴۰۳",
    author: "نیما کریمی",
    comments: 18,
    tags: ["خرید زمانی", "طلا", "سرویس جدید"],
  },
  {
    id: 3,
    title: "۵ نکته مهم برای سرمایه‌گذاری امن در طلا و ارز دیجیتال",
    excerpt: "راهنمای کامل برای افزایش امنیت سرمایه‌گذاری در بازارهای مختلف",
    content: "",
    image: "https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?q=80&w=2070",
    category: "آموزشی",
    publishDate: "۲ اردیبهشت ۱۴۰۳",
    author: "مهدی محمدی",
    comments: 42,
    tags: ["امنیت", "سرمایه‌گذاری", "طلا", "ارز دیجیتال"],
  },
  {
    id: 4,
    title: "راهنمای تحویل فیزیکی طلا در شعب ملی گلد",
    excerpt: "آشنایی با فرآیند تحویل طلای خریداری شده در پلتفرم ملی گلد",
    content: "",
    image: "https://images.unsplash.com/photo-1492176273113-2d51f47b23b0?q=80&w=2073",
    category: "راهنما",
    publishDate: "۲۸ فروردین ۱۴۰۳",
    author: "سارا اکبری",
    comments: 15,
    tags: ["تحویل طلا", "راهنما", "شعب"],
  },
  {
    id: 5,
    title: "مقایسه سرمایه‌گذاری در طلا و بازار بورس",
    excerpt: "بررسی مزایا و معایب سرمایه‌گذاری در بازار طلا و بورس اوراق بهادار",
    content: "",
    image: "https://images.unsplash.com/photo-1591994843349-f415893b3a6b?q=80&w=2070",
    category: "مقایسه",
    publishDate: "۲۰ فروردین ۱۴۰۳",
    author: "پویا قاسمی",
    comments: 32,
    tags: ["طلا", "بورس", "سرمایه‌گذاری", "مقایسه"],
  },
  {
    id: 6,
    title: "کیف پول طلای دیجیتال چیست و چگونه کار می‌کند؟",
    excerpt: "آشنایی با مفهوم طلای دیجیتال و نحوه کارکرد کیف پول‌های الکترونیکی",
    content: "",
    image: "https://images.unsplash.com/photo-1559589689-577aabd1db4f?q=80&w=2070",
    category: "آموزشی",
    publishDate: "۱۵ فروردین ۱۴۰۳",
    author: "حسین توکلی",
    comments: 28,
    tags: ["کیف پول", "طلای دیجیتال", "آموزش"],
  },
];

// Popular categories
const categories = [
  { name: "تحلیل بازار", count: 24 },
  { name: "آموزشی", count: 18 },
  { name: "خدمات", count: 15 },
  { name: "راهنما", count: 12 },
  { name: "مقایسه", count: 8 },
  { name: "اخبار", count: 6 },
];

// Popular tags
const popularTags = [
  { name: "طلا", count: 42 },
  { name: "سرمایه‌گذاری", count: 28 },
  { name: "بازار", count: 22 },
  { name: "کیف پول", count: 18 },
  { name: "تحلیل", count: 16 },
  { name: "ارز دیجیتال", count: 14 },
  { name: "امنیت", count: 12 },
  { name: "آموزش", count: 10 },
  { name: "خرید زمانی", count: 8 },
];

// Featured posts
const featuredPosts = blogPosts.slice(0, 3);

export default function BlogPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filteredPosts = blogPosts.filter((post) => {
    const matchesSearch = searchTerm.trim() === "" || 
      post.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
      post.excerpt.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = selectedCategory === null || post.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-7xl mx-auto">
            {/* Hero Section */}
            <div className="mb-12 relative rounded-3xl overflow-hidden">
              {/* Hero Background */}
              <div className="relative h-80 sm:h-96 bg-gradient-to-r from-primary to-purple-700">
                <div className="absolute inset-0 bg-opacity-70 flex items-center justify-center p-8">
                  <div className="max-w-3xl text-center text-white relative z-10">
                    <h1 className="text-3xl md:text-4xl font-bold mb-4">وبلاگ ملی گلد</h1>
                    <p className="text-lg opacity-90 mb-8">
                      آخرین مقالات، تحلیل‌ها و اخبار بازار طلا و سرمایه‌گذاری
                    </p>
                    
                    {/* Search Box */}
                    <div className="relative max-w-xl mx-auto">
                      <input
                        type="text"
                        placeholder="جستجو در مقالات..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full px-5 py-3 rounded-full bg-white/10 backdrop-blur-sm border border-white/30 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50"
                      />
                      <button className="absolute left-3 top-1/2 transform -translate-y-1/2">
                        <Search className="w-5 h-5 text-white" />
                      </button>
                    </div>
                  </div>
                </div>
                
                {/* Decorative Elements */}
                <div className="absolute -right-20 -top-20 w-64 h-64 bg-white/10 rounded-full"></div>
                <div className="absolute left-20 bottom-10 w-40 h-40 bg-white/10 rounded-full"></div>
                <div className="absolute right-1/3 bottom-5 w-20 h-20 bg-white/10 rounded-full"></div>
              </div>
            </div>
            
            {/* Featured Articles */}
            <div className="mb-16">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold">مقالات ویژه</h2>
                <Link href="#all-posts" className="text-primary flex items-center hover:underline">
                  <span>مشاهده همه مقالات</span>
                  <ArrowLeft className="w-4 h-4 mr-1" />
                </Link>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {featuredPosts.map((post) => (
                  <div key={post.id} className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                    <div className="relative h-48 overflow-hidden">
                      {/* TODO: Add 'images.unsplash.com' to next.config.js image domains */}
                      <Image
                        src={post.image} 
                        alt={post.title}
                        fill
                        style={{ objectFit: 'cover' }}
                        className="transition-transform hover:scale-105 duration-500"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      />
                      <div className="absolute top-4 right-4 bg-primary/90 text-white text-xs font-medium px-3 py-1 rounded-full">
                        {post.category}
                      </div>
                    </div>
                    <div className="p-5">
                      <h3 className="font-bold text-lg mb-2 line-clamp-2">
                        <Link href={`/blog/${post.id}`} className="hover:text-primary transition-colors">
                          {post.title}
                        </Link>
                      </h3>
                      <p className="text-gray-600 text-sm mb-4 line-clamp-2">{post.excerpt}</p>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 ml-1" />
                          <span>{post.publishDate}</span>
                        </div>
                        <div className="flex items-center">
                          <MessageCircle className="w-4 h-4 ml-1" />
                          <span>{post.comments}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="all-posts">
              {/* Blog Posts */}
              <div className="lg:col-span-2">
                <div className="mb-8">
                  <h2 className="text-2xl font-bold mb-2">همه مقالات</h2>
                  <p className="text-gray-600">
                    {filteredPosts.length} مقاله {selectedCategory ? `در دسته ${selectedCategory}` : ""}
                  </p>
                </div>
                
                {/* Category Pills */}
                <div className="flex flex-wrap gap-2 mb-8">
                  <button
                    onClick={() => setSelectedCategory(null)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                      selectedCategory === null 
                        ? "bg-primary text-white" 
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    همه
                  </button>
                  
                  {categories.map((category) => (
                    <button
                      key={category.name}
                      onClick={() => setSelectedCategory(category.name)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                        selectedCategory === category.name 
                          ? "bg-primary text-white" 
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
                
                {/* Posts List */}
                <div className="space-y-8">
                  {filteredPosts.length > 0 ? (
                    filteredPosts.map((post) => (
                      <div key={post.id} className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row">
                        <div className="md:w-1/3 h-48 md:h-auto relative">
                          {/* TODO: Add 'images.unsplash.com' to next.config.js image domains */}
                          <Image
                            src={post.image} 
                            alt={post.title}
                            fill
                            style={{ objectFit: 'cover' }}
                            sizes="(max-width: 768px) 100vw, 33vw"
                          />
                          <div className="absolute top-4 right-4 bg-primary/90 text-white text-xs font-medium px-3 py-1 rounded-full">
                            {post.category}
                          </div>
                        </div>
                        <div className="md:w-2/3 p-6">
                          <h3 className="font-bold text-xl mb-3">
                            <Link href={`/blog/${post.id}`} className="hover:text-primary transition-colors">
                              {post.title}
                            </Link>
                          </h3>
                          <p className="text-gray-600 mb-4">{post.excerpt}</p>
                          <div className="flex flex-wrap gap-2 mb-4">
                            {post.tags.map((tag) => (
                              <span key={tag} className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-xs">
                                {tag}
                              </span>
                            ))}
                          </div>
                          <div className="flex items-center justify-between text-sm text-gray-500">
                            <div className="flex items-center">
                              <User className="w-4 h-4 ml-1" />
                              <span>{post.author}</span>
                            </div>
                            <div className="flex items-center">
                              <Calendar className="w-4 h-4 ml-1" />
                              <span>{post.publishDate}</span>
                            </div>
                            <div className="flex items-center">
                              <MessageCircle className="w-4 h-4 ml-1" />
                              <span>{post.comments} دیدگاه</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="bg-white rounded-xl p-8 text-center">
                      <p className="text-gray-600">هیچ مقاله‌ای یافت نشد.</p>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Sidebar */}
              <div className="lg:col-span-1 space-y-8">
                {/* Categories */}
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="font-bold text-lg mb-4">دسته‌بندی‌ها</h3>
                  <div className="space-y-3">
                    {categories.map((category) => (
                      <div key={category.name} className="flex items-center justify-between">
                        <button 
                          onClick={() => setSelectedCategory(category.name)} 
                          className="text-gray-700 hover:text-primary transition-colors"
                        >
                          {category.name}
                        </button>
                        <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
                          {category.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Popular Tags */}
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="font-bold text-lg mb-4">برچسب‌های محبوب</h3>
                  <div className="flex flex-wrap gap-2">
                    {popularTags.map((tag) => (
                      <span 
                        key={tag.name} 
                        className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm hover:bg-gray-200 cursor-pointer transition-colors"
                      >
                        {tag.name}
                      </span>
                    ))}
                  </div>
                </div>
                
                {/* Recent Posts */}
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="font-bold text-lg mb-4">آخرین مقالات</h3>
                  <div className="space-y-4">
                    {blogPosts.slice(0, 4).map((post) => (
                      <div key={post.id} className="flex items-start">
                        <div className="relative w-16 h-16 rounded-lg overflow-hidden shrink-0 ml-3"> {/* Added relative positioning */}
                          {/* TODO: Add 'images.unsplash.com' to next.config.js image domains */}
                          <Image
                            src={post.image} 
                            alt={post.title}
                            fill
                            style={{ objectFit: 'cover' }}
                            sizes="64px" // Small fixed size
                          />
                        </div>
                        <div>
                          <h4 className="font-medium text-sm mb-1 line-clamp-2">
                            <Link href={`/blog/${post.id}`} className="hover:text-primary transition-colors">
                              {post.title}
                            </Link>
                          </h4>
                          <div className="flex items-center text-xs text-gray-500">
                            <Calendar className="w-3 h-3 ml-1" />
                            <span>{post.publishDate}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Newsletter */}
                <div className="bg-gradient-to-r from-primary to-purple-700 rounded-xl shadow-sm p-6 text-white">
                  <h3 className="font-bold text-lg mb-2">عضویت در خبرنامه</h3>
                  <p className="text-white/80 text-sm mb-4">
                    برای دریافت آخرین مقالات و تحلیل‌های بازار طلا در خبرنامه ما عضو شوید
                  </p>
                  <form className="space-y-3">
                    <input 
                      type="email" 
                      placeholder="ایمیل خود را وارد کنید"
                      className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 placeholder-white/60 text-white focus:outline-none focus:ring-2 focus:ring-white/50"
                    />
                    <button className="w-full bg-white text-primary font-medium py-2 rounded-lg hover:bg-white/90 transition-colors">
                      عضویت
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 