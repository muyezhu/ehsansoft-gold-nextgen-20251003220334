import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle, AlertTriangle, ShieldAlert } from 'lucide-react';

interface KycStatus {
  status: "NOT_SUBMITTED" | "PENDING" | "IN_REVIEW" | "VERIFIED" | "REJECTED";
  levelName?: string;
  rejectionReason?: string;
  createdAt?: string;
  updatedAt?: string;
}

export function KycStatusCard({ className }: { className?: string }) {
  const [status, setStatus] = useState<KycStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchKycStatus() {
      try {
        setLoading(true);
        const response = await fetch('/api/kyc/status');
        
        if (!response.ok) {
          throw new Error('Failed to fetch KYC status');
        }
        
        const data = await response.json();
        setStatus(data);
      } catch (err) {
        console.error('Error fetching KYC status:', err);
        setError('Failed to load verification status');
      } finally {
        setLoading(false);
      }
    }
    
    fetchKycStatus();
  }, []);

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader className="pb-2">
          <CardTitle>احراز هویت</CardTitle>
          <CardDescription>وضعیت احراز هویت شما</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center items-center py-6">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={className}>
        <CardHeader className="pb-2">
          <CardTitle>احراز هویت</CardTitle>
          <CardDescription>وضعیت احراز هویت شما</CardDescription>
        </CardHeader>
        <CardContent className="py-4">
          <div className="flex items-center gap-3 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
            <p>خطا در دریافت وضعیت احراز هویت</p>
          </div>
        </CardContent>
        <CardFooter>
          <Button variant="outline" size="sm" className="w-full" onClick={() => window.location.reload()}>
            تلاش مجدد
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (!status) {
    return (
      <Card className={className}>
        <CardHeader className="pb-2">
          <CardTitle>احراز هویت</CardTitle>
          <CardDescription>وضعیت احراز هویت شما</CardDescription>
        </CardHeader>
        <CardContent className="py-4">
          <div className="flex items-center gap-3 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
            <p>اطلاعات احراز هویت در دسترس نیست</p>
          </div>
        </CardContent>
        <CardFooter>
          <Link href="/security/identity-verification" className="w-full">
            <Button size="sm" className="w-full">مشاهده جزئیات</Button>
          </Link>
        </CardFooter>
      </Card>
    );
  }

  // Render based on status
  switch (status.status) {
    case 'VERIFIED':
      return (
        <Card className={className}>
          <CardHeader className="pb-2">
            <CardTitle>احراز هویت</CardTitle>
            <CardDescription>وضعیت احراز هویت شما</CardDescription>
          </CardHeader>
          <CardContent className="py-4">
            <div className="flex items-center gap-3 text-green-600">
              <CheckCircle className="h-5 w-5" />
              <div>
                <p className="font-semibold">تأیید شده</p>
                <p className="text-sm text-muted-foreground">شما می‌توانید از تمامی امکانات سایت استفاده کنید</p>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Link href="/security/identity-verification" className="w-full">
              <Button variant="outline" size="sm" className="w-full">مشاهده جزئیات</Button>
            </Link>
          </CardFooter>
        </Card>
      );
    
    case 'PENDING':
    case 'IN_REVIEW':
      return (
        <Card className={className}>
          <CardHeader className="pb-2">
            <CardTitle>احراز هویت</CardTitle>
            <CardDescription>وضعیت احراز هویت شما</CardDescription>
          </CardHeader>
          <CardContent className="py-4">
            <div className="flex items-center gap-3 text-amber-600">
              <Loader2 className="h-5 w-5 animate-spin" />
              <div>
                <p className="font-semibold">در حال بررسی</p>
                <p className="text-sm text-muted-foreground">مدارک شما در حال بررسی است. این فرآیند ممکن است تا 24 ساعت طول بکشد.</p>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Link href="/security/identity-verification" className="w-full">
              <Button variant="outline" size="sm" className="w-full">مشاهده جزئیات</Button>
            </Link>
          </CardFooter>
        </Card>
      );
    
    case 'REJECTED':
      return (
        <Card className={className}>
          <CardHeader className="pb-2">
            <CardTitle>احراز هویت</CardTitle>
            <CardDescription>وضعیت احراز هویت شما</CardDescription>
          </CardHeader>
          <CardContent className="py-4">
            <div className="flex items-center gap-3 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              <div>
                <p className="font-semibold">رد شده</p>
                <p className="text-sm text-muted-foreground">
                  {status.rejectionReason || 'مدارک ارسالی تایید نشد. لطفا مجددا تلاش کنید.'}
                </p>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Link href="/security/identity-verification" className="w-full">
              <Button size="sm" className="w-full">تلاش مجدد</Button>
            </Link>
          </CardFooter>
        </Card>
      );
    
    case 'NOT_SUBMITTED':
    default:
      return (
        <Card className={className}>
          <CardHeader className="pb-2">
            <CardTitle>احراز هویت</CardTitle>
            <CardDescription>وضعیت احراز هویت شما</CardDescription>
          </CardHeader>
          <CardContent className="py-4">
            <div className="flex items-center gap-3 text-amber-600">
              <ShieldAlert className="h-5 w-5" />
              <div>
                <p className="font-semibold">احراز هویت نشده</p>
                <p className="text-sm text-muted-foreground">
                  برای انجام معاملات بیش از 10,000 تومان، باید احراز هویت خود را تکمیل کنید.
                </p>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Link href="/security/identity-verification" className="w-full">
              <Button size="sm" className="w-full">تکمیل احراز هویت</Button>
            </Link>
          </CardFooter>
        </Card>
      );
  }
} 