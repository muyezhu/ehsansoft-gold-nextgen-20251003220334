"use client";

import Link from "next/link";
import Image from "next/image"; // Added import
import { useState } from "react";
import { ArrowLeft, Smartphone, Download, Shield, Zap, Clock, Sparkles, ChevronRight, ChevronDown, CheckCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

// FAQ types
type FAQ = {
  question: string;
  answer: string;
};

export default function ApplicationPage() {
  const [activeFeature, setActiveFeature] = useState(1);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  
  // Toggle FAQ
  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };
  
  // App features
  const features = [
    {
      id: 1,
      title: "معاملات آسان و سریع",
      description: "خرید و فروش طلا با چند کلیک ساده در هر زمان و مکان، بدون نیاز به مراجعه حضوری",
      icon: <Zap className="h-6 w-6 text-primary" />
    },
    {
      id: 2,
      title: "امنیت پیشرفته",
      description: "استفاده از فناوری‌های پیشرفته امنیتی برای محافظت از حساب و دارایی‌های شما",
      icon: <Shield className="h-6 w-6 text-primary" />
    },
    {
      id: 3,
      title: "معاملات خودکار",
      description: "تنظیم سفارش‌های خودکار برای خرید و فروش در قیمت‌های دلخواه بدون نیاز به پیگیری مداوم",
      icon: <Clock className="h-6 w-6 text-primary" />
    },
    {
      id: 4,
      title: "ویژگی‌های انحصاری",
      description: "دسترسی به ویژگی‌های اختصاصی مانند هدیه طلا، تحلیل‌های بازار و آموزش‌های تخصصی",
      icon: <Sparkles className="h-6 w-6 text-primary" />
    }
  ];
  
  // App screens - Sample images
  const appScreens = [
    "https://images.unsplash.com/photo-1678995632928-884edbacbd2c?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
    "https://images.unsplash.com/photo-1612178991541-b1ff8839d9a0?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
    "https://images.unsplash.com/photo-1605792657660-596af9009e82?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
    "https://images.unsplash.com/photo-1671920090611-9a40303b52cb?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80"
  ];
  
  // FAQ data
  const faqs: FAQ[] = [
    {
      question: "چگونه اپلیکیشن ملی گلد را دانلود کنم؟",
      answer: "شما می‌توانید اپلیکیشن ملی گلد را از طریق فروشگاه‌های معتبر اپلیکیشن شامل گوگل پلی (Android) و اپ استور (iOS) یا مستقیماً از وب‌سایت ما دانلود کنید. برای دانلود مستقیم، روی دکمه‌های دانلود در این صفحه کلیک کنید."
    },
    {
      question: "آیا برای استفاده از اپلیکیشن نیاز به ثبت‌نام دارم؟",
      answer: "بله، برای استفاده از امکانات اپلیکیشن ملی گلد نیاز به ثبت‌نام و احراز هویت دارید. فرآیند ثبت‌نام آسان است و می‌توانید با شماره موبایل یا ایمیل خود حساب کاربری ایجاد کنید. برای انجام معاملات، احراز هویت کامل ضروری است."
    },
    {
      question: "آیا استفاده از اپلیکیشن رایگان است؟",
      answer: "دانلود و استفاده از اپلیکیشن ملی گلد کاملاً رایگان است. کارمزد معاملات بر اساس حجم معامله محاسبه می‌شود که جزئیات آن در بخش تعرفه‌ها قابل مشاهده است."
    },
    {
      question: "اپلیکیشن چقدر حجم دارد؟",
      answer: "حجم نصب اپلیکیشن ملی گلد بسته به سیستم عامل متفاوت است. نسخه Android حدود 30 مگابایت و نسخه iOS حدود 35 مگابایت فضا اشغال می‌کند."
    },
    {
      question: "آیا می‌توانم در اپلیکیشن معاملات خودکار انجام دهم؟",
      answer: "بله، یکی از ویژگی‌های منحصر به فرد اپلیکیشن ملی گلد، امکان تنظیم سفارش‌های خودکار است. شما می‌توانید قیمت‌های مورد نظر خود برای خرید یا فروش خودکار را تعیین کنید و سیستم به محض رسیدن قیمت به حد تعیین شده، معامله را انجام می‌دهد."
    },
    {
      question: "آیا اپلیکیشن به روزرسانی‌های منظم دارد؟",
      answer: "بله، ما به طور مرتب اپلیکیشن را به‌روزرسانی می‌کنیم تا امکانات جدید اضافه شود و مشکلات احتمالی برطرف گردد. توصیه می‌کنیم همیشه آخرین نسخه اپلیکیشن را نصب داشته باشید."
    }
  ];

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1">
          {/* Hero Section */}
          <div className="bg-gradient-to-b from-primary/10 to-white">
            <div className="max-w-6xl mx-auto p-6 py-12 lg:py-20">
              <div className="flex items-center justify-between mb-12">
                <h1 className="text-2xl md:text-3xl font-bold text-dark-500">اپلیکیشن ملی گلد</h1>
                <Link href="/" className="text-primary flex items-center hover:underline">
                  <ArrowLeft className="h-4 w-4 ml-1" />
                  بازگشت به خانه
                </Link>
              </div>
              
              <div className="flex flex-col md:flex-row md:items-center gap-8 md:gap-12">
                <div className="md:w-1/2">
                  <h2 className="text-xl md:text-2xl lg:text-3xl font-bold text-dark-500 mb-4">
                    معامله طلا در هر زمان و مکان
                  </h2>
                  <p className="text-dark-400 mb-8 leading-relaxed">
                    با اپلیکیشن ملی گلد، می‌توانید به آسانی و در هر زمان و مکانی طلا خرید و فروش کنید.
                    همه امکانات پلتفرم ملی گلد را در گوشی همراه خود داشته باشید.
                  </p>
                  
                  <div className="space-y-4 mb-8">
                    <div className="flex items-center">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center ml-3">
                        <CheckCircle className="h-4 w-4 text-primary" />
                      </div>
                      <span className="text-dark-500">قیمت‌های لحظه‌ای طلا</span>
                    </div>
                    <div className="flex items-center">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center ml-3">
                        <CheckCircle className="h-4 w-4 text-primary" />
                      </div>
                      <span className="text-dark-500">معاملات سریع و امن</span>
                    </div>
                    <div className="flex items-center">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center ml-3">
                        <CheckCircle className="h-4 w-4 text-primary" />
                      </div>
                      <span className="text-dark-500">پشتیبانی ۲۴/۷</span>
                    </div>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row gap-4">
                    <a
                      href="#download"
                      className="bg-primary text-white rounded-xl py-3 px-6 font-medium flex items-center justify-center"
                    >
                      <Download className="h-5 w-5 ml-2" />
                      دانلود مستقیم
                    </a>
                    <a
                      href="#features"
                      className="border border-primary text-primary bg-white rounded-xl py-3 px-6 font-medium flex items-center justify-center"
                    >
                      ویژگی‌های اپلیکیشن
                    </a>
                  </div>
                </div>
                
                <div className="md:w-1/2 flex justify-center">
                  <div className="relative h-96 w-64">
                    <div className="absolute top-0 right-0 h-full w-full bg-primary/20 rounded-3xl -rotate-6"></div>
                    <div className="absolute top-0 right-0 h-full w-full bg-primary/10 rounded-3xl rotate-3"></div>
                    <div className="absolute top-0 right-0 h-full w-full bg-white rounded-3xl shadow-lg border border-gray-200 overflow-hidden">
                      <Image
                        src="https://images.unsplash.com/photo-1535303311164-664fc9ec6532?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"
                        alt="MelliGold App Showcase" // Slightly more descriptive
                        fill
                        style={{ objectFit: 'cover' }}
                        sizes="(max-width: 768px) 80vw, 50vw"
                        priority // This image is in the hero section
                        // TODO: Add 'images.unsplash.com' to next.config.js image domains
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Features Section */}
          <section id="features" className="py-16">
            <div className="max-w-6xl mx-auto px-6">
              <div className="text-center mb-12">
                <h2 className="text-2xl md:text-3xl font-bold text-dark-500 mb-4">
                  ویژگی‌های اپلیکیشن ملی گلد
                </h2>
                <p className="text-dark-400 max-w-2xl mx-auto">
                  اپلیکیشن ملی گلد با امکانات پیشرفته به شما کمک می‌کند تا تجربه سرمایه‌گذاری در طلا را به بهترین شکل داشته باشید.
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
                <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                  <div className="relative h-96">
                    <Image
                      src={appScreens[activeFeature - 1]}
                      alt={`MelliGold App Screenshot: ${features.find(f => f.id === activeFeature)?.title || 'Feature'}`}
                      fill
                      style={{ objectFit: 'cover' }}
                      sizes="(max-width: 768px) 90vw, 50vw"
                       // TODO: Add 'images.unsplash.com' to next.config.js image domains
                    />
                  </div>
                </div>
                
                <div className="space-y-6">
                  {features.map(feature => (
                    <div
                      key={feature.id}
                      onClick={() => setActiveFeature(feature.id)}
                      className={`border rounded-xl p-5 cursor-pointer transition-all ${
                        activeFeature === feature.id
                          ? "border-primary bg-primary/5"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-start">
                        <div className="h-12 w-12 rounded-full bg-white flex items-center justify-center ml-4 shadow-sm">
                          {feature.icon}
                        </div>
                        <div>
                          <h3 className="font-bold text-dark-500 mb-2">{feature.title}</h3>
                          <p className="text-dark-400 text-sm">{feature.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
          
          {/* Download Section */}
          <section id="download" className="py-16 bg-primary/5">
            <div className="max-w-6xl mx-auto px-6">
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="flex flex-col md:flex-row">
                  <div className="md:w-1/2 p-8 md:p-12">
                    <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mb-6">
                      <Smartphone className="h-7 w-7 text-primary" />
                    </div>
                    
                    <h2 className="text-2xl font-bold text-dark-500 mb-4">
                      اپلیکیشن ملی گلد را دانلود کنید
                    </h2>
                    <p className="text-dark-400 mb-8">
                      با دانلود اپلیکیشن ملی گلد، دسترسی سریع و آسان به بازار طلا را در هر زمان و مکان داشته باشید.
                      نسخه‌های iOS و Android در دسترس هستند.
                    </p>
                    
                    <div className="flex flex-col sm:flex-row gap-4">
                      <a
                        href="#"
                        className="bg-dark-500 text-white rounded-xl py-3 px-6 font-medium flex items-center justify-center"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 ml-2" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17.5227 12.0068C17.5 11.3121 17.765 10.7168 18.285 10.238C17.8742 9.62944 17.2235 9.22475 16.5043 9.09944C15.8174 8.97897 15.0767 9.29871 14.7252 9.48528C14.3502 9.68025 14.0819 9.83472 13.6824 9.83472C13.2487 9.83472 12.9629 9.66544 12.6051 9.46353C12.1706 9.21434 11.7023 8.94206 11.0297 8.99972C9.86032 9.0912 8.82639 9.79538 8.31859 10.8729C7.29481 12.9947 8.01892 16.0839 9.9322 17.9458C10.8792 18.8631 11.9806 19.9116 13.4533 19.8683C13.9627 19.8498 14.3443 19.676 14.7098 19.5091C15.1443 19.3121 15.5624 19.1221 16.2732 19.1221C16.9588 19.1221 17.3588 19.3052 17.7764 19.4932C18.1568 19.6663 18.5228 19.8352 19.0669 19.8242C20.609 19.7987 21.5614 18.8982 22.4896 18.0026C23.3992 17.1197 23.772 16.2836 23.835 16.1351L23.8408 16.1216C23.8536 16.0923 23.8676 16.0596 23.8295 16.033C23.7964 16.0098 22.2605 15.0222 22.2391 13.151C22.2232 11.6299 23.4661 10.7422 23.5411 10.6918C23.5517 10.6846 23.5611 10.6758 23.569 10.6658C22.8162 9.53113 21.544 9.44853 21.0003 9.43608C20.5328 9.42497 20.0499 9.58663 19.6346 9.7404C19.2252 9.89162 18.859 10.0316 18.5754 10.0316C18.2617 10.0316 17.8881 9.88028 17.457 9.70483C17.0551 9.5397 16.6187 9.36178 16.1686 9.36178C16.1297 9.36178 16.0909 9.36279 16.052 9.36479C15.2737 9.40883 14.5485 9.8311 14.076 10.4662C13.5818 11.1342 13.3229 12.0432 13.3452 12.9794C13.3678 14.0344 13.7711 15.0682 14.4474 15.8843L14.461 15.9024C14.4809 15.9273 14.513 15.9396 14.546 15.9332C14.7428 15.8895 15.2693 15.7278 15.7895 15.3647C16.2698 15.0256 16.6948 14.5179 16.9343 13.8838C17.129 13.3802 17.2371 12.6937 17.5227 12.0068Z" />
                          <path d="M13.0722 7.60663C13.6908 6.96031 13.9951 6.12277 13.9097 5.28248C13.1218 5.3392 12.3693 5.72519 11.8216 6.32246C11.2904 6.90081 10.906 7.79039 11.004 8.59677C11.8674 8.6346 12.4755 8.22809 13.0722 7.60663Z" />
                        </svg>
                        دانلود برای iOS
                      </a>
                      <a
                        href="#"
                        className="bg-dark-500 text-white rounded-xl py-3 px-6 font-medium flex items-center justify-center"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 ml-2" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M3.00977 5.83789C3.00977 5.28561 3.45748 4.83789 4.00977 4.83789H20C20.5523 4.83789 21 5.28561 21 5.83789V17.1621C21 18.2667 20.1046 19.1621 19 19.1621H5C3.89543 19.1621 3 18.2667 3 17.1621V6.16211C3 6.11449 3.00333 6.06765 3.00977 6.0218V5.83789ZM5 8.06165V17.1621H19V8.06199L14.1215 12.9405C12.9499 14.1121 11.0504 14.1121 9.87885 12.9405L5 8.06165ZM6.57232 6.80554H17.428L12.7073 11.5263C12.3168 11.9168 11.6836 11.9168 11.2931 11.5263L6.57232 6.80554Z" />
                        </svg>
                        دانلود برای Android
                      </a>
                    </div>
                    
                    <div className="mt-8">
                      <p className="text-dark-300 text-sm">یا با اسکن کد QR زیر دانلود کنید:</p>
                      <div className="mt-4 bg-white w-32 h-32 border border-gray-200 flex items-center justify-center p-1"> {/* Added padding for QR */}
                        <Image
                          src="https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=https://melligold.com/app" 
                          alt="QR Code for MelliGold App Download" // Slightly more descriptive
                          width={112} // w-28 is 112px
                          height={112} // h-28 is 112px
                          // TODO: Add 'api.qrserver.com' to next.config.js image domains
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="md:w-1/2 relative overflow-hidden hidden md:block">
                    {/* Decorative elements, not img tags */}
                    <div className="absolute -bottom-10 -right-10 h-80 w-80 bg-primary/10 rounded-full"></div>
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                      {/* This is the fourth image identified by grep */}
                      <Image
                        src="https://images.unsplash.com/photo-1640448708921-44835d0b5d0f?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80"
                        alt="MelliGold App displayed on mobile devices" // More descriptive
                        width={400} // Estimated from max-w-md (approx 448px), using a common image width
                        height={300} // Placeholder height, assuming a 4:3 or similar aspect ratio
                        style={{ objectFit: 'contain' }} // 'contain' might be better if actual aspect ratio unknown
                        className="max-w-md"
                        // TODO: Verify actual dimensions and aspect ratio for this image.
                        // TODO: Add 'images.unsplash.com' to next.config.js image domains
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
          
          {/* FAQ Section */}
          <section className="py-16">
            <div className="max-w-4xl mx-auto px-6">
              <div className="text-center mb-12">
                <h2 className="text-2xl md:text-3xl font-bold text-dark-500 mb-4">
                  سوالات متداول
                </h2>
                <p className="text-dark-400">
                  پاسخ سوالات رایج درباره اپلیکیشن ملی گلد
                </p>
              </div>
              
              <div className="space-y-4">
                {faqs.map((faq, index) => (
                  <div
                    key={index}
                    className="border border-gray-200 rounded-xl overflow-hidden"
                  >
                    <button
                      onClick={() => toggleFaq(index)}
                      className="w-full flex items-center justify-between p-5 text-right bg-white hover:bg-gray-50"
                    >
                      <span className="font-medium text-dark-500">{faq.question}</span>
                      <ChevronDown
                        className={`h-5 w-5 text-dark-400 transition-transform ${
                          openFaq === index ? "transform rotate-180" : ""
                        }`}
                      />
                    </button>
                    
                    {openFaq === index && (
                      <div className="p-5 bg-gray-50 border-t border-gray-200">
                        <p className="text-dark-400">{faq.answer}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
          
          {/* CTA Section */}
          <section className="py-16 bg-primary/10">
            <div className="max-w-4xl mx-auto px-6 text-center">
              <h2 className="text-2xl md:text-3xl font-bold text-dark-500 mb-4">
                همین حالا شروع کنید
              </h2>
              <p className="text-dark-400 mb-8">
                با دانلود اپلیکیشن ملی گلد، دنیای سرمایه‌گذاری در طلا را در دستان خود داشته باشید.
              </p>
              
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <a
                  href="#"
                  className="bg-primary text-white rounded-xl py-3 px-6 font-medium flex items-center justify-center"
                >
                  <Download className="h-5 w-5 ml-2" />
                  دانلود اپلیکیشن
                </a>
                <Link
                  href="/contact-us"
                  className="border border-primary text-primary bg-white rounded-xl py-3 px-6 font-medium flex items-center justify-center"
                >
                  تماس با پشتیبانی
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
