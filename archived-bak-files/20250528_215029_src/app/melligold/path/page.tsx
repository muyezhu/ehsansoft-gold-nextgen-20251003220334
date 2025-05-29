"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle, Clock, Compass, Calendar, ChevronDown, ChevronRight, Info, Lightbulb, Award, Target } from "lucide-react";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

// Types
type MilestoneCategory = "all" | "completed" | "current" | "future";
type MilestoneStatus = "completed" | "current" | "future";

type Milestone = {
  id: string;
  title: string;
  description: string;
  status: MilestoneStatus;
  date: string;
  icon?: React.ReactNode;
  achievements?: string[];
};

export default function RoadmapPage() {
  // States
  const [filter, setFilter] = useState<MilestoneCategory>("all");
  const [expandedMilestone, setExpandedMilestone] = useState<string | null>(null);
  
  // Mock milestones data
  const milestones: Milestone[] = [
    {
      id: "milestone-001",
      title: "تأسیس ملی گلد",
      description: "راه‌اندازی پلتفرم ملی گلد با هدف دموکراتیزه کردن سرمایه‌گذاری در طلا و ایجاد دسترسی آسان به بازار طلا برای همه",
      status: "completed",
      date: "2020-05-15",
      icon: <Lightbulb />,
      achievements: [
        "ثبت شرکت و دریافت مجوزهای قانونی لازم",
        "جذب سرمایه اولیه برای راه‌اندازی پلتفرم",
        "تشکیل تیم متخصص فنی و مالی"
      ]
    },
    {
      id: "milestone-002",
      title: "راه‌اندازی نسخه آزمایشی پلتفرم",
      description: "ارائه نسخه بتا از پلتفرم ملی گلد با امکانات اولیه خرید و فروش طلا",
      status: "completed",
      date: "2021-02-10",
      icon: <CheckCircle />,
      achievements: [
        "توسعه نسخه اولیه وب اپلیکیشن",
        "پیاده‌سازی سیستم احراز هویت کاربران",
        "ایجاد سیستم پایه معاملات طلا",
        "جذب ۵ هزار کاربر در فاز آزمایشی"
      ]
    },
    {
      id: "milestone-003",
      title: "ورود رسمی به بازار و عرضه عمومی",
      description: "راه‌اندازی رسمی پلتفرم ملی گلد و عرضه آن به عموم مردم",
      status: "completed",
      date: "2021-07-20",
      icon: <Award />,
      achievements: [
        "رونمایی رسمی از پلتفرم در مراسم ویژه",
        "همکاری با ۵ صرافی معتبر",
        "جذب بیش از ۵۰ هزار کاربر در سه ماه اول",
        "دستیابی به حجم معاملات روزانه ۱۰ کیلوگرم طلا"
      ]
    },
    {
      id: "milestone-004",
      title: "توسعه زیرساخت‌های امنیتی",
      description: "ارتقای سیستم‌های امنیتی و پیاده‌سازی استانداردهای بین‌المللی در زمینه امنیت مالی",
      status: "completed",
      date: "2022-03-05",
      icon: <Shield />,
      achievements: [
        "دریافت گواهینامه‌های امنیتی ISO 27001",
        "پیاده‌سازی سیستم احراز هویت دو مرحله‌ای",
        "توسعه سیستم‌های تشخیص تقلب",
        "همکاری با شرکت‌های امنیتی برتر برای تست نفوذ"
      ]
    },
    {
      id: "milestone-005",
      title: "معرفی خدمات پیشرفته سرمایه‌گذاری",
      description: "ارائه ابزارهای پیشرفته سرمایه‌گذاری و معاملات خودکار برای کاربران حرفه‌ای",
      status: "completed",
      date: "2022-11-18",
      icon: <TrendingUp />,
      achievements: [
        "راه‌اندازی سیستم معاملات خودکار",
        "معرفی ابزارهای تحلیل تکنیکال قیمت طلا",
        "ارائه امکان تنظیم استراتژی‌های سرمایه‌گذاری",
        "رسیدن به ۲۰۰ هزار کاربر فعال"
      ]
    },
    {
      id: "milestone-006",
      title: "راه‌اندازی اپلیکیشن موبایل",
      description: "ارائه اپلیکیشن‌های iOS و Android برای دسترسی آسان‌تر کاربران به خدمات ملی گلد",
      status: "completed",
      date: "2023-04-22",
      icon: <Smartphone />,
      achievements: [
        "توسعه و انتشار اپلیکیشن‌های iOS و Android",
        "امکان دریافت نوتیفیکیشن قیمت‌ها در اپلیکیشن",
        "معاملات سریع با چند کلیک",
        "بیش از ۵۰۰ هزار دانلود در شش ماه اول"
      ]
    },
    {
      id: "milestone-007",
      title: "معرفی خدمات تحویل فیزیکی طلا",
      description: "راه‌اندازی سیستم تحویل فیزیکی طلا برای کاربرانی که تمایل به دریافت طلا دارند",
      status: "completed",
      date: "2023-09-30",
      icon: <Package />,
      achievements: [
        "همکاری با تولیدکنندگان معتبر طلا",
        "ایجاد شبکه لجستیک امن برای تحویل",
        "امکان سفارش شمش و سکه با اشکال مختلف",
        "پوشش ۱۵ شهر بزرگ برای تحویل حضوری"
      ]
    },
    {
      id: "milestone-008",
      title: "توسعه محصولات متنوع سرمایه‌گذاری",
      description: "معرفی بسته‌های مختلف سرمایه‌گذاری و محصولات جدید برای پاسخگویی به نیازهای متنوع مشتریان",
      status: "completed",
      date: "2024-02-15",
      icon: <GiftIcon />,
      achievements: [
        "معرفی بسته‌های خرید از پیش تعیین‌شده با تخفیف",
        "راه‌اندازی سیستم هدیه طلا",
        "ارائه صندوق‌های سرمایه‌گذاری طلا",
        "افزایش تنوع محصولات قابل سرمایه‌گذاری"
      ]
    },
    {
      id: "milestone-009",
      title: "راه‌اندازی نسل جدید پلتفرم ملی گلد (NextGen)",
      description: "بازطراحی کامل پلتفرم با فناوری‌های جدید و تجربه کاربری پیشرفته",
      status: "current",
      date: "2025-06-15",
      icon: <RefreshCw />,
      achievements: [
        "بازطراحی رابط کاربری با تمرکز بر تجربه کاربری",
        "بهبود زیرساخت فنی و افزایش سرعت سیستم",
        "توسعه API‌های جدید برای اتصال به سیستم‌های خارجی",
        "افزودن داشبورد پیشرفته تحلیل سرمایه‌گذاری شخصی"
      ]
    },
    {
      id: "milestone-010",
      title: "گسترش به بازارهای منطقه‌ای",
      description: "ورود به بازارهای کشورهای همسایه و توسعه خدمات در سطح منطقه",
      status: "future",
      date: "2025-10-20",
      icon: <Globe />,
      achievements: [
        "راه‌اندازی نسخه‌های چندزبانه پلتفرم",
        "دریافت مجوزهای لازم برای فعالیت در کشورهای هدف",
        "همکاری با شرکای محلی در کشورهای همسایه",
        "سازگاری با قوانین و مقررات بین‌المللی"
      ]
    },
    {
      id: "milestone-011",
      title: "راه‌اندازی پلتفرم تخصصی آموزش مالی",
      description: "ایجاد یک پلتفرم آموزشی جامع برای افزایش سواد مالی و آموزش اصول سرمایه‌گذاری",
      status: "future",
      date: "2026-03-15",
      icon: <BookOpen />,
      achievements: [
        "تولید محتوای آموزشی تخصصی در حوزه طلا و سرمایه‌گذاری",
        "برگزاری دوره‌های آنلاین با حضور کارشناسان",
        "ارائه گواهینامه‌های معتبر به شرکت‌کنندگان",
        "ایجاد کتابخانه جامع محتوای آموزشی مالی"
      ]
    },
    {
      id: "milestone-012",
      title: "توسعه پلتفرم هوشمند با هوش مصنوعی",
      description: "ادغام فناوری‌های هوش مصنوعی برای ارائه خدمات شخصی‌سازی شده و هوشمند به کاربران",
      status: "future",
      date: "2026-09-10",
      icon: <Cpu />,
      achievements: [
        "توسعه سیستم‌های توصیه‌گر هوشمند برای سرمایه‌گذاری",
        "پیش‌بینی روندهای بازار با استفاده از یادگیری ماشین",
        "شخصی‌سازی تجربه کاربری بر اساس رفتار کاربران",
        "استفاده از هوش مصنوعی برای بهینه‌سازی پرتفوی"
      ]
    }
  ];

  // Filter milestones based on selected filter
  const filteredMilestones = filter === "all" 
    ? milestones 
    : milestones.filter(milestone => milestone.status === filter);

  // Toggle milestone expansion
  const toggleMilestoneExpansion = (id: string) => {
    setExpandedMilestone(expandedMilestone === id ? null : id);
  };

  // Format date
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
    }).format(date);
  };

  // Get status color and icon
  const getStatusInfo = (status: MilestoneStatus) => {
    switch (status) {
      case "completed":
        return {
          color: "bg-green-500",
          textColor: "text-green-600",
          bgColor: "bg-green-50",
          icon: <CheckCircle className="h-5 w-5 text-green-500" />
        };
      case "current":
        return {
          color: "bg-blue-500",
          textColor: "text-blue-600",
          bgColor: "bg-blue-50",
          icon: <Clock className="h-5 w-5 text-blue-500" />
        };
      case "future":
        return {
          color: "bg-purple-500",
          textColor: "text-purple-600",
          bgColor: "bg-purple-50",
          icon: <Target className="h-5 w-5 text-purple-500" />
        };
      default:
        return {
          color: "bg-gray-500",
          textColor: "text-gray-600",
          bgColor: "bg-gray-50",
          icon: <Info className="h-5 w-5 text-gray-500" />
        };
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
              <h1 className="text-2xl font-bold text-dark-500">مسیر و چشم‌انداز ملی گلد</h1>
              <Link href="/" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به خانه
              </Link>
            </div>
            
            {/* Introduction */}
            <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
              <div className="flex items-start">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center ml-4 flex-shrink-0">
                  <Compass className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-dark-500 mb-3">
                    مسیر رشد و توسعه ملی گلد
                  </h2>
                  <p className="text-dark-400 leading-relaxed">
                    از زمان تأسیس در سال ۱۳۹۹، ملی گلد با هدف دموکراتیزه کردن سرمایه‌گذاری در طلا و فراهم آوردن دسترسی آسان به بازار طلا برای همه‌ی مردم فعالیت خود را آغاز کرده است. در این مسیر، ما همواره تلاش کرده‌ایم با نوآوری مستمر، ارائه خدمات با کیفیت و توجه به نیازهای مشتریان، استانداردهای جدیدی در صنعت فینتک ایران ایجاد کنیم. 
                  </p>
                  <p className="text-dark-400 mt-4 leading-relaxed">
                    در ادامه، مهم‌ترین نقاط عطف در مسیر رشد ملی گلد و برنامه‌های آتی ما برای توسعه خدمات و گسترش فعالیت‌ها را مشاهده می‌کنید.
                  </p>
                </div>
              </div>
            </div>
            
            {/* Filters */}
            <div className="flex items-center justify-center mb-8">
              <div className="bg-white rounded-full shadow-sm p-1 flex">
                <button
                  onClick={() => setFilter("all")}
                  className={`px-4 py-2 text-sm font-medium rounded-full transition-all ${
                    filter === "all"
                      ? "bg-primary text-white"
                      : "text-dark-400 hover:bg-gray-100"
                  }`}
                >
                  همه
                </button>
                <button
                  onClick={() => setFilter("completed")}
                  className={`px-4 py-2 text-sm font-medium rounded-full flex items-center transition-all ${
                    filter === "completed"
                      ? "bg-primary text-white"
                      : "text-dark-400 hover:bg-gray-100"
                  }`}
                >
                  <CheckCircle className="h-4 w-4 ml-1" />
                  تکمیل‌شده
                </button>
                <button
                  onClick={() => setFilter("current")}
                  className={`px-4 py-2 text-sm font-medium rounded-full flex items-center transition-all ${
                    filter === "current"
                      ? "bg-primary text-white"
                      : "text-dark-400 hover:bg-gray-100"
                  }`}
                >
                  <Clock className="h-4 w-4 ml-1" />
                  در حال انجام
                </button>
                <button
                  onClick={() => setFilter("future")}
                  className={`px-4 py-2 text-sm font-medium rounded-full flex items-center transition-all ${
                    filter === "future"
                      ? "bg-primary text-white"
                      : "text-dark-400 hover:bg-gray-100"
                  }`}
                >
                  <Target className="h-4 w-4 ml-1" />
                  آینده
                </button>
              </div>
            </div>
            
            {/* Timeline */}
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-0 md:left-1/2 top-0 bottom-0 w-px bg-gray-200 transform md:translate-x-0 translate-x-8"></div>
              
              <div className="space-y-12">
                {filteredMilestones.map((milestone, index) => {
                  const { color, textColor, bgColor, icon } = getStatusInfo(milestone.status);
                  const isEven = index % 2 === 0;
                  
                  return (
                    <div key={milestone.id} className={`relative ${index === 0 ? "pt-4" : ""}`}>
                      {/* Timeline dot */}
                      <div className={`absolute left-0 md:left-1/2 w-4 h-4 rounded-full ${color} transform md:translate-x-[-8px] translate-x-[6px] z-10 mt-2`}></div>
                      
                      <div className={`flex flex-col md:flex-row items-start ${isEven ? "md:flex-row-reverse" : ""}`}>
                        {/* Date */}
                        <div className="md:w-1/2 pl-8 md:pl-0 md:pr-8 pb-4 md:pb-0 flex md:justify-end">
                          <div className={`flex items-center ${textColor} ${bgColor} rounded-full px-3 py-1 text-sm font-medium`}>
                            <Calendar className="h-4 w-4 ml-2" />
                            {formatDate(milestone.date)}
                          </div>
                        </div>
                        
                        {/* Content */}
                        <div className="md:w-1/2 pl-12 md:pl-8 pr-4">
                          <div className="bg-white rounded-xl shadow-sm p-5 mb-4">
                            <div className="flex items-start">
                              <div className={`h-10 w-10 rounded-full ${bgColor} flex items-center justify-center ml-4`}>
                                {icon}
                              </div>
                              <div className="flex-1">
                                <h3 className="text-lg font-bold text-dark-500 mb-2">
                                  {milestone.title}
                                </h3>
                                <p className="text-dark-400">
                                  {milestone.description}
                                </p>
                                
                                {milestone.achievements && (
                                  <div className="mt-4">
                                    <button
                                      onClick={() => toggleMilestoneExpansion(milestone.id)}
                                      className="flex items-center text-primary font-medium text-sm"
                                    >
                                      {expandedMilestone === milestone.id ? (
                                        <>
                                          <ChevronDown className="h-4 w-4 ml-1" />
                                          مشاهده کمتر
                                        </>
                                      ) : (
                                        <>
                                          <ChevronRight className="h-4 w-4 ml-1" />
                                          مشاهده دستاوردها
                                        </>
                                      )}
                                    </button>
                                    
                                    {expandedMilestone === milestone.id && (
                                      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                                        <h4 className="font-medium text-dark-500 mb-2">دستاوردهای کلیدی:</h4>
                                        <ul className="space-y-2">
                                          {milestone.achievements.map((achievement, i) => (
                                            <li key={i} className="flex items-start">
                                              <CheckCircle className="h-4 w-4 text-green-500 mt-1 ml-2 flex-shrink-0" />
                                              <span className="text-dark-500 text-sm">{achievement}</span>
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            
            {/* Vision */}
            <div className="bg-primary/5 rounded-2xl p-6 mt-16">
              <div className="max-w-3xl mx-auto text-center">
                <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Target className="h-7 w-7 text-primary" />
                </div>
                
                <h2 className="text-xl font-bold text-dark-500 mb-4">
                  چشم‌انداز آینده ملی گلد
                </h2>
                
                <p className="text-dark-500 leading-relaxed mb-6">
                  ما در ملی گلد، در تلاشیم تا تا سال ۱۴۰۸ به بزرگترین و معتبرترین پلتفرم سرمایه‌گذاری در فلزات گرانبها در منطقه خاورمیانه تبدیل شویم. با ارائه راهکارهای نوآورانه و خدمات متنوع، قصد داریم سرمایه‌گذاری در طلا را برای میلیون‌ها نفر در سراسر منطقه، آسان، امن و سودآور کنیم.
                </p>
                
                <div className="flex flex-col md:flex-row items-center justify-center gap-3">
                  <Link
                    href="/about-us"
                    className="bg-white border border-primary text-primary px-6 py-3 rounded-xl font-medium hover:bg-primary/5"
                  >
                    آشنایی بیشتر با ملی گلد
                  </Link>
                  <Link
                    href="/contact-us"
                    className="bg-primary text-white px-6 py-3 rounded-xl font-medium hover:bg-primary-dark"
                  >
                    تماس با ما
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
