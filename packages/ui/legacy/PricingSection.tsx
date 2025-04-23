import React from 'react';
import Card from './ui/Card';
import { cn } from '../lib/utils';

interface PricingFeature {
  text: string;
  included: boolean;
}

interface PricingPlan {
  name: string;
  description: string;
  price: string;
  features: PricingFeature[];
  popular?: boolean;
  buttonText: string;
}

const PricingCard: React.FC<PricingPlan> = ({ 
  name, 
  description, 
  price, 
  features, 
  popular = false,
  buttonText 
}) => {
  return (
    <Card className={cn(
      "p-6 flex flex-col h-full relative border-2",
      popular ? "border-success" : "border-dark-100"
    )}>
      {popular && (
        <div className="absolute top-0 right-0 bg-success text-white text-xs py-1 px-3 rounded-bl-md">
          محبوب‌ترین
        </div>
      )}
      
      <div className="mb-6">
        <h3 className="text-xl font-bold text-dark-400 mb-2">{name}</h3>
        <p className="text-dark-300 text-sm">{description}</p>
      </div>
      
      <div className="mb-6">
        <div className="flex items-end">
          <span className="text-3xl font-bold text-dark-400">{price}</span>
          {price !== 'رایگان' && <span className="text-dark-300 mr-1">/ ماهانه</span>}
        </div>
      </div>
      
      <ul className="mb-6 flex-grow">
        {features.map((feature, index) => (
          <li key={index} className="flex items-center mb-3">
            <div className={cn(
              "w-5 h-5 rounded-full flex items-center justify-center mr-2",
              feature.included ? "bg-success/20 text-success" : "bg-dark-100 text-dark-200"
            )}>
              {feature.included ? (
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  width="16" 
                  height="16" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  width="16" 
                  height="16" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              )}
            </div>
            <span className={cn(
              feature.included ? "text-dark-400" : "text-dark-300"
            )}>
              {feature.text}
            </span>
          </li>
        ))}
      </ul>
      
      <button className={cn(
        "w-full py-2 px-4 rounded-md font-medium transition-colors",
        popular 
          ? "bg-success hover:bg-success/90 text-white" 
          : "bg-dark-100 hover:bg-dark-200 text-dark-400"
      )}>
        {buttonText}
      </button>
    </Card>
  );
};

const PricingSection: React.FC = () => {
  const pricingPlans: PricingPlan[] = [
    {
      name: 'پایه',
      description: 'برای کاربران تازه وارد به دنیای سرمایه گذاری طلا',
      price: 'رایگان',
      buttonText: 'شروع کنید',
      features: [
        { text: 'دسترسی به پلتفرم معاملاتی', included: true },
        { text: 'قیمت‌های لحظه‌ای', included: true },
        { text: 'محدودیت معاملات: ۵۰ گرم در ماه', included: true },
        { text: 'کارمزد: ۱.۵٪', included: true },
        { text: 'تحویل فیزیکی', included: false },
        { text: 'مشاوره اختصاصی', included: false },
        { text: 'بدون محدودیت معاملات', included: false },
      ],
    },
    {
      name: 'استاندارد',
      description: 'مناسب برای معامله‌گران فعال و سرمایه‌گذاران',
      price: '۲۹۹,۰۰۰ تومان',
      buttonText: 'انتخاب طرح',
      popular: true,
      features: [
        { text: 'دسترسی به پلتفرم معاملاتی', included: true },
        { text: 'قیمت‌های لحظه‌ای', included: true },
        { text: 'محدودیت معاملات: ۵۰۰ گرم در ماه', included: true },
        { text: 'کارمزد: ۰.۷٪', included: true },
        { text: 'تحویل فیزیکی', included: true },
        { text: 'مشاوره اختصاصی', included: false },
        { text: 'بدون محدودیت معاملات', included: false },
      ],
    },
    {
      name: 'حرفه‌ای',
      description: 'برای سرمایه‌گذاران حرفه‌ای و معامله‌گران بزرگ',
      price: '۵۹۹,۰۰۰ تومان',
      buttonText: 'انتخاب طرح',
      features: [
        { text: 'دسترسی به پلتفرم معاملاتی', included: true },
        { text: 'قیمت‌های لحظه‌ای', included: true },
        { text: 'محدودیت معاملات: ۲ کیلو در ماه', included: true },
        { text: 'کارمزد: ۰.۳٪', included: true },
        { text: 'تحویل فیزیکی', included: true },
        { text: 'مشاوره اختصاصی', included: true },
        { text: 'بدون محدودیت معاملات', included: false },
      ],
    },
    {
      name: 'سازمانی',
      description: 'مناسب برای شرکت‌ها و سرمایه‌گذاران بزرگ',
      price: 'تماس بگیرید',
      buttonText: 'درخواست قیمت',
      features: [
        { text: 'دسترسی به پلتفرم معاملاتی', included: true },
        { text: 'قیمت‌های لحظه‌ای', included: true },
        { text: 'محدودیت معاملات: ۲ کیلو در ماه', included: true },
        { text: 'کارمزد: سفارشی', included: true },
        { text: 'تحویل فیزیکی', included: true },
        { text: 'مشاوره اختصاصی', included: true },
        { text: 'بدون محدودیت معاملات', included: true },
      ],
    },
  ];

  return (
    <div className="py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-dark-400 mb-4">
            طرح‌های <span className="text-success">قیمتی</span> ما
          </h2>
          <p className="text-dark-300 max-w-2xl mx-auto">
            ما طرح‌های قیمتی متنوعی را ارائه می‌دهیم تا هر کسی بتواند متناسب با نیازها و اهداف سرمایه‌گذاری خود، 
            بهترین گزینه را انتخاب کند.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pricingPlans.map((plan, index) => (
            <PricingCard
              key={index}
              name={plan.name}
              description={plan.description}
              price={plan.price}
              features={plan.features}
              popular={plan.popular}
              buttonText={plan.buttonText}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default PricingSection; 