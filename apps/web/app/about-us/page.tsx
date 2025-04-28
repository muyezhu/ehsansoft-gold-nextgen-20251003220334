"use client";

import React from "react";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { Award, Users, BookOpen, Shield, DollarSign, Clock, Gem, Target, BarChart2, Shuffle } from "lucide-react";
import Image from "next/image";

// Team member type
type TeamMember = {
  id: number;
  name: string;
  role: string;
  image: string;
  bio: string;
};

// Sample team data
const teamMembers: TeamMember[] = [
  {
    id: 1,
    name: "علی محمدی",
    role: "مدیرعامل",
    image: "https://randomuser.me/api/portraits/men/32.jpg",
    bio: "متخصص در بازارهای مالی با بیش از ۱۵ سال سابقه در صنعت طلا و جواهرات"
  },
  {
    id: 2,
    name: "سارا کریمی",
    role: "مدیر فنی",
    image: "https://randomuser.me/api/portraits/women/44.jpg",
    bio: "متخصص در توسعه نرم‌افزار و معماری سیستم‌های مالی با رویکرد امنیت بالا"
  },
  {
    id: 3,
    name: "محمد رضایی",
    role: "مدیر بازاریابی",
    image: "https://randomuser.me/api/portraits/men/36.jpg",
    bio: "صاحب‌نظر در حوزه دیجیتال مارکتینگ با تجربه عمیق در بازارهای سرمایه‌گذاری"
  },
  {
    id: 4,
    name: "مریم حسینی",
    role: "مدیر خدمات مشتریان",
    image: "https://randomuser.me/api/portraits/women/65.jpg",
    bio: "متخصص در ارتباط با مشتری و بهبود تجربه کاربری در پلتفرم‌های آنلاین"
  },
  {
    id: 5,
    name: "امیر صادقی",
    role: "مدیر مالی",
    image: "https://randomuser.me/api/portraits/men/41.jpg",
    bio: "متخصص در مدیریت مالی و سرمایه‌گذاری با سابقه کار در بانک‌های معتبر"
  },
  {
    id: 6,
    name: "نیلوفر اکبری",
    role: "مدیر امنیت",
    image: "https://randomuser.me/api/portraits/women/22.jpg",
    bio: "متخصص در امنیت سایبری با تمرکز بر سیستم‌های مالی و تراکنش‌های آنلاین"
  }
];

// History milestone type
type Milestone = {
  year: string;
  title: string;
  description: string;
};

// Company history
const companyHistory: Milestone[] = [
  {
    year: "۱۴۰۰",
    title: "تاسیس ملی گلد",
    description: "شروع فعالیت به عنوان اولین پلتفرم آنلاین خرید و فروش طلای دیجیتال در ایران"
  },
  {
    year: "۱۴۰۱",
    title: "راه‌اندازی سرویس کیف پول طلا",
    description: "معرفی اولین کیف پول دیجیتال طلا در کشور و امکان نگهداری امن دارایی برای کاربران"
  },
  {
    year: "۱۴۰۱",
    title: "دریافت مجوزهای لازم",
    description: "کسب مجوزهای قانونی از نهادهای نظارتی و افزایش اعتماد بین کاربران"
  },
  {
    year: "۱۴۰۲",
    title: "راه‌اندازی سرویس خرید زمانی",
    description: "معرفی سرویس خرید زمانی طلا برای کمک به پس‌انداز و سرمایه‌گذاری تدریجی"
  },
  {
    year: "۱۴۰۲",
    title: "گسترش شبکه شعب فیزیکی",
    description: "افتتاح شعب فیزیکی در شهرهای اصلی برای ارائه خدمات تحویل طلا به مشتریان"
  },
  {
    year: "۱۴۰۳",
    title: "ارائه سرویس‌های جدید",
    description: "راه‌اندازی سرویس‌های متنوع جدید شامل کارت هدیه طلا و پلن‌های سرمایه‌گذاری"
  }
];

// Core values
const coreValues = [
  {
    icon: <Shield className="w-10 h-10 text-primary" />,
    title: "امنیت",
    description: "حفاظت از دارایی‌های مشتریان با بالاترین استانداردهای امنیتی و پروتکل‌های رمزنگاری پیشرفته"
  },
  {
    icon: <Users className="w-10 h-10 text-primary" />,
    title: "شفافیت",
    description: "ارائه اطلاعات دقیق و به‌روز از قیمت‌ها و معاملات و شفافیت کامل در تمام فرآیندها"
  },
  {
    icon: <BookOpen className="w-10 h-10 text-primary" />,
    title: "آموزش",
    description: "ارائه محتوای آموزشی و راهنمایی‌های کاربردی برای کمک به مشتریان در تصمیم‌گیری‌های هوشمندانه"
  },
  {
    icon: <Award className="w-10 h-10 text-primary" />,
    title: "کیفیت",
    description: "تضمین کیفیت و اصالت محصولات طلا و ارائه خدمات با استانداردهای حرفه‌ای"
  }
];

