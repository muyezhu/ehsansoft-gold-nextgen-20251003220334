import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="container mx-auto px-4 py-16 text-center max-w-3xl">
      <div className="bg-white rounded-xl shadow-sm p-8 md:p-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">صفحه مورد نظر یافت نشد</h1>
        <p className="text-xl text-gray-600 mb-8">
          متأسفانه، سؤال یا دسته‌بندی مورد نظر شما در سیستم ما یافت نشد.
        </p>
        <Link href="/faq" className="inline-flex items-center text-primary hover:underline text-lg">
          <ChevronLeft className="h-5 w-5 ml-1" />
          <span>بازگشت به صفحه سوالات متداول</span>
        </Link>
      </div>
    </div>
  );
} 