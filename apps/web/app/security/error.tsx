"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ExternalLink, RefreshCcw, ShieldAlert } from "lucide-react";

export default function SecurityError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error(error);
  }, [error]);

  return (
    <div className="container max-w-5xl mx-auto py-12 px-4">
      <div className="flex justify-center mb-8">
        <div className="bg-destructive/10 p-4 rounded-full">
          <ShieldAlert className="h-16 w-16 text-destructive" />
        </div>
      </div>
      <Alert variant="destructive" className="mb-6">
        <AlertTitle className="text-xl mb-2">خطا در بارگذاری تنظیمات امنیتی</AlertTitle>
        <AlertDescription className="text-sm mb-4">
          متأسفانه در دریافت اطلاعات امنیتی حساب شما مشکلی پیش آمده است. این خطا به صورت خودکار به تیم فنی گزارش شده است.
        </AlertDescription>
        {error.message && (
          <AlertDescription className="mt-2 p-2 bg-card rounded-md border border-border">
            <code className="text-xs">{error.message}</code>
          </AlertDescription>
        )}
        {error.digest && (
          <AlertDescription className="mt-2 text-xs text-muted-foreground">
            کد خطا: {error.digest}
          </AlertDescription>
        )}
      </Alert>
      
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Button onClick={() => reset()} className="flex items-center gap-2">
          <RefreshCcw className="h-4 w-4" />
          تلاش مجدد
        </Button>
        <Button variant="outline" asChild>
          <a href="/dashboard" className="flex items-center gap-2">
            بازگشت به داشبورد
          </a>
        </Button>
        <Button variant="ghost" asChild>
          <a href="/support" className="flex items-center gap-2">
            <ExternalLink className="h-4 w-4" />
            تماس با پشتیبانی
          </a>
        </Button>
      </div>
    </div>
  );
} 