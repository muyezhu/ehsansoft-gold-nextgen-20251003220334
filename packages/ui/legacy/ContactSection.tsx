import React from 'react';
import Card from './ui/Card';

const ContactSection: React.FC = () => {
  return (
    <div id="contact" className="py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-dark-400 mb-4">
            تماس <span className="text-success">با ما</span>
          </h2>
          <p className="text-dark-300 max-w-2xl mx-auto">
            سوالات یا پیشنهادات خود را با ما در میان بگذارید. تیم پشتیبانی ما آماده پاسخگویی به شما است.
          </p>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Card className="lg:col-span-2 p-6">
            <h3 className="text-xl font-bold text-dark-400 mb-6">فرم تماس</h3>
            
            <form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label htmlFor="name" className="block text-dark-400 mb-2">
                    نام و نام خانوادگی
                  </label>
                  <input
                    type="text"
                    id="name"
                    className="w-full p-3 rounded-md border border-dark-100 bg-white focus:outline-none focus:ring-2 focus:ring-success/50"
                    placeholder="نام و نام خانوادگی خود را وارد کنید"
                  />
                </div>
                
                <div>
                  <label htmlFor="email" className="block text-dark-400 mb-2">
                    ایمیل
                  </label>
                  <input
                    type="email"
                    id="email"
                    className="w-full p-3 rounded-md border border-dark-100 bg-white focus:outline-none focus:ring-2 focus:ring-success/50"
                    placeholder="example@email.com"
                  />
                </div>
              </div>
              
              <div className="mb-4">
                <label htmlFor="subject" className="block text-dark-400 mb-2">
                  موضوع
                </label>
                <input
                  type="text"
                  id="subject"
                  className="w-full p-3 rounded-md border border-dark-100 bg-white focus:outline-none focus:ring-2 focus:ring-success/50"
                  placeholder="موضوع پیام خود را وارد کنید"
                />
              </div>
              
              <div className="mb-6">
                <label htmlFor="message" className="block text-dark-400 mb-2">
                  پیام
                </label>
                <textarea
                  id="message"
                  rows={5}
                  className="w-full p-3 rounded-md border border-dark-100 bg-white focus:outline-none focus:ring-2 focus:ring-success/50"
                  placeholder="پیام خود را بنویسید..."
                ></textarea>
              </div>
              
              <button
                type="submit"
                className="px-6 py-3 bg-success hover:bg-success/90 text-white font-medium rounded-md transition-colors"
              >
                ارسال پیام
              </button>
            </form>
          </Card>
          
          <div className="space-y-6">
            <Card className="p-6">
              <h3 className="text-xl font-bold text-dark-400 mb-4">اطلاعات تماس</h3>
              
              <div className="space-y-4">
                <div className="flex items-start">
                  <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center text-success flex-shrink-0 ml-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="text-dark-400 font-medium">تلفن</h4>
                    <p className="text-dark-300">۰۲۱-۲۳۴۵۶۷۸۹</p>
                  </div>
                </div>
                
                <div className="flex items-start">
                  <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center text-success flex-shrink-0 ml-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="text-dark-400 font-medium">ایمیل</h4>
                    <p className="text-dark-300">info@melligold.ir</p>
                  </div>
                </div>
                
                <div className="flex items-start">
                  <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center text-success flex-shrink-0 ml-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="text-dark-400 font-medium">آدرس</h4>
                    <p className="text-dark-300">تهران، خیابان ولیعصر، برج طلا، طبقه ۱۰، واحد ۱۰۰۱</p>
                  </div>
                </div>
              </div>
            </Card>
            
            <Card className="p-6">
              <h3 className="text-xl font-bold text-dark-400 mb-4">ساعات کاری</h3>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-dark-300">شنبه تا چهارشنبه</span>
                  <span className="text-dark-400">۸:۰۰ - ۱۷:۰۰</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-dark-300">پنجشنبه</span>
                  <span className="text-dark-400">۸:۰۰ - ۱۴:۰۰</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-dark-300">جمعه</span>
                  <span className="text-dark-400">تعطیل</span>
                </div>
              </div>
              
              <div className="mt-4 pt-4 border-t border-dark-100">
                <p className="text-dark-300">
                  پشتیبانی آنلاین ۲۴ ساعته و ۷ روز هفته در دسترس است.
                </p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactSection;