'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/use-toast';
import { Download, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface TransactionExportButtonProps {
  className?: string;
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'link' | 'destructive';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  startDate?: string;
  endDate?: string;
  transactionType?: string;
}

export function TransactionExportButton({
  className,
  variant = 'outline',
  size = 'default',
  startDate,
  endDate,
  transactionType,
}: TransactionExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const router = useRouter();

  const handleExport = async () => {
    try {
      setIsExporting(true);
      
      // Build the query parameters
      const params = new URLSearchParams();
      params.append('format', 'csv');
      if (startDate) params.append('from', startDate);
      if (endDate) params.append('to', endDate);
      if (transactionType) params.append('type', transactionType);
      
      // Create the URL
      const url = `/api/transactions/export?${params.toString()}`;
      
      // Open in a new tab to handle the download
      window.open(url, '_blank');
      
      toast({
        title: 'Export started',
        description: 'Your transaction export has been initiated.',
      });
    } catch (error) {
      console.error('Failed to export transactions:', error);
      toast({
        title: 'Export failed',
        description: 'There was a problem exporting your transactions.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      onClick={handleExport}
      variant={variant}
      size={size}
      disabled={isExporting}
      className={className}
    >
      {isExporting ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Exporting...
        </>
      ) : (
        <>
          <Download className="mr-2 h-4 w-4" />
          Export Transactions
        </>
      )}
    </Button>
  );
} 