// Core features
const coreFeatures = [
  {
    icon: <DollarSign className="w-8 h-8 text-white" />,
    title: "معامله آنلاین طلا",
    description: "خرید و فروش آنلاین طلا با بهترین قیمت بازار و کمترین کارمزد"
  },
  {
    icon: <Clock className="w-8 h-8 text-white" />,
    title: "خرید زمانی طلا",
    description: "امکان خرید تدریجی و اقساطی طلا برای تمام اقشار جامعه"
  },
  {
    icon: <Gem className="w-8 h-8 text-white" />,
    title: "کیف پول طلا",
    description: "نگهداری امن دارایی طلا به صورت دیجیتال با امکان تبدیل به طلای فیزیکی"
  },
  {
    icon: <Target className="w-8 h-8 text-white" />,
    title: "تحویل فیزیکی",
    description: "امکان تحویل فیزیکی طلای خریداری شده در شعب سراسر کشور"
  },
  {
    icon: <BarChart2 className="w-8 h-8 text-white" />,
    title: "تحلیل بازار",
    description: "ارائه تحلیل‌های تخصصی و به‌روز از بازار طلا برای کمک به تصمیم‌گیری بهتر"
  },
  {
    icon: <Shuffle className="w-8 h-8 text-white" />,
    title: "تبدیل ارز به طلا",
    description: "امکان تبدیل انواع ارز به طلای دیجیتال با بهترین نرخ تبدیل"
  }
];

