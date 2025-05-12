"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSupabase } from "../../hooks/useSupabase";
import { ChevronLeft, Key, User, AlertCircle } from "lucide-react";

export default function AccountPage() {
  const router = useRouter();
  const { supabase } = useSupabase();
  const [error, setError] = useState<string | null>(null);

  const handleGuestAccess = () => {
    router.push("/dashboard");
  };
  
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Header */}
      <header className="bg-white p-4 shadow-sm">
        <div className="container mx-auto flex justify-between items-center">
          <Link href="/" className="text-primary flex items-center">
            <ChevronLeft className="w-5 h-5 ml-1" />
            بازگشت به صفحه اصلی
          </Link>
          <div className="w-32">
            <Image 
              src="/logo.png" 
              alt="MelliGold Logo" 
              width={120} 
              height={40} 
              className="opacity-0" // Hidden until actual logo is available
            />
            <h1 className="text-xl font-bold text-primary">ملی گلد</h1>
          </div>
        </div>
      </header>
      
      <main className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md">
          {error && (
            <div className="bg-red-100 border border-red-300 rounded-xl p-4 mb-6 flex items-center">
              <AlertCircle className="text-red-500 w-6 h-6 ml-3" />
              <div>
                <p className="font-bold text-dark-500">خطا</p>
                <p className="text-dark-300 text-sm">{error}</p>
              </div>
            </div>
          )}
          
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-dark-500 mb-2">حساب کاربری</h1>
            <p className="text-dark-300">برای استفاده از امکانات ملی گلد، ابتدا وارد حساب کاربری خود شوید یا ثبت نام کنید.</p>
          </div>
          
          <div className="space-y-4">
            <Link href="/account/login" className="bg-primary text-white rounded-xl p-4 flex items-center justify-center hover:bg-primary/90 transition-colors">
              <User className="ml-2 h-5 w-5" />
              ورود به حساب کاربری
            </Link>
            
            <Link href="/register" className="bg-white border border-gray-300 text-dark-500 rounded-xl p-4 flex items-center justify-center hover:bg-gray-50 transition-colors">
              <Key className="ml-2 h-5 w-5" />
              ثبت نام
            </Link>
            
            <button 
              onClick={handleGuestAccess}
              className="w-full bg-gray-100 text-dark-400 rounded-xl p-4 flex items-center justify-center hover:bg-gray-200 transition-colors"
            >
              ادامه به عنوان مهمان (محدودیت دسترسی)
            </button>
          </div>
          
          <div className="mt-12 border-t border-gray-200 pt-6">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <Link href="/forget/password" className="text-primary hover:underline text-center">
                فراموشی رمز عبور
              </Link>
              <Link href="/contact-us" className="text-primary hover:underline text-center">
                پشتیبانی و راهنمایی
              </Link>
            </div>
          </div>
        </div>
      </main>
      
      <footer className="bg-white py-4 text-center text-sm text-gray-500">
        <div className="container mx-auto">
          <p>کلیه حقوق این سایت متعلق به شرکت ملی گلد می‌باشد. © {new Date().getFullYear()}</p>
        </div>
      </footer>
    </div>
  );
}
