import React from 'react';
import { cn } from '../lib/utils';
import Card from './ui/Card';

interface FeatureProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  className?: string;
}

const Feature: React.FC<FeatureProps> = ({ icon, title, description, className }) => {
  return (
    <Card className={cn('hover:shadow-md transition-all duration-300', className)}>
      <div className="text-center p-4">
        <div className="w-16 h-16 bg-success/10 text-success flex items-center justify-center rounded-full mx-auto mb-4">
          {icon}
        </div>
        <h3 className="text-lg font-medium text-dark-400 mb-2">{title}</h3>
        <p className="text-dark-300 text-sm">{description}</p>
      </div>
    </Card>
  );
};

const FeatureSection = () => {
  const features = [
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
        </svg>
      ),
      title: 'حفظ و نگهداری امن طلا',
      description: 'نگهداری طلا در خزانه‌های بانک ملّی با بالاترین استانداردهای امنیتی',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/>
        </svg>
      ),
      title: 'معاملات ۲۴ ساعته',
      description: 'امکان خرید و فروش طلای آبشده در تمام ساعات شبانه‌روز و ایام هفته',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
        </svg>
      ),
      title: 'کمترین کارمزد',
      description: 'کارمزد نیم درصد در خرید و فروش، کمترین میزان کارمزد در کشور',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="2" x2="12" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
        </svg>
      ),
      title: 'قیمت بدون اختلاف',
      description: 'قیمت خرید و فروش یکسان بدون اختلاف قیمت رایج در بازار',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
        </svg>
      ),
      title: 'تحویل فیزیکی آنی',
      description: 'امکان تحویل فیزیکی بدون کارمزد و مشاهده آنلاین قطعات',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 18a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2"/><rect width="18" height="11" x="3" y="7" rx="2"/><path d="M7 7V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"/><line x1="12" y1="12" x2="12" y2="12.01"/>
        </svg>
      ),
      title: 'صندوق طلای اختصاصی',
      description: 'سرمایه‌گذاری و پس‌انداز آنلاین طلا با امکان برداشت لحظه‌ای',
    },
  ];

  return (
    <div className="py-12 md:py-16">
      <div className="text-center mb-12">
        <h2 className="text-2xl md:text-3xl font-bold text-dark-400 mb-4">
          چرا <span className="text-success">ملّی گلد</span> را انتخاب کنیم؟
        </h2>
        <p className="text-dark-300 max-w-2xl mx-auto">
          ملّی‌گلد مجموعه‌ای از ویژگی‌ها و امکانات منحصربه‌فرد را برای کاربران خود فراهم کرده تا تجربه خرید و فروش طلا را به ساده‌ترین شکل ممکن ارائه دهد.
        </p>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((feature, index) => (
          <Feature
            key={index}
            icon={feature.icon}
            title={feature.title}
            description={feature.description}
          />
        ))}
      </div>
    </div>
  );
};

export default FeatureSection; 