export default function AboutUsPage() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-7xl mx-auto">
            {/* Hero Section */}
            <div className="mb-16 relative rounded-3xl overflow-hidden">
              <div className="h-96 bg-gradient-to-r from-primary to-purple-700 relative">
                <div className="absolute inset-0 bg-opacity-70 flex items-center justify-center p-8">
                  <div className="max-w-3xl text-center text-white relative z-10">
                    <h1 className="text-4xl md:text-5xl font-bold mb-6">درباره ملی گلد</h1>
                    <p className="text-xl opacity-90 mb-6 leading-relaxed">
                      پیشگام در ارائه خدمات نوین سرمایه‌گذاری در طلا به صورت آنلاین و امن
                    </p>
                    <div className="flex flex-wrap justify-center gap-4 mt-8">
                      <div className="bg-white/10 backdrop-blur-sm rounded-lg px-6 py-4 border border-white/20">
                        <div className="text-3xl font-bold">+۳۰۰,۰۰۰</div>
                        <div className="text-sm opacity-80">کاربر فعال</div>
                      </div>
                      <div className="bg-white/10 backdrop-blur-sm rounded-lg px-6 py-4 border border-white/20">
                        <div className="text-3xl font-bold">+۱,۰۰۰ کیلو</div>
                        <div className="text-sm opacity-80">طلای معامله شده</div>
                      </div>
                      <div className="bg-white/10 backdrop-blur-sm rounded-lg px-6 py-4 border border-white/20">
                        <div className="text-3xl font-bold">۹۹.۹٪</div>
                        <div className="text-sm opacity-80">رضایت مشتریان</div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Decorative Elements */}
                <div className="absolute -left-24 -top-24 w-96 h-96 bg-white/5 rounded-full"></div>
                <div className="absolute right-20 -bottom-32 w-64 h-64 bg-white/5 rounded-full"></div>
                <div className="absolute right-1/4 top-10 w-16 h-16 bg-white/10 rounded-full"></div>
              </div>
            </div>
            
            {/* Our Story Section */}
            <div className="mb-20">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                <div>
                  <h2 className="text-3xl font-bold mb-6 text-gray-800">داستان ملی گلد</h2>
                  <div className="space-y-4 text-gray-600 leading-relaxed">
                    <p>
                      ملی گلد با هدف دموکراتیزه کردن سرمایه‌گذاری در طلا و فراهم کردن امکان دسترسی آسان به بازار طلا برای همه اقشار جامعه تأسیس شد. ما به عنوان اولین پلتفرم تخصصی خرید و فروش آنلاین طلا در ایران، مسیر جدیدی را برای سرمایه‌گذاری امن و مطمئن در بازار طلا ایجاد کرده‌ایم.
                    </p>
                    <p>
                      تیم ما متشکل از متخصصان باتجربه در حوزه‌های مالی، فناوری و بازار طلا است که با ترکیب دانش تخصصی و فناوری‌های نوین، راهکارهای جدیدی برای سرمایه‌گذاری در طلا ارائه می‌دهند. هدف ما از ابتدا این بوده که سرمایه‌گذاری در طلا را از حالت سنتی خارج کرده و آن را به شکلی مدرن، امن و قابل دسترس برای همه ارائه دهیم.
                    </p>
                    <p>
                      ما در ملی گلد معتقدیم که هر ایرانی باید فرصت سرمایه‌گذاری در طلا را داشته باشد. به همین دلیل، ما امکان خرید مقادیر بسیار کم طلا را نیز فراهم کرده‌ایم تا حتی افراد با بودجه محدود نیز بتوانند از مزایای سرمایه‌گذاری در طلا بهره‌مند شوند.
                    </p>
                  </div>
                </div>
                <div className="relative h-80 md:h-auto w-full rounded-xl overflow-hidden shadow-lg">
                  <img 
                    src="https://images.unsplash.com/photo-1618375531912-867984bdfd87?q=80&w=1974" 
                    alt="ملی گلد" 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                  <div className="absolute bottom-6 left-6 bg-white/90 backdrop-blur-sm text-primary font-bold px-4 py-2 rounded-lg">
                    از سال ۱۴۰۰ در خدمت شما
                  </div>
                </div>
              </div>
            </div>
            
            {/* Our Values Section */}
            <div className="mb-20">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold mb-4 text-gray-800">ارزش‌های ما</h2>
                <p className="text-gray-600 max-w-2xl mx-auto">
                  ارزش‌های بنیادی ما هستند که مسیر حرکت ما را مشخص می‌کنند و به ما کمک می‌کنند تا بهترین خدمات را به مشتریان خود ارائه دهیم
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {coreValues.map((value, index) => (
                  <div key={index} className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                    <div className="mb-4 flex justify-center">
                      {value.icon}
                    </div>
                    <h3 className="text-xl font-bold mb-2 text-center text-gray-800">{value.title}</h3>
                    <p className="text-gray-600 text-center">{value.description}</p>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Our Services Section */}
            <div className="mb-20 bg-gradient-to-r from-primary to-purple-700 rounded-3xl p-10 text-white">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold mb-4">خدمات ما</h2>
                <p className="text-white/80 max-w-2xl mx-auto">
                  ما در ملی گلد طیف گسترده‌ای از خدمات را برای پاسخگویی به نیازهای متنوع مشتریان ارائه می‌دهیم
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {coreFeatures.map((feature, index) => (
                  <div key={index} className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 hover:bg-white/20 transition-colors">
                    <div className="mb-4 inline-flex p-3 rounded-full bg-gradient-to-r from-primary to-purple-500">
                      {feature.icon}
                    </div>
                    <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                    <p className="text-white/80">{feature.description}</p>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Our History Section */}
            <div className="mb-20">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold mb-4 text-gray-800">تاریخچه ملی گلد</h2>
                <p className="text-gray-600 max-w-2xl mx-auto">
                  نگاهی به مسیر رشد و توسعه ملی گلد از زمان تأسیس تاکنون
                </p>
              </div>
              
              <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-primary/20 transform -translate-x-1/2 hidden md:block"></div>
                
                <div className="space-y-12">
                  {companyHistory.map((milestone, index) => (
                    <div key={index} className={`relative flex flex-col md:flex-row ${index % 2 === 0 ? 'md:flex-row-reverse' : ''} items-center md:gap-8`}>
                      {/* Year bubble */}
                      <div className="z-10 w-16 h-16 flex items-center justify-center rounded-full bg-primary text-white font-bold mb-4 md:mb-0">
                        {milestone.year}
                      </div>
                      
                      {/* Content */}
                      <div className={`bg-white rounded-xl p-6 shadow-sm w-full md:w-5/12 text-center md:text-right ${index % 2 === 0 ? 'md:text-left' : ''}`}>
                        <h3 className="text-xl font-bold mb-2 text-gray-800">{milestone.title}</h3>
                        <p className="text-gray-600">{milestone.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Team Section */}
            <div className="mb-20">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold mb-4 text-gray-800">تیم ما</h2>
                <p className="text-gray-600 max-w-2xl mx-auto">
                  متخصصان با تجربه‌ای که در ملی گلد در تلاش هستند تا بهترین خدمات را به شما ارائه دهند
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {teamMembers.map((member) => (
                  <div key={member.id} className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow group">
                    <div className="relative h-64 overflow-hidden">
                      <img 
                        src={member.image} 
                        alt={member.name}
                        className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
                      <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                        <h3 className="text-xl font-bold">{member.name}</h3>
                        <p className="text-white/80">{member.role}</p>
                      </div>
                    </div>
                    <div className="p-6">
                      <p className="text-gray-600">{member.bio}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Call to Action */}
            <div className="mb-10 bg-gray-100 rounded-3xl p-10 text-center">
              <h2 className="text-3xl font-bold mb-4 text-gray-800">به خانواده ملی گلد بپیوندید</h2>
              <p className="text-gray-600 max-w-2xl mx-auto mb-8">
                با ملی گلد، سرمایه‌گذاری در طلا را به شکلی مدرن، امن و هوشمندانه تجربه کنید و از مزایای متعدد آن بهره‌مند شوید
              </p>
              <button className="bg-primary text-white px-8 py-3 rounded-lg font-medium hover:bg-primary/90 transition-colors">
                ثبت‌نام کنید
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 