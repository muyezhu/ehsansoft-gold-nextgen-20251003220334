"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, Tag, Search, ExternalLink, ChevronDown, ChevronRight, FileText, Play, Newspaper, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

// Types
type NewsCategory = "all" | "press-release" | "blog" | "media-coverage" | "events";
type NewsItem = {
  id: string;
  title: string;
  summary: string;
  content?: string;
  category: Exclude<NewsCategory, "all">;
  date: string;
  imageUrl?: string;
  source?: string;
  sourceUrl?: string;
  tags?: string[];
};

export default function MediaPage() {
  // States
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<NewsItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<NewsCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  
  // Load news data
  useEffect(() => {
    const loadNewsData = async () => {
      try {
        setIsLoading(true);
        
        // Mock data for development
        const mockNewsItems: NewsItem[] = [
          {
            id: "news-001",
            title: "ملی گلد برای سومین سال متوالی به عنوان برترین پلتفرم سرمایه‌گذاری طلای آنلاین انتخاب شد",
            summary: "در مراسم جوایز فینتک ایران، ملی گلد موفق به کسب عنوان برترین پلتفرم سرمایه‌گذاری طلای آنلاین شد.",
            content: "در مراسم جوایز فینتک ایران که در تاریخ ۱۵ خرداد ۱۴۰۳ در محل همایش‌های برج میلاد برگزار شد، ملی گلد برای سومین سال متوالی به عنوان برترین پلتفرم سرمایه‌گذاری طلای آنلاین انتخاب شد. این جایزه بر اساس معیارهای متعددی از جمله تجربه کاربری، امنیت، نوآوری و رضایت مشتریان اعطا می‌شود.\n\nمدیرعامل ملی گلد در این مراسم ضمن دریافت جایزه، از برنامه‌های آتی این شرکت برای گسترش خدمات و ارتقای فناوری‌های مورد استفاده خبر داد. او همچنین از راه‌اندازی نسل جدید پلتفرم ملی گلد با امکانات پیشرفته‌تر در سه ماهه سوم سال ۱۴۰۳ خبر داد.",
            category: "press-release",
            date: "2025-06-05",
            imageUrl: "https://images.unsplash.com/photo-1621224330190-a685a7ac05e4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80",
            tags: ["جایزه", "فینتک", "موفقیت"]
          },
          {
            id: "news-002",
            title: "رشد ۱۵۰ درصدی کاربران ملی گلد در سال ۱۴۰۲",
            summary: "تعداد کاربران فعال پلتفرم ملی گلد در سال گذشته با رشد چشمگیر ۱۵۰ درصدی همراه بود.",
            content: "بر اساس گزارش سالانه عملکرد شرکت ملی گلد، تعداد کاربران فعال این پلتفرم در سال ۱۴۰۲ نسبت به سال قبل، رشد ۱۵۰ درصدی را تجربه کرده است. طبق این گزارش، عوامل متعددی از جمله افزایش نوسانات قیمت طلا و ارز، افزایش آگاهی عمومی نسبت به مزایای سرمایه‌گذاری در طلا، و همچنین معرفی خدمات جدید توسط ملی گلد در این رشد تأثیرگذار بوده‌اند.\n\nمدیر توسعه بازار ملی گلد در این خصوص گفت: «تلاش ما همواره بر ارائه خدماتی با کیفیت، امن و کاربرپسند متمرکز بوده است. استقبال بی‌نظیر کاربران نشان‌دهنده اعتماد آنها به ملی گلد و همچنین افزایش تمایل به سرمایه‌گذاری در بازار طلا است.»",
            category: "press-release",
            date: "2025-04-20",
            imageUrl: "https://images.unsplash.com/photo-1534951009808-766178b47a4f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80",
            tags: ["گزارش", "رشد", "آمار"]
          },
          {
            id: "news-003",
            title: "معرفی قابلیت معاملات خودکار در پلتفرم ملی گلد",
            summary: "ملی گلد با معرفی قابلیت جدید معاملات خودکار، امکان تنظیم سفارش‌های خودکار خرید و فروش را برای کاربران فراهم کرد.",
            content: "شرکت ملی گلد در آخرین به‌روزرسانی پلتفرم خود، قابلیت جدید معاملات خودکار را معرفی کرد. این قابلیت به کاربران امکان می‌دهد تا سفارش‌های خرید و فروش خودکار را بر اساس شرایط مختلف قیمتی تنظیم کنند.\n\nبا استفاده از این قابلیت، کاربران می‌توانند مشخص کنند که در چه قیمتی خرید یا فروش طلا انجام شود، بدون اینکه نیاز به رصد مداوم بازار باشد. این قابلیت به ویژه برای معامله‌گران حرفه‌ای و افرادی که زمان محدودی برای پیگیری قیمت‌ها دارند، بسیار مفید خواهد بود.\n\nمدیر محصول ملی گلد در این خصوص گفت: «هدف ما از توسعه این قابلیت، تسهیل فرآیند سرمایه‌گذاری و معاملات طلا برای کاربران است. با معاملات خودکار، کاربران می‌توانند استراتژی‌های معاملاتی خود را به صورت خودکار اجرا کنند و از فرصت‌های بازار بهره‌مند شوند.»",
            category: "blog",
            date: "2025-03-15",
            imageUrl: "https://images.unsplash.com/photo-1554260570-9140fd3b7614?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80",
            tags: ["قابلیت جدید", "معاملات خودکار", "تکنولوژی"]
          },
          {
            id: "news-004",
            title: "ملی گلد در نمایشگاه بین‌المللی فینتک ۲۰۲۵ دبی حضور یافت",
            summary: "ملی گلد به عنوان نماینده ایران در نمایشگاه بین‌المللی فینتک دبی حضور یافت و توجه بازدیدکنندگان را به خود جلب کرد.",
            content: "شرکت ملی گلد به عنوان یکی از پیشروان صنعت فینتک ایران، در نمایشگاه بین‌المللی فینتک ۲۰۲۵ دبی حضور یافت. در این رویداد که از ۱۰ تا ۱۲ فوریه ۲۰۲۵ برگزار شد، ملی گلد آخرین دستاوردها و نوآوری‌های خود را در زمینه سرمایه‌گذاری آنلاین طلا به بازدیدکنندگان ارائه کرد.\n\nغرفه ملی گلد با استقبال گسترده بازدیدکنندان و سرمایه‌گذاران خارجی مواجه شد و زمینه‌های همکاری مشترک با چندین شرکت بین‌المللی مورد بررسی قرار گرفت. مدیرعامل ملی گلد در حاشیه این نمایشگاه در گفتگو با رسانه‌ها اعلام کرد: «حضور در عرصه‌های بین‌المللی یکی از اهداف استراتژیک ما است و به دنبال گسترش فعالیت‌های خود در بازارهای منطقه هستیم.»",
            category: "events",
            date: "2025-02-15",
            imageUrl: "https://images.unsplash.com/photo-1591115765373-5207764f72e7?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80",
            tags: ["نمایشگاه", "بین‌المللی", "دبی"]
          },
          {
            id: "news-005",
            title: "روزنامه اقتصاد امروز: ملی گلد، الگوی موفق کسب‌وکارهای فینتک ایرانی",
            summary: "در مقاله‌ای تحلیلی، روزنامه اقتصاد امروز به بررسی عوامل موفقیت ملی گلد به عنوان یک الگوی کسب‌وکار فینتک پرداخته است.",
            category: "media-coverage",
            date: "2025-01-25",
            source: "روزنامه اقتصاد امروز",
            sourceUrl: "https://example.com/economynews",
            tags: ["رسانه", "تحلیل", "موفقیت"]
          },
          {
            id: "news-006",
            title: "انعقاد تفاهم‌نامه همکاری میان ملی گلد و اتحادیه طلا و جواهر",
            summary: "ملی گلد و اتحادیه طلا و جواهر تفاهم‌نامه همکاری مشترک با هدف توسعه بازار آنلاین طلا امضا کردند.",
            content: "شرکت ملی گلد و اتحادیه طلا و جواهر ایران طی مراسمی که روز گذشته برگزار شد، تفاهم‌نامه همکاری مشترک امضا کردند. این تفاهم‌نامه با هدف توسعه بازار آنلاین طلا، افزایش شفافیت در معاملات و همچنین ایجاد استانداردهای مشترک برای فعالیت‌های این حوزه منعقد شده است.\n\nبر اساس این تفاهم‌نامه، ملی گلد و اتحادیه طلا و جواهر در زمینه‌های مختلفی از جمله آموزش، تبادل اطلاعات، نظارت بر کیفیت محصولات و خدمات، و همچنین برگزاری رویدادهای مشترک همکاری خواهند کرد.\n\nرئیس اتحادیه طلا و جواهر در این مراسم گفت: «همکاری با پلتفرم‌های آنلاین مانند ملی گلد، گامی مهم در جهت هماهنگی بازار سنتی طلا با تحولات دیجیتال است. ما از این همکاری استقبال می‌کنیم و معتقدیم این اقدام به نفع مصرف‌کنندگان و فعالان صنف طلا و جواهر خواهد بود.»",
            category: "press-release",
            date: "2025-01-10",
            imageUrl: "https://images.unsplash.com/photo-1553531889-56cc480ac5cb?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80",
            tags: ["تفاهم‌نامه", "اتحادیه طلا", "همکاری"]
          },
          {
            id: "news-007",
            title: "مصاحبه مدیرعامل ملی گلد با مجله دنیای اقتصاد دیجیتال",
            summary: "در مصاحبه اختصاصی با مجله دنیای اقتصاد دیجیتال، مدیرعامل ملی گلد به تشریح چشم‌انداز آینده سرمایه‌گذاری دیجیتال در طلا پرداخت.",
            category: "media-coverage",
            date: "2024-12-05",
            source: "مجله دنیای اقتصاد دیجیتال",
            sourceUrl: "https://example.com/digital-economy",
            tags: ["مصاحبه", "چشم‌انداز", "سرمایه‌گذاری دیجیتال"]
          },
          {
            id: "news-008",
            title: "برگزاری وبینار آموزشی «اصول سرمایه‌گذاری در طلا» توسط ملی گلد",
            summary: "ملی گلد وبینار آموزشی رایگان با موضوع اصول سرمایه‌گذاری در طلا برگزار می‌کند.",
            content: "شرکت ملی گلد در راستای ارتقای دانش مالی کاربران خود، وبینار آموزشی رایگان با موضوع «اصول سرمایه‌گذاری در طلا» برگزار می‌کند. این وبینار در تاریخ ۲۰ آذر ۱۴۰۲ از ساعت ۱۸ الی ۲۰ به صورت آنلاین برگزار خواهد شد.\n\nدر این وبینار، کارشناسان مطرح بازار طلا به بررسی مفاهیم پایه‌ای سرمایه‌گذاری در طلا، تحلیل روندهای بازار، استراتژی‌های موفق سرمایه‌گذاری و نکات کاربردی برای سرمایه‌گذاران خواهند پرداخت. شرکت در این وبینار برای عموم آزاد و رایگان است، اما ظرفیت محدود می‌باشد.\n\nعلاقه‌مندان می‌توانند برای ثبت‌نام و کسب اطلاعات بیشتر به وب‌سایت رسمی ملی گلد مراجعه کنند.",
            category: "events",
            date: "2024-12-01",
            imageUrl: "https://images.unsplash.com/photo-1608222351212-18fe0ec7b13b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80",
            tags: ["آموزش", "وبینار", "سرمایه‌گذاری"]
          }
        ];
        
        setNewsItems(mockNewsItems);
        setFilteredItems(mockNewsItems);
        
      } catch (err) {
        console.error('Error loading news data:', err);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadNewsData();
  }, []);

  // Filter news items based on category and search query
  useEffect(() => {
    let filtered = [...newsItems];
    
    // Filter by category
    if (selectedCategory !== "all") {
      filtered = filtered.filter(item => item.category === selectedCategory);
    }
    
    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        item => 
          item.title.toLowerCase().includes(query) || 
          item.summary.toLowerCase().includes(query) ||
          (item.content && item.content.toLowerCase().includes(query)) ||
          (item.tags && item.tags.some(tag => tag.toLowerCase().includes(query)))
      );
    }
    
    setFilteredItems(filtered);
  }, [newsItems, selectedCategory, searchQuery]);

  // Format date
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  };

  // Toggle item expansion
  const toggleItemExpansion = (itemId: string) => {
    setExpandedItem(expandedItem === itemId ? null : itemId);
  };

  // Get category icon
  const getCategoryIcon = (category: Exclude<NewsCategory, "all">) => {
    switch (category) {
      case "press-release":
        return <FileText className="h-4 w-4 text-blue-500" />;
      case "blog":
        return <FileText className="h-4 w-4 text-green-500" />;
      case "media-coverage":
        return <Newspaper className="h-4 w-4 text-purple-500" />;
      case "events":
        return <Calendar className="h-4 w-4 text-orange-500" />;
      default:
        return <FileText className="h-4 w-4 text-gray-500" />;
    }
  };

  // Get category label
  const getCategoryLabel = (category: Exclude<NewsCategory, "all">) => {
    switch (category) {
      case "press-release":
        return "اطلاعیه";
      case "blog":
        return "بلاگ";
      case "media-coverage":
        return "پوشش رسانه‌ای";
      case "events":
        return "رویداد";
      default:
        return category;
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
              <h1 className="text-2xl font-bold text-dark-500">اخبار و تازه‌های ملی گلد</h1>
              <Link href="/" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به خانه
              </Link>
            </div>
            
            {/* Filters */}
            <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedCategory("all")}
                    className={`rounded-full px-4 py-2 text-sm font-medium ${
                      selectedCategory === "all"
                        ? "bg-primary text-white"
                        : "bg-gray-100 text-dark-400 hover:bg-gray-200"
                    }`}
                  >
                    همه
                  </button>
                  <button
                    onClick={() => setSelectedCategory("press-release")}
                    className={`rounded-full px-4 py-2 text-sm font-medium flex items-center ${
                      selectedCategory === "press-release"
                        ? "bg-primary text-white"
                        : "bg-gray-100 text-dark-400 hover:bg-gray-200"
                    }`}
                  >
                    <FileText className="h-4 w-4 ml-1" />
                    اطلاعیه‌ها
                  </button>
                  <button
                    onClick={() => setSelectedCategory("blog")}
                    className={`rounded-full px-4 py-2 text-sm font-medium flex items-center ${
                      selectedCategory === "blog"
                        ? "bg-primary text-white"
                        : "bg-gray-100 text-dark-400 hover:bg-gray-200"
                    }`}
                  >
                    <FileText className="h-4 w-4 ml-1" />
                    بلاگ
                  </button>
                  <button
                    onClick={() => setSelectedCategory("media-coverage")}
                    className={`rounded-full px-4 py-2 text-sm font-medium flex items-center ${
                      selectedCategory === "media-coverage"
                        ? "bg-primary text-white"
                        : "bg-gray-100 text-dark-400 hover:bg-gray-200"
                    }`}
                  >
                    <Newspaper className="h-4 w-4 ml-1" />
                    پوشش رسانه‌ای
                  </button>
                  <button
                    onClick={() => setSelectedCategory("events")}
                    className={`rounded-full px-4 py-2 text-sm font-medium flex items-center ${
                      selectedCategory === "events"
                        ? "bg-primary text-white"
                        : "bg-gray-100 text-dark-400 hover:bg-gray-200"
                    }`}
                  >
                    <Calendar className="h-4 w-4 ml-1" />
                    رویدادها
                  </button>
                </div>
                
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="جستجو در اخبار..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full md:w-64 pl-4 pr-10 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>
            </div>
            
            {/* News List */}
            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
                <Newspaper className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                <h3 className="text-xl font-bold text-dark-500 mb-2">خبری یافت نشد</h3>
                <p className="text-dark-400 mb-4">
                  با تغییر فیلترها یا عبارت جستجو، نتایج بیشتری را مشاهده کنید.
                </p>
                <button
                  onClick={() => {
                    setSelectedCategory("all");
                    setSearchQuery("");
                  }}
                  className="bg-primary/10 text-primary rounded-xl px-4 py-2 font-medium"
                >
                  نمایش همه اخبار
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {filteredItems.map(item => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl shadow-sm overflow-hidden"
                  >
                    {item.imageUrl && (
                      <div className="relative h-48 md:h-64 overflow-hidden"> {/* Added relative */}
                        {/* TODO: Add 'images.unsplash.com' to next.config.js image domains */}
                        <Image
                          src={item.imageUrl}
                          alt={item.title}
                          fill
                          style={{ objectFit: 'cover' }}
                          className="transition-transform hover:scale-105 duration-300"
                          sizes="(max-width: 768px) 100vw, 50vw"
                        />
                      </div>
                    )}
                    
                    <div className="p-6">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 text-dark-400 ml-2" />
                          <span className="text-dark-400 text-sm">{formatDate(item.date)}</span>
                        </div>
                        
                        <div className="flex items-center bg-gray-100 text-dark-400 rounded-full px-3 py-1 text-xs">
                          {getCategoryIcon(item.category)}
                          <span className="mr-1">{getCategoryLabel(item.category)}</span>
                        </div>
                      </div>
                      
                      <h2 className="text-xl font-bold text-dark-500 mb-3">
                        {item.title}
                      </h2>
                      
                      <p className="text-dark-400 mb-4">
                        {item.summary}
                      </p>
                      
                      {item.content && (
                        <div className="mb-4">
                          <button
                            onClick={() => toggleItemExpansion(item.id)}
                            className="flex items-center text-primary font-medium text-sm hover:underline"
                          >
                            {expandedItem === item.id ? (
                              <>
                                <ChevronDown className="h-4 w-4 ml-1" />
                                بستن
                              </>
                            ) : (
                              <>
                                <ChevronRight className="h-4 w-4 ml-1" />
                                ادامه مطلب
                              </>
                            )}
                          </button>
                          
                          {expandedItem === item.id && (
                            <div className="mt-4 p-4 bg-gray-50 rounded-lg text-dark-500 leading-relaxed whitespace-pre-line">
                              {item.content}
                            </div>
                          )}
                        </div>
                      )}
                      
                      <div className="flex flex-wrap items-center justify-between mt-4 pt-4 border-t border-gray-100">
                        {item.tags && item.tags.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 mb-2 md:mb-0">
                            <Tag className="h-4 w-4 text-dark-400" />
                            {item.tags.map((tag, index) => (
                              <span
                                key={index}
                                className="bg-gray-100 text-dark-400 text-xs rounded-full px-2 py-1"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                        
                        {item.source && (
                          <div className="flex items-center">
                            <span className="text-dark-400 text-sm ml-2">منبع:</span>
                            {item.sourceUrl ? (
                              <a
                                href={item.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary text-sm flex items-center hover:underline"
                              >
                                {item.source}
                                <ExternalLink className="h-3 w-3 mr-1" />
                              </a>
                            ) : (
                              <span className="text-dark-500 text-sm">{item.source}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
