"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, Play, FileText, Award, ChevronRight, Search, Clock, TrendingUp, DollarSign, Shield, BarChart2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

// Types for educational content
type Article = {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: number;
  image: string;
  publishedAt: string;
  featured?: boolean;
};

type Course = {
  id: string;
  title: string;
  description: string;
  level: "beginner" | "intermediate" | "advanced";
  duration: string;
  lessons: number;
  image: string;
  featured?: boolean;
};

export default function AcademyPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  
  // Featured resources
  const featuredResources = [
    {
      id: "gold-101",
      title: "آشنایی با طلا و سرمایه‌گذاری در آن",
      description: "این دوره مقدماتی به شما کمک می‌کند تا با مفاهیم اولیه طلا، انواع آن و روش‌های سرمایه‌گذاری آشنا شوید.",
      image: "https://images.unsplash.com/photo-1610375461369-d613b564ba0b?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      type: "course",
      level: "beginner"
    },
    {
      id: "market-analysis",
      title: "تحلیل بازار طلا: روندها و پیش‌بینی‌ها",
      description: "در این مقاله با روش‌های تحلیل بازار طلا، شناخت روندها و عوامل موثر بر قیمت طلا آشنا می‌شوید.",
      image: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      type: "article",
      readTime: 12
    },
    {
      id: "gold-vs-crypto",
      title: "مقایسه سرمایه‌گذاری در طلا و ارزهای دیجیتال",
      description: "بررسی مزایا و معایب سرمایه‌گذاری در طلا در مقایسه با ارزهای دیجیتال و استراتژی‌های ترکیبی.",
      image: "https://images.unsplash.com/photo-1605792657660-596af9009e82?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      type: "webinar",
      duration: "45 دقیقه"
    }
  ];
  
  // Articles data
  const articles: Article[] = [
    {
      id: "gold-investment-strategies",
      title: "استراتژی‌های سرمایه‌گذاری در طلا برای شرایط تورمی",
      excerpt: "در این مقاله، راهکارهای سرمایه‌گذاری در طلا در شرایط تورمی اقتصاد و نوسانات بازار ارز را بررسی می‌کنیم.",
      category: "سرمایه‌گذاری",
      readTime: 8,
      image: "https://images.unsplash.com/photo-1589758438368-0ad531db3366?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      publishedAt: "2023-11-15",
      featured: true
    },
    {
      id: "gold-types-guide",
      title: "راهنمای جامع انواع طلا: از شمش تا طلای آب‌شده",
      excerpt: "آشنایی با انواع مختلف طلا از نظر عیار، کاربرد و ارزش سرمایه‌گذاری به همراه مزایا و معایب هر کدام.",
      category: "آموزشی",
      readTime: 10,
      image: "https://images.unsplash.com/photo-1610375461369-d613b564ba0b?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      publishedAt: "2023-10-28"
    },
    {
      id: "gold-market-trends",
      title: "روندهای بازار جهانی طلا در سال جاری",
      excerpt: "تحلیل روندهای اخیر بازار جهانی طلا و عوامل موثر بر قیمت آن در ماه‌های آینده.",
      category: "تحلیل بازار",
      readTime: 12,
      image: "https://images.unsplash.com/photo-1586864387789-628af9feed72?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      publishedAt: "2023-12-05"
    },
    {
      id: "gold-vs-other-assets",
      title: "مقایسه طلا با سایر دارایی‌های امن در شرایط بحران",
      excerpt: "بررسی عملکرد طلا در مقایسه با دارایی‌های امن دیگر مانند اوراق قرضه دولتی و املاک در شرایط بحران اقتصادی.",
      category: "مقایسه‌ای",
      readTime: 9,
      image: "https://images.unsplash.com/photo-1618044733300-9472054094ee?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      publishedAt: "2023-11-10"
    },
    {
      id: "gold-technical-analysis",
      title: "تحلیل تکنیکال قیمت طلا: الگوها و اندیکاتورهای کلیدی",
      excerpt: "آموزش روش‌های تحلیل تکنیکال در بازار طلا و معرفی اندیکاتورهای مفید برای پیش‌بینی روند قیمت.",
      category: "تحلیل تکنیکال",
      readTime: 15,
      image: "https://images.unsplash.com/photo-1535320903710-d993d3d77d29?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      publishedAt: "2023-12-12"
    },
    {
      id: "gold-tax-implications",
      title: "مالیات بر سرمایه‌گذاری طلا در ایران",
      excerpt: "بررسی جنبه‌های مالیاتی سرمایه‌گذاری در طلا و راهکارهای بهینه‌سازی مالیاتی برای سرمایه‌گذاران.",
      category: "مالی",
      readTime: 7,
      image: "https://images.unsplash.com/photo-1586953208448-b95a79798f07?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      publishedAt: "2023-10-18"
    }
  ];
  
  // Courses data
  const courses: Course[] = [
    {
      id: "gold-fundamentals",
      title: "اصول سرمایه‌گذاری در طلا",
      description: "یک دوره جامع برای مبتدیان که می‌خواهند با اصول پایه بازار طلا و نحوه سرمایه‌گذاری در آن آشنا شوند.",
      level: "beginner",
      duration: "3 ساعت",
      lessons: 12,
      image: "https://images.unsplash.com/photo-1586953208448-b95a79798f07?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
      featured: true
    },
    {
      id: "advanced-gold-trading",
      title: "تکنیک‌های پیشرفته معاملات طلا",
      description: "آموزش استراتژی‌های پیشرفته معاملاتی و تحلیل بازار طلا برای معامله‌گران با تجربه.",
      level: "advanced",
      duration: "5 ساعت",
      lessons: 18,
      image: "https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80"
    },
    {
      id: "diversification-strategies",
      title: "استراتژی‌های متنوع‌سازی سبد سرمایه‌گذاری با طلا",
      description: "در این دوره یاد می‌گیرید چگونه از طلا برای متنوع‌سازی سبد سرمایه‌گذاری خود استفاده کنید.",
      level: "intermediate",
      duration: "2.5 ساعت",
      lessons: 8,
      image: "https://images.unsplash.com/photo-1589758438368-0ad531db3366?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80"
    },
    {
      id: "gold-market-analysis",
      title: "تحلیل بازار طلا و فلزات گرانبها",
      description: "آموزش روش‌های تحلیل بنیادی و تکنیکال بازار طلا و سایر فلزات گرانبها.",
      level: "intermediate",
      duration: "4 ساعت",
      lessons: 14,
      image: "https://images.unsplash.com/photo-1582284540020-8acbe03f4924?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80"
    }
  ];
  
  // Filter content based on search query and active filter
  const filteredArticles = articles.filter(article => {
    const matchesSearch = searchQuery.trim() === "" || 
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.category.toLowerCase().includes(searchQuery.toLowerCase());
      
    return matchesSearch && (activeFilter === "all" || activeFilter === "articles");
  });
  
  const filteredCourses = courses.filter(course => {
    const matchesSearch = searchQuery.trim() === "" || 
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.description.toLowerCase().includes(searchQuery.toLowerCase());
      
    return matchesSearch && (activeFilter === "all" || activeFilter === "courses");
  });

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-dark-500">آکادمی ملی گلد</h1>
              <Link href="/" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به خانه
              </Link>
            </div>
            
            {/* Hero Section */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden mb-8">
              <div className="relative h-48 md:h-64 lg:h-80 bg-primary/10">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-transparent"></div>
                <div className="absolute inset-0 flex items-center p-8 md:p-12">
                  <div className="max-w-2xl">
                    <h2 className="text-2xl md:text-3xl font-bold text-dark-500 mb-4">
                      دانش خود را در زمینه طلا و سرمایه‌گذاری افزایش دهید
                    </h2>
                    <p className="text-dark-400 leading-relaxed">
                      آکادمی ملی گلد با ارائه محتوای آموزشی، تحلیل‌های بازار و دوره‌های تخصصی، به شما کمک می‌کند تا در مسیر سرمایه‌گذاری در طلا موفق‌تر باشید.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Search and Filter */}
            <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* Search */}
                <div className="relative flex-1 md:max-w-md">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="جستجو در محتوای آموزشی..."
                    className="bg-white w-full border border-gray-300 rounded-xl h-12 px-10 focus:outline-none"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <Search className="h-5 w-5 text-dark-300" />
                  </div>
                </div>
                
                {/* Filters */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveFilter("all")}
                    className={`px-4 py-2 rounded-xl whitespace-nowrap ${
                      activeFilter === "all" 
                        ? "bg-primary text-white" 
                        : "bg-gray-100 text-dark-400 hover:bg-gray-200"
                    }`}
                  >
                    همه
                  </button>
                  <button
                    onClick={() => setActiveFilter("articles")}
                    className={`px-4 py-2 rounded-xl whitespace-nowrap flex items-center ${
                      activeFilter === "articles" 
                        ? "bg-primary text-white" 
                        : "bg-gray-100 text-dark-400 hover:bg-gray-200"
                    }`}
                  >
                    <FileText className="h-4 w-4 ml-1" />
                    مقالات
                  </button>
                  <button
                    onClick={() => setActiveFilter("courses")}
                    className={`px-4 py-2 rounded-xl whitespace-nowrap flex items-center ${
                      activeFilter === "courses" 
                        ? "bg-primary text-white" 
                        : "bg-gray-100 text-dark-400 hover:bg-gray-200"
                    }`}
                  >
                    <BookOpen className="h-4 w-4 ml-1" />
                    دوره‌ها
                  </button>
                </div>
              </div>
            </div>
            
            {/* Featured Resources */}
            <div className="mb-10">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-dark-500">محتوای ویژه</h2>
                <Link href="/academy/featured" className="text-primary flex items-center hover:underline text-sm">
                  مشاهده همه
                  <ChevronRight className="h-4 w-4 mr-1" />
                </Link>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {featuredResources.map((resource) => (
                  <div key={resource.id} className="bg-white rounded-2xl shadow-sm overflow-hidden">
                    <div className="relative h-48">
                      {resource.image && (
                        <div className="absolute inset-0">
                          <img 
                            src={resource.image} 
                            alt={resource.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                        </div>
                      )}
                      <div className="absolute bottom-0 right-0 p-4">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                          resource.type === 'course' 
                            ? 'bg-blue-100 text-blue-600' 
                            : resource.type === 'webinar' 
                              ? 'bg-purple-100 text-purple-600' 
                              : 'bg-green-100 text-green-600'
                        }`}>
                          {resource.type === 'course' ? 'دوره آموزشی' : 
                           resource.type === 'webinar' ? 'وبینار' : 'مقاله'}
                        </span>
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-dark-500 mb-2 line-clamp-2">{resource.title}</h3>
                      <p className="text-dark-400 text-sm line-clamp-3 mb-3">{resource.description}</p>
                      <div className="flex items-center text-dark-300 text-xs">
                        {'level' in resource && (
                          <span className="flex items-center">
                            <Award className="h-4 w-4 ml-1" />
                            {resource.level === 'beginner' ? 'مبتدی' : 
                             resource.level === 'intermediate' ? 'متوسط' : 'پیشرفته'}
                          </span>
                        )}
                        {'readTime' in resource && (
                          <span className="flex items-center">
                            <Clock className="h-4 w-4 ml-1" />
                            {resource.readTime} دقیقه مطالعه
                          </span>
                        )}
                        {'duration' in resource && (
                          <span className="flex items-center">
                            <Clock className="h-4 w-4 ml-1" />
                            {resource.duration}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="px-4 pb-4">
                      <Link
                        href={`/academy/${resource.type}/${resource.id}`}
                        className="inline-block text-primary hover:underline text-sm"
                      >
                        مشاهده بیشتر
                        <ChevronRight className="h-4 w-4 mr-1 inline-block" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Articles Section */}
            {(activeFilter === "all" || activeFilter === "articles") && filteredArticles.length > 0 && (
              <div className="mb-10">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-dark-500">مقالات آموزشی</h2>
                  <Link href="/academy/articles" className="text-primary flex items-center hover:underline text-sm">
                    مشاهده همه مقالات
                    <ChevronRight className="h-4 w-4 mr-1" />
                  </Link>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredArticles.map((article) => (
                    <div key={article.id} className="bg-white rounded-2xl shadow-sm overflow-hidden">
                      <div className="relative h-40">
                        {article.image && (
                          <div className="absolute inset-0">
                            <img 
                              src={article.image} 
                              alt={article.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="absolute top-3 right-3">
                          <span className="bg-white/80 text-primary rounded-full px-3 py-1 text-xs">
                            {article.category}
                          </span>
                        </div>
                      </div>
                      <div className="p-4">
                        <h3 className="font-bold text-dark-500 mb-2 line-clamp-2">{article.title}</h3>
                        <p className="text-dark-400 text-sm line-clamp-3 mb-3">{article.excerpt}</p>
                        <div className="flex justify-between items-center">
                          <span className="text-dark-300 text-xs flex items-center">
                            <Clock className="h-4 w-4 ml-1" />
                            {article.readTime} دقیقه مطالعه
                          </span>
                          <Link
                            href={`/academy/article/${article.id}`}
                            className="text-primary hover:underline text-sm"
                          >
                            ادامه مطلب
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Courses Section */}
            {(activeFilter === "all" || activeFilter === "courses") && filteredCourses.length > 0 && (
              <div className="mb-10">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-dark-500">دوره‌های آموزشی</h2>
                  <Link href="/academy/courses" className="text-primary flex items-center hover:underline text-sm">
                    مشاهده همه دوره‌ها
                    <ChevronRight className="h-4 w-4 mr-1" />
                  </Link>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredCourses.map((course) => (
                    <div key={course.id} className="bg-white rounded-2xl shadow-sm overflow-hidden flex flex-col md:flex-row">
                      <div className="relative h-48 md:h-auto md:w-1/3">
                        {course.image && (
                          <div className="absolute inset-0 md:relative md:h-full">
                            <img 
                              src={course.image} 
                              alt={course.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        {course.level && (
                          <div className="absolute top-3 right-3 md:top-3 md:right-3">
                            <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                              course.level === 'beginner' 
                                ? 'bg-green-100 text-green-600' 
                                : course.level === 'intermediate' 
                                  ? 'bg-yellow-100 text-yellow-600' 
                                  : 'bg-red-100 text-red-600'
                            }`}>
                              {course.level === 'beginner' ? 'مبتدی' : 
                               course.level === 'intermediate' ? 'متوسط' : 'پیشرفته'}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="p-4 md:w-2/3 flex flex-col">
                        <h3 className="font-bold text-dark-500 mb-2">{course.title}</h3>
                        <p className="text-dark-400 text-sm mb-3 line-clamp-2 flex-grow">{course.description}</p>
                        <div className="flex flex-wrap items-center gap-3 mb-3">
                          <span className="text-dark-300 text-xs flex items-center">
                            <Clock className="h-4 w-4 ml-1" />
                            {course.duration}
                          </span>
                          <span className="text-dark-300 text-xs flex items-center">
                            <BookOpen className="h-4 w-4 ml-1" />
                            {course.lessons} درس
                          </span>
                        </div>
                        <Link
                          href={`/academy/course/${course.id}`}
                          className="inline-block bg-primary text-white rounded-xl py-2 px-4 text-sm text-center"
                        >
                          مشاهده دوره
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* No Results */}
            {filteredArticles.length === 0 && filteredCourses.length === 0 && (
              <div className="bg-white rounded-2xl shadow-sm p-8 text-center">
                <SearchIcon className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <h2 className="text-lg font-bold text-dark-500 mb-2">نتیجه‌ای یافت نشد</h2>
                <p className="text-dark-400 mb-4">
                  با کلمات کلیدی دیگری جستجو کنید یا فیلترها را تغییر دهید.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setActiveFilter("all");
                  }}
                  className="text-primary hover:underline"
                >
                  پاک کردن فیلترها
                </button>
              </div>
            )}
            
            {/* Learning Paths */}
            <div className="bg-primary/5 rounded-2xl p-6 mb-10">
              <h2 className="text-xl font-bold text-dark-500 mb-6">مسیرهای یادگیری</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-xl p-5 border border-primary/10">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <BookOpen className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-bold text-dark-500 mb-2">مبانی سرمایه‌گذاری در طلا</h3>
                  <p className="text-dark-400 text-sm mb-4">یادگیری مفاهیم پایه و اصول سرمایه‌گذاری در بازار طلا برای تازه‌واردان.</p>
                  <Link href="/academy/paths/basics" className="text-primary hover:underline text-sm flex items-center">
                    شروع مسیر
                    <ChevronRight className="h-4 w-4 mr-1" />
                  </Link>
                </div>
                
                <div className="bg-white rounded-xl p-5 border border-primary/10">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <BarChart2 className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-bold text-dark-500 mb-2">تحلیل بازار طلا</h3>
                  <p className="text-dark-400 text-sm mb-4">آموزش روش‌های تحلیل تکنیکال و بنیادی بازار طلا برای تصمیم‌گیری بهتر.</p>
                  <Link href="/academy/paths/analysis" className="text-primary hover:underline text-sm flex items-center">
                    شروع مسیر
                    <ChevronRight className="h-4 w-4 mr-1" />
                  </Link>
                </div>
                
                <div className="bg-white rounded-xl p-5 border border-primary/10">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <Shield className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-bold text-dark-500 mb-2">محافظت از سرمایه</h3>
                  <p className="text-dark-400 text-sm mb-4">استراتژی‌های استفاده از طلا برای محافظت از سرمایه در برابر تورم و نوسانات ارزی.</p>
                  <Link href="/academy/paths/protection" className="text-primary hover:underline text-sm flex items-center">
                    شروع مسیر
                    <ChevronRight className="h-4 w-4 mr-1" />
                  </Link>
                </div>
              </div>
            </div>
            
            {/* Market Updates */}
            <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-dark-500">به‌روزرسانی‌های بازار</h2>
                <Link href="/academy/market-updates" className="text-primary flex items-center hover:underline text-sm">
                  مشاهده همه
                  <ChevronRight className="h-4 w-4 mr-1" />
                </Link>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50">
                  <div className="rounded-full bg-blue-50 p-2">
                    <TrendingUp className="h-6 w-6 text-blue-500" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-dark-500">رشد قیمت طلا در بازارهای جهانی</h3>
                    <p className="text-dark-400 text-sm">
                      قیمت طلا در بازارهای جهانی با رشد 2.3 درصدی به بالاترین سطح در 6 ماه اخیر رسید.
                    </p>
                  </div>
                  <span className="text-dark-300 text-xs">3 ساعت پیش</span>
                </div>
                
                <div className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50">
                  <div className="rounded-full bg-red-50 p-2">
                    <DollarSign className="h-6 w-6 text-red-500" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-dark-500">تاثیر سیاست‌های فدرال رزرو بر بازار طلا</h3>
                    <p className="text-dark-400 text-sm">
                      تصمیم فدرال رزرو برای کاهش نرخ بهره تاثیر مثبتی بر قیمت طلا داشته است.
                    </p>
                  </div>
                  <span className="text-dark-300 text-xs">دیروز</span>
                </div>
                
                <div className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50">
                  <div className="rounded-full bg-green-50 p-2">
                    <BarChart2 className="h-6 w-6 text-green-500" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-dark-500">گزارش تحلیلی بازار طلا - ماه جاری</h3>
                    <p className="text-dark-400 text-sm">
                      تحلیل جامع بازار طلا و عوامل موثر بر قیمت‌ها در ماه جاری منتشر شد.
                    </p>
                  </div>
                  <span className="text-dark-300 text-xs">3 روز پیش</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Custom search icon for no results
function SearchIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
