import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

const Header: React.FC = () => {
  return (
    <header className="bg-white shadow">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <Link href="/" className="flex items-center">
              <div className="relative w-40 h-12">
                <Image 
                  src="https://melligold-media.s3.ir-thr-at1.arvanstorage.ir/media/LogANKfO.png" 
                  alt="Melligold Logo" 
                  fill
                  style={{ objectFit: 'contain' }}
                />
              </div>
            </Link>
            <nav className="hidden md:flex items-center space-x-6 mr-8 space-x-reverse">
              <Link href="/" className="text-gray-700 hover:text-primary">
                صفحه اصلی
              </Link>
              <Link href="/physical/delivery" className="text-gray-700 hover:text-primary">
                تحویل فیزیکی
              </Link>
              <Link href="/academy" className="text-gray-700 hover:text-primary">
                آکادمی
              </Link>
              <Link href="/faq" className="text-gray-700 hover:text-primary">
                سوالات متداول
              </Link>
              <Link href="/about-us" className="text-gray-700 hover:text-primary">
                درباره ما
              </Link>
              <Link href="/contact-us" className="text-gray-700 hover:text-primary">
                تماس با ما
              </Link>
            </nav>
          </div>
          
          <div className="flex items-center space-x-4 space-x-reverse">
            <Link href="/customer/buy/sell/currency/XAU18/" 
              className="hidden sm:inline-block bg-primary hover:bg-primary/80 text-white px-4 py-2 rounded-lg transition">
              خرید و فروش
            </Link>
            <Link href="/account" 
              className="bg-gray-100 hover:bg-gray-200 text-dark-500 px-4 py-2 rounded-lg transition">
              ورود / ثبت نام
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header; 