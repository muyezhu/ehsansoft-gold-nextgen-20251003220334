"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ExternalLink, Home, RefreshCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error("Global application error:", error);
  }, [error]);

  return (
    <html lang="fa" dir="rtl" className="h-full">
      <body className="h-full">
        <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
          <div className="w-full max-w-xl mx-auto">
            <div className="flex justify-center mb-10">
              <div className="bg-destructive/10 p-6 rounded-full">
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
                  className="text-destructive"
                >
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                  <path d="M12 9v4" />
                  <path d="M12 17h.01" />
                </svg>
              </div>
            </div>
            
            <Alert variant="destructive" className="mb-8">
              <AlertTitle className="text-xl mb-3">خطای سیستمی</AlertTitle>
              <AlertDescription className="text-sm mb-4">
                متأسفانه خطایی در سیستم رخ داده است. لطفاً صفحه را مجدداً بارگذاری کنید یا به صفحه اصلی بازگردید.
                این خطا به صورت خودکار به تیم فنی گزارش شده است.
              </AlertDescription>
              {error.message && (
                <AlertDescription className="mt-4 p-3 bg-card rounded-md border border-border">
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
                <a href="/" className="flex items-center gap-2">
                  <Home className="h-4 w-4" />
                  بازگشت به صفحه اصلی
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
        </div>
      </body>
    </html>
  );
} 