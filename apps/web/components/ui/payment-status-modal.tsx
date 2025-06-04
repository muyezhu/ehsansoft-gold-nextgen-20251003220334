'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { createFocusTrap } from '@/lib/a11y-utils';
import { Loader2, CheckCircle, XCircle, AlertTriangle, Clock, ExternalLink } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { PaymentService, PaymentStatus, TransactionStatus } from '@/lib/services/payment';
import Link from 'next/link';

export interface PaymentStatusModalProps {
  transactionId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  redirectUrl?: string;
}

export function PaymentStatusModal({
  transactionId,
  open,
  onOpenChange,
  onSuccess,
  redirectUrl,
}: PaymentStatusModalProps) {
  const [loading, setLoading] = useState(false);
  const [pollingInterval, setPollingInterval] = useState<NodeJS.Timeout | null>(null);
  const [transactionStatus, setTransactionStatus] = useState<TransactionStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const focusTrapRef = useRef<ReturnType<typeof createFocusTrap> | null>(null);

  // Fetch transaction status
  const fetchStatus = async () => {
    if (!transactionId) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const status = await PaymentService.getTransactionStatus(transactionId);
      setTransactionStatus(status);
      
      // If payment is completed, call onSuccess callback
      if (status.status === 'COMPLETED' && onSuccess) {
        onSuccess();
        
        // Stop polling if payment is completed
        if (pollingInterval) {
          clearInterval(pollingInterval);
          setPollingInterval(null);
        }
      }
      
      // Stop polling if payment is in a final state
      if (['COMPLETED', 'FAILED', 'CANCELLED'].includes(status.status) && pollingInterval) {
        clearInterval(pollingInterval);
        setPollingInterval(null);
      }
    } catch (err: any) {
      console.error('Error fetching transaction status:', err);
      setError(err.message || 'Failed to fetch transaction status');
    } finally {
      setLoading(false);
    }
  };

  // Start polling when modal is opened
  useEffect(() => {
    if (open && transactionId) {
      // Fetch status immediately
      fetchStatus();
      
      // Start polling every 3 seconds for pending transactions
      const interval = setInterval(fetchStatus, 3000);
      setPollingInterval(interval);
      
      // Cleanup on unmount or when modal closes
      return () => {
        if (interval) clearInterval(interval);
      };
    } else if (!open && pollingInterval) {
      // Stop polling when modal is closed
      clearInterval(pollingInterval);
      setPollingInterval(null);
    }
  }, [open, transactionId]);

  // Cleanup when component unmounts
  useEffect(() => {
    return () => {
      if (pollingInterval) clearInterval(pollingInterval);
    };
  }, [pollingInterval]);

  // Manage focus trap when dialog is open
  useEffect(() => {
    if (open && dialogRef.current) {
      focusTrapRef.current = createFocusTrap('payment-status-modal');
      focusTrapRef.current.activate();
      const firstButton = dialogRef.current.querySelector('button, a');
      (firstButton as HTMLElement | null)?.focus();
      return () => focusTrapRef.current?.deactivate();
    }
    return () => {
      focusTrapRef.current?.deactivate();
    };
  }, [open]);

  // Get status icon based on payment status
  const getStatusIcon = (status: PaymentStatus) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="h-12 w-12 text-green-500" />;
      case 'FAILED':
        return <XCircle className="h-12 w-12 text-red-500" />;
      case 'CANCELLED':
        return <XCircle className="h-12 w-12 text-gray-500" />;
      case 'PENDING':
      case 'PROCESSING':
        return <Clock className="h-12 w-12 text-amber-500" />;
      default:
        return <AlertTriangle className="h-12 w-12 text-gray-500" />;
    }
  };

  // Format amount with currency
  const formatAmount = (amount?: string) => {
    if (!amount) return '';
    const numAmount = parseFloat(amount);
    return new Intl.NumberFormat('fa-IR', {
      style: 'currency',
      currency: 'IRR',
      maximumFractionDigits: 0,
    }).format(numAmount);
  };

  // Format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleString('fa-IR');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-md"
        id="payment-status-modal"
        ref={dialogRef}
      >
        <DialogHeader>
          <DialogTitle>Payment Status</DialogTitle>
          <DialogDescription>
            {transactionId ? `Transaction ID: ${transactionId}` : 'Check the status of your payment'}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="py-4">
          {loading && !transactionStatus ? (
            <div className="flex flex-col items-center justify-center py-8">
              <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
              <p className="text-center text-muted-foreground">
                Checking payment status...
              </p>
            </div>
          ) : transactionStatus ? (
            <div className="flex flex-col items-center">
              <div className="mb-4">
                {getStatusIcon(transactionStatus.status)}
              </div>
              
              <h3 className="text-lg font-semibold mb-2">
                {transactionStatus.status === 'COMPLETED' ? 'Payment Successful' :
                 transactionStatus.status === 'FAILED' ? 'Payment Failed' :
                 transactionStatus.status === 'CANCELLED' ? 'Payment Cancelled' :
                 transactionStatus.status === 'PENDING' ? 'Payment Pending' :
                 transactionStatus.status === 'PROCESSING' ? 'Payment Processing' :
                 'Payment Status Unknown'}
              </h3>
              
              <p className="text-center text-muted-foreground mb-4">
                {PaymentService.getStatusMessage(transactionStatus.status)}
              </p>
              
              {transactionStatus.errorMessage && (
                <Alert className="mb-4 w-full">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Details</AlertTitle>
                  <AlertDescription>{transactionStatus.errorMessage}</AlertDescription>
                </Alert>
              )}
              
              <div className="w-full space-y-2 text-sm">
                {transactionStatus.amount && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Amount:</span>
                    <span className="font-medium">{formatAmount(transactionStatus.amount)}</span>
                  </div>
                )}
                
                {transactionStatus.paymentMethod && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Payment Method:</span>
                    <span className="font-medium">{transactionStatus.paymentMethod}</span>
                  </div>
                )}
                
                {transactionStatus.referenceId && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Reference ID:</span>
                    <span className="font-medium">{transactionStatus.referenceId}</span>
                  </div>
                )}
                
                {transactionStatus.createdAt && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Created:</span>
                    <span className="font-medium">{formatDate(transactionStatus.createdAt)}</span>
                  </div>
                )}
                
                {transactionStatus.updatedAt && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Updated:</span>
                    <span className="font-medium">{formatDate(transactionStatus.updatedAt)}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              No transaction information available
            </p>
          )}
        </div>

        <DialogFooter className="flex flex-col sm:flex-row gap-2">
          {transactionStatus?.status === 'COMPLETED' && redirectUrl ? (
            <Button asChild className="w-full">
              <Link href={redirectUrl}>
                <ExternalLink className="mr-2 h-4 w-4" />
                Continue
              </Link>
            </Button>
          ) : transactionStatus?.status === 'PENDING' || transactionStatus?.status === 'PROCESSING' ? (
            <Button 
              onClick={fetchStatus} 
              disabled={loading} 
              variant="outline" 
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Checking...
                </>
              ) : (
                'Refresh Status'
              )}
            </Button>
          ) : (
            <Button 
              onClick={() => onOpenChange(false)}
              className="w-full"
            >
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
} 