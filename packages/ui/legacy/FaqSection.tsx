import React, { useState } from 'react';
import { cn } from '../lib/utils';

interface FaqItem {
  question: string;
  answer: string;
}

const AccordionItem: React.FC<FaqItem & { isOpen: boolean; toggleAccordion: () => void }> = ({
  question,
  answer,
  isOpen,
  toggleAccordion,
}) => {
  return (
    <div className="border-b border-dark-100 last:border-0">
      <button
        className="w-full flex justify-between items-center py-4 text-right focus:outline-none"
        onClick={toggleAccordion}
      >
        <h3 className="text-lg font-medium text-dark-400">{question}</h3>
        <div
          className={cn(
            "w-6 h-6 flex items-center justify-center rounded-full bg-dark-50 text-dark-300 transition-transform",
            isOpen && "rotate-180"
          )}
        >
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
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>
      </button>
      <div 
        className={cn(
          "transition-all duration-300 ease-in-out overflow-hidden",
          isOpen ? "max-h-96 pb-4" : "max-h-0"
        )}
      >
        <p className="text-dark-300 leading-relaxed">{answer}</p>
      </div>
    </div>
  );
};

const FaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleAccordion = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const faqItems: FaqItem[] = [
    {
      question: 'چگونه می‌توانم در ملّی‌گلد حساب کاربری ایجاد کنم؟',
      answer: 'برای ایجاد حساب کاربری، کافی است به صفحه ثبت‌نام مراجعه کرده و فرم را با اطلاعات خواسته شده تکمیل نمایید. سپس از طریق پیامک یا ایمیل، کد تایید برای شما ارسال می‌شود که با وارد کردن آن، ثبت‌نام شما تکمیل خواهد شد.',
    },
    {
      question: 'آیا برای استفاده از ملّی‌گلد نیاز به احراز هویت است؟',
      answer: 'بله، برای حفظ امنیت و رعایت قوانین، تمامی کاربران باید مراحل احراز هویت را تکمیل کنند. این شامل ارسال تصویر کارت ملی و سلفی با آن، شماره تلفن معتبر و آدرس پستی می‌شود. این اطلاعات کاملاً محرمانه خواهد ماند.',
    },
    {
      question: 'روش‌های واریز و برداشت وجه چیست؟',
      answer: 'شما می‌توانید از طریق کارت‌های بانکی عضو شتاب، حساب‌های بانکی و درگاه‌های پرداخت آنلاین، وجه مورد نظر خود را واریز کنید. برداشت وجه نیز مستقیماً به حساب‌های بانکی تایید شده شما انجام می‌شود.',
    },
    {
      question: 'آیا امکان تحویل فیزیکی طلا وجود دارد؟',
      answer: 'بله، ملّی‌گلد امکان تحویل فیزیکی طلا را فراهم کرده است. شما می‌توانید طلای خریداری شده خود را به صورت سکه یا شمش، با هماهنگی قبلی و در محل‌های تعیین شده تحویل بگیرید. برای اطلاعات بیشتر با پشتیبانی تماس بگیرید.',
    },
    {
      question: 'کارمزد معاملات در ملّی‌گلد چقدر است؟',
      answer: 'کارمزد معاملات در ملّی‌گلد بستگی به نوع اشتراک شما دارد. در اشتراک پایه، کارمزد ۱.۵٪ است، در اشتراک استاندارد ۰.۷٪، و در اشتراک حرفه‌ای ۰.۳٪ می‌باشد. برای اشتراک‌های سازمانی، کارمزد به صورت سفارشی تعیین می‌شود.',
    },
    {
      question: 'آیا اپلیکیشن موبایل برای ملّی‌گلد وجود دارد؟',
      answer: 'بله، ملّی‌گلد دارای اپلیکیشن‌های iOS و اندروید است که می‌توانید از طریق فروشگاه‌های اپ استور و گوگل پلی آن‌ها را دانلود کنید. همچنین می‌توانید از طریق وب‌سایت ما نیز به تمامی خدمات دسترسی داشته باشید.',
    },
    {
      question: 'در صورت بروز مشکل، چگونه با پشتیبانی تماس بگیرم؟',
      answer: 'شما می‌توانید از طریق گزینه "تماس با ما" در سایت، ایمیل support@melligold.ir یا شماره تلفن ۰۲۱-۲۳۴۵۶۷۸۹ با پشتیبانی ۲۴/۷ ما تماس بگیرید. همچنین امکان گفتگوی آنلاین (چت) نیز در سایت فراهم شده است.',
    },
  ];

  return (
    <div className="py-12 md:py-16 bg-dark-50/20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-dark-400 mb-4">
            سوالات <span className="text-success">متداول</span>
          </h2>
          <p className="text-dark-300 max-w-2xl mx-auto">
            پاسخ سوالات رایج شما درباره استفاده از پلتفرم ملّی‌گلد و خرید و فروش طلا
          </p>
        </div>
        
        <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-sm overflow-hidden">
          {faqItems.map((faq, index) => (
            <AccordionItem
              key={index}
              question={faq.question}
              answer={faq.answer}
              isOpen={index === openIndex}
              toggleAccordion={() => toggleAccordion(index)}
            />
          ))}
        </div>
        
        <div className="text-center mt-8">
          <p className="text-dark-300">
            همچنان سوالی دارید؟{' '}
            <a href="#contact" className="text-success hover:underline">
              با ما تماس بگیرید
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default FaqSection; 