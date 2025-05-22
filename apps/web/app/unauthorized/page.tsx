"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ShieldAlert } from 'lucide-react';

export default function UnauthorizedPage() {
  const router = useRouter();
  
  // Redirect to login after 5 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      router.push('/');
    }, 5000);
    
    return () => clearTimeout(timer);
  }, [router]);
  
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4">
      <div className="max-w-md w-full space-y-8 text-center">
        <div className="flex justify-center">
          <div className="bg-destructive/10 p-3 rounded-full">
            <ShieldAlert className="h-12 w-12 text-destructive" />
          </div>
        </div>
        
        <h1 className="text-3xl font-bold tracking-tight">دسترسی غیرمجاز</h1>
        <p className="text-muted-foreground">
          شما مجوز دسترسی به این صفحه را ندارید. این صفحه فقط برای ادمین‌ها قابل دسترسی است.
        </p>
        
        <div className="pt-4 flex flex-col sm:flex-row gap-2 justify-center">
          <Button onClick={() => router.push('/')} variant="default">
            بازگشت به صفحه اصلی
          </Button>
          <Button onClick={() => router.push('/api/auth/login')} variant="outline">
            ورود با حساب دیگر
          </Button>
        </div>
        
        <p className="text-sm text-muted-foreground pt-4">
          به صورت خودکار در ۵ ثانیه به صفحه اصلی منتقل می‌شوید...
        </p>
      </div>
    </div>
  );
} 