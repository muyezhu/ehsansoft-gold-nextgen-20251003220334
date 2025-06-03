'use client';

import React from 'react';
import { AdminKycRequestListItem } from '@/hooks/useApiClient';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Eye } from 'lucide-react';

interface KycRequestTableProps {
  requests: AdminKycRequestListItem[];
  isLoading: boolean;
  onViewDetails: (kycId: string) => void;
  // TODO: Consider passing pagination state and handlers if table becomes more complex
  // For now, parent handles pagination logic.
}

export default function KycRequestTable({ requests, isLoading, onViewDetails }: KycRequestTableProps) {
  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status.toUpperCase()) {
      case 'VERIFIED':
        return 'default'; // Green in ShadCN default theme
      case 'PENDING':
        return 'secondary'; // Yellow/Orange often
      case 'REJECTED':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  if (isLoading && requests.length === 0) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!isLoading && requests.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No pending KYC requests found at the moment.</p>
      </div>
    );
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="px-4 py-3 text-right font-medium">شناسه KYC</TableHead>
            <TableHead className="px-4 py-3 text-right font-medium">شناسه کاربر</TableHead>
            <TableHead className="px-4 py-3 text-right font-medium">نام کامل</TableHead>
            <TableHead className="px-4 py-3 text-right font-medium">ایمیل</TableHead>
            <TableHead className="px-4 py-3 text-right font-medium">وضعیت</TableHead>
            <TableHead className="px-4 py-3 text-right font-medium">تاریخ ارسال</TableHead>
            <TableHead className="px-4 py-3 text-right font-medium">سطح</TableHead>
            <TableHead className="px-4 py-3 text-center font-medium">اقدامات</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && requests.length > 0 && ( // Show skeleton rows if loading more pages
            Array.from({ length: requests.length }).map((_, index) => (
              <TableRow key={`skeleton-${index}`} className="animate-pulse">
                <TableCell className="px-4 py-3"><div className="h-4 bg-muted rounded w-24"></div></TableCell>
                <TableCell className="px-4 py-3"><div className="h-4 bg-muted rounded w-12"></div></TableCell>
                <TableCell className="px-4 py-3"><div className="h-4 bg-muted rounded w-32"></div></TableCell>
                <TableCell className="px-4 py-3"><div className="h-4 bg-muted rounded w-40"></div></TableCell>
                <TableCell className="px-4 py-3"><div className="h-6 bg-muted rounded w-20"></div></TableCell>
                <TableCell className="px-4 py-3"><div className="h-4 bg-muted rounded w-24"></div></TableCell>
                <TableCell className="px-4 py-3"><div className="h-4 bg-muted rounded w-16"></div></TableCell>
                <TableCell className="px-4 py-3 text-center"><div className="h-8 bg-muted rounded w-24 mx-auto"></div></TableCell>
              </TableRow>
            ))
          )}
          {!isLoading && requests.map((req) => (
            <TableRow key={req.kyc_id} className="hover:bg-muted/20">
              <TableCell className="px-4 py-3 whitespace-nowrap text-sm font-mono text-muted-foreground">{req.kyc_id.substring(0,8)}...</TableCell>
              <TableCell className="px-4 py-3 whitespace-nowrap text-sm">{req.user_id}</TableCell>
              <TableCell className="px-4 py-3 whitespace-nowrap text-sm font-medium text-foreground">{req.full_name || 'N/A'}</TableCell>
              <TableCell className="px-4 py-3 whitespace-nowrap text-sm text-muted-foreground">{req.email || 'N/A'}</TableCell>
              <TableCell className="px-4 py-3 whitespace-nowrap text-sm">
                <Badge variant={getStatusVariant(req.status)}>{req.status}</Badge>
              </TableCell>
              <TableCell className="px-4 py-3 whitespace-nowrap text-sm text-muted-foreground">
                {new Date(req.submitted_at).toLocaleDateString('fa-IR-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' })}
              </TableCell>
              <TableCell className="px-4 py-3 whitespace-nowrap text-sm text-muted-foreground">{req.level_name || 'N/A'}</TableCell>
              <TableCell className="px-4 py-3 text-center">
                <Button variant="ghost" size="sm" onClick={() => onViewDetails(req.kyc_id)} className="text-primary hover:text-primary/80">
                  <Eye className="h-4 w-4 mr-1 rtl:ml-1 rtl:mr-0" />
                  مشاهده جزئیات
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
