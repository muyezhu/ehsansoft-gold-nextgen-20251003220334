import React from 'react';
import Image from 'next/image';
import Card from './ui/Card';
import { cn } from '../lib/utils';

interface TestimonialProps {
  name: string;
  role: string;
  content: string;
  image: string;
}

const TestimonialCard: React.FC<TestimonialProps> = ({ name, role, content, image }) => {
  return (
    <Card className="p-6 h-full flex flex-col">
      <div className="flex items-center mb-4">
        <div className="relative w-12 h-12 overflow-hidden rounded-full border-2 border-success/20">
          <Image
            src={image}
            alt={name}
            fill
            className="object-cover"
          />
        </div>
        <div className="mr-3">
          <h4 className="font-medium text-dark-400">{name}</h4>
          <p className="text-sm text-dark-300">{role}</p>
        </div>
      </div>
      
      <div className="mb-4">
        <div className="flex mb-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <svg 
              key={star} 
              xmlns="http://www.w3.org/2000/svg" 
              width="16" 
              height="16" 
              viewBox="0 0 24 24" 
              fill="gold"
              className="mr-1"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          ))}
        </div>
      </div>
      
      <p className="text-dark-300 flex-grow">{content}</p>
      
      <div className="mt-4 text-success">
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          width="24" 
          height="24" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round" 
          strokeLinejoin="round"
          className="opacity-40"
        >
          <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z" />
          <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z" />
        </svg>
      </div>
    </Card>
  );
};

const Testimonials: React.FC = () => {
  const testimonials = [
    {
      name: 'علی محمدی',
      role: 'سرمایه‌گذار',
      content: 'من بیش از یک سال است که از ملّی‌گلد استفاده می‌کنم و تجربه بسیار خوبی داشته‌ام. سهولت استفاده و امنیت بالای آن مرا بسیار راضی کرده است.',
      image: '/avatars/avatar-1.jpg',
    },
    {
      name: 'زهرا احمدی',
      role: 'معامله‌گر روزانه',
      content: 'قیمت‌های رقابتی و کارمزد پایین ملّی‌گلد باعث شده که من بتوانم سود خوبی از معاملات روزانه خود کسب کنم. پشتیبانی 24 ساعته آن‌ها نیز فوق‌العاده است.',
      image: '/avatars/avatar-2.jpg',
    },
    {
      name: 'محمد رضایی',
      role: 'کاربر عادی',
      content: 'برای اولین بار بود که طلا می‌خریدم و پشتیبانی ملّی‌گلد به من کمک زیادی کرد. فرآیند خرید بسیار ساده و شفاف بود و مطمئن هستم که در آینده هم از این سرویس استفاده خواهم کرد.',
      image: '/avatars/avatar-3.jpg',
    },
    {
      name: 'مریم حسینی',
      role: 'مشاور مالی',
      content: 'به عنوان یک مشاور مالی، من ملّی‌گلد را به مشتریانم پیشنهاد می‌کنم. شفافیت قیمت‌ها و امکان تحویل فیزیکی طلا از مزایای بزرگ این پلتفرم است.',
      image: '/avatars/avatar-4.jpg',
    },
  ];

  return (
    <div className="py-12 md:py-16 bg-dark-50/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-dark-400 mb-4">
            نظرات <span className="text-success">کاربران</span> ما
          </h2>
          <p className="text-dark-300 max-w-2xl mx-auto">
            هزاران کاربر به ملّی‌گلد اعتماد کرده‌اند و هر روز از خدمات ما استفاده می‌کنند.
            نظرات برخی از کاربران را در زیر مشاهده کنید.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {testimonials.map((testimonial, index) => (
            <TestimonialCard
              key={index}
              name={testimonial.name}
              role={testimonial.role}
              content={testimonial.content}
              image={testimonial.image}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Testimonials; 