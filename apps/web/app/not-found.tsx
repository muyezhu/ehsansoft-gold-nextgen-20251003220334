import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Home, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="w-full max-w-xl mx-auto text-center">
        <div className="flex justify-center mb-8">
          <div className="rounded-full bg-muted p-6">
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="64" 
              height="64" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="text-primary"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="m15 9-6 6" />
              <path d="m9 9 6 6" />
            </svg>
          </div>
        </div>
        
        <h1 className="text-4xl font-bold mb-4">صفحه یافت نشد</h1>
        <p className="text-lg text-muted-foreground mb-8">
          متأسفانه صفحه مورد نظر شما یافت نشد. ممکن است آدرس به درستی وارد نشده یا صفحه حذف شده باشد.
        </p>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md mx-auto">
          <Button asChild variant="default" size="lg" className="flex items-center gap-2">
            <Link href="/">
              <Home className="h-4 w-4" />
              صفحه اصلی
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="flex items-center gap-2">
            <Link href="/search">
              <Search className="h-4 w-4" />
              جستجو
            </Link>
          </Button>
        </div>
        
        <div className="mt-12 text-sm text-muted-foreground">
          <p>اگر فکر می‌کنید این یک خطاست، لطفاً با پشتیبانی تماس بگیرید.</p>
          <p className="mt-2">کد خطا: 404</p>
        </div>
      </div>
    </div>
  );
} 