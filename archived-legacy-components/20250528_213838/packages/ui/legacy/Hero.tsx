import React from 'react';
import Image from 'next/image';
import Button from './ui/Button';

const Hero = () => {
  return (
    <div className="relative bg-gradient-to-br from-[#f7fdfa] to-[#e0f2e9] rounded-3xl overflow-hidden mb-12">
      <div className="container mx-auto px-4 py-12 md:py-16 flex flex-col md:flex-row items-center">
        {/* Content */}
        <div className="md:w-1/2 z-10 text-right mb-8 md:mb-0">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-dark-400 leading-tight mb-4">
            خرید و فروش <span className="text-success">طلای آبشده</span> <br />
            با بهترین قیمت و کمترین کارمزد
          </h1>
          
          <p className="text-dark-300 text-lg mb-8 max-w-lg">
            ملّی گلد، سامانه قانونی خرید و فروش طلای آبشده با امکان تحویل فیزیکی و پشتیبانی ۲۴ ساعته
          </p>
          
          <div className="flex flex-wrap gap-4 justify-start">
            <Button size="lg">
              شروع معاملات
            </Button>
            <Button variant="outline" size="lg">
              مشاهده قیمت‌ها
            </Button>
          </div>
          
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'شعبه فعال', value: '۱۲+' },
              { label: 'کاربر فعال', value: '۲۵,۰۰۰+' },
              { label: 'پشتوانه طلا', value: '۳۰ کیلو' },
              { label: 'کارمزد', value: 'نیم درصد' },
            ].map((stat, index) => (
              <div key={index} className="bg-white rounded-xl p-3 text-center shadow-sm">
                <div className="text-xl font-bold text-success mb-1">{stat.value}</div>
                <div className="text-sm text-dark-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Image */}
        <div className="md:w-1/2 relative">
          <div className="relative w-full h-[300px] md:h-[400px] lg:h-[500px]">
            <Image
              src="/images/gold-coins.png"
              alt="طلای آبشده ملّی گلد"
              fill
              className="object-contain"
            />
          </div>
          
          {/* Floating elements */}
          <div className="absolute top-1/4 right-4 animate-float">
            <div className="bg-white p-3 rounded-xl shadow-lg text-center w-28">
              <div className="text-success font-bold">۱۸ عیار</div>
              <div className="text-xs text-dark-400">طلای استاندارد</div>
            </div>
          </div>
          
          <div className="absolute bottom-1/4 left-4 animate-float-delayed">
            <div className="bg-white p-3 rounded-xl shadow-lg text-center w-28">
              <div className="text-success font-bold">۲۴/۷</div>
              <div className="text-xs text-dark-400">پشتیبانی آنلاین</div>
            </div>
          </div>
          
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 -rotate-12 animate-pulse-light">
            <div className="bg-success/10 w-32 h-32 rounded-full flex items-center justify-center">
              <div className="bg-success/20 w-24 h-24 rounded-full flex items-center justify-center">
                <div className="bg-success text-white text-xl font-bold p-4 rounded-full">
                  ملّی گلد
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Background shape */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-success/5 rounded-full -mr-32 -mt-16" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-success/5 rounded-full -ml-48 -mb-24" />
    </div>
  );
};

export default Hero; 