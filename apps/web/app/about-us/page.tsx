"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Users, Shield, TrendingUp, Award, CheckCircle, Building, MapPin, Phone, Mail, Globe } from "lucide-react";
import NavBar from "@/components/layout/NavBar";
import { Sidebar } from "@/components/layout/Sidebar";

export default function AboutUs() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("company");
  
  // Company information
  const companyInfo = {
    name: "ملی گلد (MelliGold)",
    founded: "1395",
    employees: "50+",
    headquarters: "تهران، ایران",
    description: "ملی گلد یک پلتفرم پیشرو در زمینه خرید، فروش و نگهداری طلای آنلاین است که با هدف دسترسی آسان، امن و مقرون به صرفه به بازار طلا برای همه ایرانیان ایجاد شده است.",
    mission: "ماموریت ما خلق فرصت‌های سرمایه‌گذاری در بازار طلا با حذف موانع سنتی، فراهم کردن ابزارهای مدرن مالی و ایجاد تجربه‌ای امن و شفاف برای کاربران است.",
    vision: "چشم‌انداز ما تبدیل شدن به نخستین انتخاب ایرانیان برای سرمایه‌گذاری و معاملات طلا و نقش آفرینی در ارتقای سواد مالی و دسترسی عادلانه به بازارهای طلا است."
  };
  
  // Core values
  const coreValues = [
    {
      title: "امنیت",
      description: "امنیت دارایی‌های مشتریان و حفاظت از اطلاعات آن‌ها در بالاترین اولویت ما قرار دارد.",
      icon: <Shield className="h-10 w-10 text-primary" />
    },
    {
      title: "شفافیت",
      description: "ما به شفافیت کامل در تمام معاملات، قیمت‌گذاری‌ها و فرآیندهای کاری خود متعهد هستیم.",
      icon: <TrendingUp className="h-10 w-10 text-primary" />
    },
    {
      title: "کیفیت",
      description: "ارائه خدمات با کیفیت و محصولات استاندارد با عیار مشخص و تضمین شده به مشتریان.",
      icon: <Award className="h-10 w-10 text-primary" />
    },
    {
      title: "نوآوری",
      description: "نوآوری مستمر در ارائه راهکارهای مدرن برای سرمایه‌گذاری و معاملات طلا با استفاده از فناوری‌های پیشرفته.",
      icon: <CheckCircle className="h-10 w-10 text-primary" />
    }
  ];
  
  // Team members (featuring placeholder data)
  const teamMembers = [
    {
      name: "علی محمدی",
      position: "مدیرعامل و بنیانگذار",
      image: "https://i.pravatar.cc/300?img=1",
      bio: "علی بیش از 15 سال تجربه در بازارهای مالی و صنعت طلا دارد و قبل از تاسیس ملی گلد، مدیر ارشد یکی از بزرگترین صرافی‌های ارز دیجیتال بوده است."
    },
    {
      name: "سارا احمدی",
      position: "مدیر فنی",
      image: "https://i.pravatar.cc/300?img=5",
      bio: "سارا با بیش از 10 سال تجربه در توسعه نرم‌افزار و سیستم‌های مالی، زیرساخت‌های فنی ملی گلد را مدیریت می‌کند."
    },
    {
      name: "امیر رضایی",
      position: "مدیر عملیات",
      image: "https://i.pravatar.cc/300?img=3",
      bio: "امیر با تجربه گسترده در مدیریت زنجیره تامین و لجستیک، مسئولیت عملیات روزانه و تحویل فیزیکی طلا را بر عهده دارد."
    },
    {
      name: "مریم کریمی",
      position: "مدیر بازاریابی",
      image: "https://i.pravatar.cc/300?img=9",
      bio: "مریم با تخصص در بازاریابی دیجیتال و استراتژی برند، مسئول رشد و توسعه بازار ملی گلد است."
    }
  ];
  
  // Certifications and licenses
  const certifications = [
    {
      title: "مجوز فعالیت از اتحادیه طلا و جواهر",
      description: "ملی گلد دارای مجوز رسمی از اتحادیه طلا و جواهر برای خرید و فروش طلا است."
    },
    {
      title: "گواهینامه استاندارد کیفیت ISO 9001",
      description: "ما دارای گواهینامه بین‌المللی ISO 9001 در زمینه مدیریت کیفیت خدمات هستیم."
    },
    {
      title: "مجوز فعالیت از وزارت صنعت، معدن و تجارت",
      description: "ملی گلد با مجوز رسمی از وزارت صمت فعالیت می‌کند."
    },
    {
      title: "عضویت در انجمن فین‌تک ایران",
      description: "ما عضو فعال انجمن فین‌تک ایران و از پیشگامان فناوری مالی در صنعت طلا هستیم."
    }
  ];
  
  // Contact information
  const contactInfo = {
    addresses: [
      {
        title: "دفتر مرکزی",
        address: "تهران، خیابان ولیعصر، بالاتر از میدان ونک، برج آسمان، طبقه 12",
        phone: "021-12345678",
        email: "info@melligold.com"
      },
      {
        title: "شعبه اصفهان",
        address: "اصفهان، خیابان چهارباغ بالا، مجتمع تجاری پارسیان، طبقه 3، واحد 302",
        phone: "031-12345678",
        email: "isfahan@melligold.com"
      }
    ],
    social: [
      { name: "Instagram", url: "https://instagram.com/melligold" },
      { name: "Twitter", url: "https://twitter.com/melligold" },
      { name: "LinkedIn", url: "https://linkedin.com/company/melligold" },
      { name: "Telegram", url: "https://t.me/melligold" }
    ]
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <NavBar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-dark-500">درباره ملی گلد</h1>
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
                      پیشگام در معاملات امن و آسان طلا
                    </h2>
                    <p className="text-dark-400 leading-relaxed">
                      ملی گلد با ترکیب تخصص در بازار طلا و فناوری پیشرفته، تجربه‌ای متفاوت از سرمایه‌گذاری و خرید و فروش طلا را برای شما فراهم می‌کند.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Tab Navigation */}
            <div className="flex overflow-x-auto pb-2 mb-6 -mx-2 px-2">
              <button
                onClick={() => setActiveTab("company")}
                className={`px-4 py-2 rounded-xl whitespace-nowrap mr-3 ${
                  activeTab === "company" 
                    ? "bg-primary text-white" 
                    : "bg-white border border-gray-200 text-dark-400"
                }`}
              >
                <Building className="w-4 h-4 inline-block ml-1" />
                درباره شرکت
              </button>
              <button
                onClick={() => setActiveTab("values")}
                className={`px-4 py-2 rounded-xl whitespace-nowrap mr-3 ${
                  activeTab === "values" 
                    ? "bg-primary text-white" 
                    : "bg-white border border-gray-200 text-dark-400"
                }`}
              >
                <Shield className="w-4 h-4 inline-block ml-1" />
                ارزش‌های ما
              </button>
              <button
                onClick={() => setActiveTab("team")}
                className={`px-4 py-2 rounded-xl whitespace-nowrap mr-3 ${
                  activeTab === "team" 
                    ? "bg-primary text-white" 
                    : "bg-white border border-gray-200 text-dark-400"
                }`}
              >
                <Users className="w-4 h-4 inline-block ml-1" />
                تیم ما
              </button>
              <button
                onClick={() => setActiveTab("certifications")}
                className={`px-4 py-2 rounded-xl whitespace-nowrap mr-3 ${
                  activeTab === "certifications" 
                    ? "bg-primary text-white" 
                    : "bg-white border border-gray-200 text-dark-400"
                }`}
              >
                <Award className="w-4 h-4 inline-block ml-1" />
                مجوزها و گواهی‌نامه‌ها
              </button>
              <button
                onClick={() => setActiveTab("contact")}
                className={`px-4 py-2 rounded-xl whitespace-nowrap ${
                  activeTab === "contact" 
                    ? "bg-primary text-white" 
                    : "bg-white border border-gray-200 text-dark-400"
                }`}
              >
                <Phone className="w-4 h-4 inline-block ml-1" />
                تماس با ما
              </button>
            </div>
            
            {/* Tab Content */}
            <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
              {/* Company Info */}
              {activeTab === "company" && (
                <div>
                  <h2 className="text-xl font-bold text-dark-500 mb-6">درباره ملی گلد</h2>
                  
                  <div className="space-y-6">
                    <div className="prose max-w-none text-dark-500">
                      <p className="leading-relaxed">
                        {companyInfo.description}
                      </p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
                      <div className="bg-gray-50 rounded-xl p-6">
                        <h3 className="text-lg font-bold text-dark-500 mb-3">ماموریت ما</h3>
                        <p className="text-dark-400 leading-relaxed">
                          {companyInfo.mission}
                        </p>
                      </div>
                      
                      <div className="bg-gray-50 rounded-xl p-6">
                        <h3 className="text-lg font-bold text-dark-500 mb-3">چشم‌انداز ما</h3>
                        <p className="text-dark-400 leading-relaxed">
                          {companyInfo.vision}
                        </p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
                      <div className="bg-primary/5 rounded-xl p-4 text-center">
                        <h4 className="font-bold text-primary text-lg mb-1">
                          {companyInfo.founded}
                        </h4>
                        <p className="text-dark-400 text-sm">سال تاسیس</p>
                      </div>
                      
                      <div className="bg-primary/5 rounded-xl p-4 text-center">
                        <h4 className="font-bold text-primary text-lg mb-1">
                          {companyInfo.employees}
                        </h4>
                        <p className="text-dark-400 text-sm">کارمند</p>
                      </div>
                      
                      <div className="bg-primary/5 rounded-xl p-4 text-center">
                        <h4 className="font-bold text-primary text-lg mb-1">
                          ۱۰۰,۰۰۰+
                        </h4>
                        <p className="text-dark-400 text-sm">کاربر فعال</p>
                      </div>
                      
                      <div className="bg-primary/5 rounded-xl p-4 text-center">
                        <h4 className="font-bold text-primary text-lg mb-1">
                          ۵۰۰+
                        </h4>
                        <p className="text-dark-400 text-sm">تراکنش روزانه</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Core Values */}
              {activeTab === "values" && (
                <div>
                  <h2 className="text-xl font-bold text-dark-500 mb-6">ارزش‌های ما</h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {coreValues.map((value, index) => (
                      <div key={index} className="bg-gray-50 rounded-xl p-6 flex items-start">
                        <div className="mr-4 mt-1">
                          {value.icon}
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-dark-500 mb-2">{value.title}</h3>
                          <p className="text-dark-400 leading-relaxed">{value.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-10 bg-primary/5 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-dark-500 mb-4">تعهد ما به مشتریان</h3>
                    <p className="text-dark-400 leading-relaxed mb-6">
                      در ملی گلد، ما متعهد به ارائه بهترین تجربه ممکن به مشتریان خود هستیم. این تعهد شامل موارد زیر است:
                    </p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-primary mt-0.5 ml-2" />
                        <p className="text-dark-500">قیمت‌گذاری شفاف و رقابتی</p>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-primary mt-0.5 ml-2" />
                        <p className="text-dark-500">امنیت بالای دارایی‌ها</p>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-primary mt-0.5 ml-2" />
                        <p className="text-dark-500">پشتیبانی 24/7</p>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-primary mt-0.5 ml-2" />
                        <p className="text-dark-500">تحویل سریع و مطمئن</p>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-primary mt-0.5 ml-2" />
                        <p className="text-dark-500">آموزش و راهنمایی مستمر</p>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-primary mt-0.5 ml-2" />
                        <p className="text-dark-500">بهبود مداوم خدمات</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Team Section */}
              {activeTab === "team" && (
                <div>
                  <h2 className="text-xl font-bold text-dark-500 mb-6">تیم ما</h2>
                  
                  <p className="text-dark-400 leading-relaxed mb-8">
                    تیم ملی گلد متشکل از متخصصان باتجربه در حوزه‌های مالی، فناوری و بازار طلا است که با هدف ارائه بهترین خدمات به مشتریان گرد هم آمده‌اند.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {teamMembers.map((member, index) => (
                      <div key={index} className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                        <div className="relative h-48 overflow-hidden">
                          <Image
                            src={member.image} 
                            alt={member.name}
                            fill
                            style={{ objectFit: 'cover' }}
                            sizes="(max-width: 640px) 90vw, (max-width: 768px) 45vw, (max-width: 1024px) 30vw, 23vw" // Adjusted example sizes based on grid
                            // It's good practice to configure remote patterns in next.config.js for external images
                            // e.g., for i.pravatar.cc
                          />
                        </div>
                        <div className="p-4">
                          <h3 className="font-bold text-dark-500 mb-1">{member.name}</h3>
                          <p className="text-primary text-sm mb-3">{member.position}</p>
                          <p className="text-dark-400 text-sm leading-relaxed">{member.bio}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-10 bg-primary/5 rounded-xl p-6 text-center">
                    <h3 className="text-lg font-bold text-dark-500 mb-3">به تیم ما بپیوندید</h3>
                    <p className="text-dark-400 leading-relaxed max-w-2xl mx-auto mb-4">
                      ما همواره به دنبال استعدادهای درخشان برای پیوستن به تیم خود هستیم. اگر به دنبال چالش‌های جدید در صنعت فین‌تک و طلا هستید، با ما همراه شوید.
                    </p>
                    <Link href="/careers" className="inline-block bg-primary text-white rounded-xl py-2 px-6">
                      مشاهده فرصت‌های شغلی
                    </Link>
                  </div>
                </div>
              )}
              
              {/* Certifications Section */}
              {activeTab === "certifications" && (
                <div>
                  <h2 className="text-xl font-bold text-dark-500 mb-6">مجوزها و گواهی‌نامه‌ها</h2>
                  
                  <p className="text-dark-400 leading-relaxed mb-8">
                    ملی گلد با اخذ مجوزهای رسمی و گواهی‌نامه‌های معتبر، به صورت کاملاً قانونی و در چارچوب قوانین و مقررات کشور فعالیت می‌کند.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {certifications.map((cert, index) => (
                      <div key={index} className="bg-gray-50 rounded-xl p-6">
                        <h3 className="font-bold text-dark-500 mb-2 flex items-center">
                          <Award className="h-5 w-5 text-primary ml-2" />
                          {cert.title}
                        </h3>
                        <p className="text-dark-400 leading-relaxed">{cert.description}</p>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-10 space-y-6">
                    <h3 className="text-lg font-bold text-dark-500">تضمین کیفیت و اصالت</h3>
                    <p className="text-dark-400 leading-relaxed">
                      تمامی محصولات طلای ملی گلد دارای گواهی اصالت و خلوص بوده و مطابق با استانداردهای بین‌المللی عیارسنجی می‌شوند. مشتریان می‌توانند با اطمینان خاطر از اصالت و کیفیت طلای خریداری شده، سرمایه‌گذاری کنند.
                    </p>
                    
                    <div className="flex flex-wrap gap-4 justify-center">
                      <div className="bg-white p-4 rounded-xl border border-gray-100 text-center w-32">
                        <div className="h-16 flex items-center justify-center mb-2">
                          <Award className="h-12 w-12 text-primary/30" />
                        </div>
                        <p className="text-dark-500 text-sm font-medium">استاندارد ملی</p>
                      </div>
                      <div className="bg-white p-4 rounded-xl border border-gray-100 text-center w-32">
                        <div className="h-16 flex items-center justify-center mb-2">
                          <Award className="h-12 w-12 text-primary/30" />
                        </div>
                        <p className="text-dark-500 text-sm font-medium">ISO 9001</p>
                      </div>
                      <div className="bg-white p-4 rounded-xl border border-gray-100 text-center w-32">
                        <div className="h-16 flex items-center justify-center mb-2">
                          <Award className="h-12 w-12 text-primary/30" />
                        </div>
                        <p className="text-dark-500 text-sm font-medium">اتحادیه طلا</p>
                      </div>
                      <div className="bg-white p-4 rounded-xl border border-gray-100 text-center w-32">
                        <div className="h-16 flex items-center justify-center mb-2">
                          <Award className="h-12 w-12 text-primary/30" />
                        </div>
                        <p className="text-dark-500 text-sm font-medium">نماد اعتماد</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Contact Section */}
              {activeTab === "contact" && (
                <div>
                  <h2 className="text-xl font-bold text-dark-500 mb-6">تماس با ما</h2>
                  
                  <p className="text-dark-400 leading-relaxed mb-8">
                    شما می‌توانید از طریق راه‌های ارتباطی زیر با ما در تماس باشید. تیم پشتیبانی ما آماده پاسخگویی به سوالات و پیشنهادات شما است.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                    {contactInfo.addresses.map((address, index) => (
                      <div key={index} className="bg-gray-50 rounded-xl p-6">
                        <h3 className="font-bold text-dark-500 mb-4 flex items-center">
                          <Building className="h-5 w-5 text-primary ml-2" />
                          {address.title}
                        </h3>
                        
                        <div className="space-y-3">
                          <div className="flex items-start">
                            <MapPin className="h-5 w-5 text-primary mt-1 ml-2" />
                            <p className="text-dark-400">{address.address}</p>
                          </div>
                          
                          <div className="flex items-center">
                            <Phone className="h-5 w-5 text-primary ml-2" />
                            <p className="text-dark-400">{address.phone}</p>
                          </div>
                          
                          <div className="flex items-center">
                            <Mail className="h-5 w-5 text-primary ml-2" />
                            <p className="text-dark-400">{address.email}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-bold text-dark-500 mb-4">ما را در شبکه‌های اجتماعی دنبال کنید</h3>
                    
                    <div className="flex flex-wrap gap-3">
                      {contactInfo.social.map((platform, index) => (
                        <Link 
                          key={index}
                          href={platform.url}
                          target="_blank"
                          className="bg-primary/10 hover:bg-primary/20 text-primary rounded-xl py-2 px-4 flex items-center"
                        >
                          <Globe className="h-5 w-5 ml-2" />
                          {platform.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
