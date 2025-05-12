"use client";

import React from 'react';
import Link from 'next/link';
import { CheckCircle, Home, Calendar, Phone, MapPin } from 'lucide-react';

export default function DeliverySuccessPage() {
  // Generate a random tracking ID
  const trackingId = Math.floor(100000 + Math.random() * 900000).toString();
  
  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl text-center">
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="mb-8">
          <CheckCircle className="w-20 h-20 mx-auto text-green-500" />
          <h1 className="text-2xl font-bold mt-4 mb-2">درخواست تحویل با موفقیت ثبت شد</h1>
          <p className="text-gray-600">
            درخواست تحویل طلای شما با موفقیت در سیستم ثبت شد. کارشناسان ما به زودی با شما تماس خواهند گرفت.
          </p>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-6 mb-8">
          <div className="flex justify-between items-center border-b pb-4 mb-4">
            <span className="text-gray-600">شماره پیگیری:</span>
            <span className="font-bold text-lg">{trackingId}</span>
          </div>
          
          <div className="text-right space-y-4">
            <div className="flex items-start space-x-reverse space-x-3">
              <Calendar className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium">وضعیت درخواست</h3>
                <p className="text-sm text-gray-600">در انتظار تایید و هماهنگی برای تحویل</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-reverse space-x-3">
              <Phone className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium">تماس کارشناس</h3>
                <p className="text-sm text-gray-600">
                  کارشناس ما در اسرع وقت (معمولاً کمتر از ۲۴ ساعت) با شما تماس خواهد گرفت تا جزئیات تحویل را نهایی کند.
                </p>
              </div>
            </div>
            
            <div className="flex items-start space-x-reverse space-x-3">
              <MapPin className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium">اطلاعات تحویل</h3>
                <p className="text-sm text-gray-600">
                  در زمان هماهنگ شده، کارشناس ما به آدرس شما مراجعه خواهد کرد.
                  تمامی کارشناسان ما دارای کارت شناسایی معتبر هستند.
                </p>
              </div>
            </div>
          </div>
        </div>
        
        <div className="bg-blue-50 p-4 rounded-lg mb-8">
          <p className="text-blue-700 text-sm">
            شما می‌توانید وضعیت درخواست خود را از طریق صفحه پروفایل و بخش «پیگیری تحویل» دنبال کنید.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/physical/delivery/track"
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            پیگیری وضعیت تحویل
          </Link>
          
          <Link
            href="/dashboard"
            className="px-6 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors flex items-center justify-center"
          >
            <Home className="w-4 h-4 ml-2" />
            بازگشت به داشبورد
          </Link>
        </div>
      </div>
      
      <div className="mt-8 text-gray-500 text-sm">
        <p>
          در صورت بروز هرگونه مشکل یا سوال، با پشتیبانی ما به شماره ۱۲۳۴۵۶۷-۰۲۱ تماس بگیرید.
        </p>
      </div>
    </div>
  );
} 