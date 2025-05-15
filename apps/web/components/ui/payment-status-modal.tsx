import React from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { TransactionTimeline } from './transaction-timeline';
import { PaymentErrorHandler } from './payment-error-handler';

interface PaymentStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: 'COMPLETED' | 'PENDING' | 'FAILED' | 'CANCELLED' | string;
  transactionId: string;
  amount?: string;
  createdAt: string;
  updatedAt?: string;
  completedAt?: string;
  errorCode?: string;
  errorMessage?: string;
  paymentMethod?: string;
  onRetry?: () => void;
  onViewHistory?: () => void;
  onDownloadReceipt?: () => void;
}

/**
 * A modal component to display payment status with appropriate visuals
 * based on the transaction status
 */
export function PaymentStatusModal({
  isOpen,
  onClose,
  status,
  transactionId,
  amount,
  createdAt,
  updatedAt,
  completedAt,
  errorCode,
  errorMessage,
  paymentMethod,
  onRetry,
  onViewHistory,
  onDownloadReceipt
}: PaymentStatusModalProps) {
  // Determine if this is a successful or failed transaction
  const isSuccess = status === 'COMPLETED';
  const isPending = status === 'PENDING';
  const isFailed = status === 'FAILED' || status === 'CANCELLED';
  
  // Format amount with currency
  const formattedAmount = amount ? formatCurrency(amount) : '';
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className={isSuccess ? "text-green-700" : isPending ? "text-amber-700" : "text-red-700"}>
            {isSuccess ? "Payment Successful" : isPending ? "Payment In Progress" : "Payment Failed"}
          </DialogTitle>
        </DialogHeader>

        <div className="py-4">
          {/* Transaction Info */}
          <div className="mb-6 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500">Transaction ID</span>
              <span className="text-sm font-medium">{transactionId}</span>
            </div>
            
            {amount && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Amount</span>
                <span className={`text-sm font-bold ${isSuccess ? "text-green-600" : ""}`}>{formattedAmount}</span>
              </div>
            )}
            
            {paymentMethod && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Payment Method</span>
                <span className="text-sm">{paymentMethod}</span>
              </div>
            )}
          </div>
          
          {/* Success View */}
          {isSuccess && (
            <div className="text-center mb-6">
              <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center">
                <span className="text-2xl">✅</span>
              </div>
              <h3 className="mt-4 text-lg font-medium text-green-700">Payment Successful</h3>
              <p className="mt-1 text-sm text-gray-500">
                Your payment has been processed successfully and your wallet has been credited.
              </p>
            </div>
          )}
          
          {/* Pending View */}
          {isPending && (
            <div className="text-center mb-6">
              <div className="w-16 h-16 mx-auto bg-amber-100 rounded-full flex items-center justify-center">
                <span className="text-2xl">⏳</span>
              </div>
              <h3 className="mt-4 text-lg font-medium text-amber-700">Payment Processing</h3>
              <p className="mt-1 text-sm text-gray-500">
                Your payment is being processed. Please check back later for updates.
              </p>
            </div>
          )}
          
          {/* Failed View */}
          {isFailed && (
            <PaymentErrorHandler
              errorCode={errorCode}
              errorMessage={errorMessage}
              transactionId={transactionId}
              onRetry={onRetry}
              onViewHistory={onViewHistory}
              onDownloadReceipt={onDownloadReceipt}
            />
          )}

          {/* Timeline */}
          <div className="mt-6">
            <h4 className="text-sm font-medium mb-2">Transaction Timeline</h4>
            <TransactionTimeline
              status={status}
              createdAt={createdAt}
              updatedAt={updatedAt}
              completedAt={completedAt}
            />
          </div>
        </div>
        
        <DialogFooter className="flex flex-col sm:flex-row sm:justify-between">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          
          {isSuccess && onDownloadReceipt && (
            <Button variant="default" onClick={onDownloadReceipt}>
              <span className="mr-2">📥</span>
              Download Receipt
            </Button>
          )}
          
          {isPending && (
            <Button variant="outline" onClick={onClose}>
              Check Later
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Format currency value
 */
function formatCurrency(amount: string | number): string {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount)) return '0 IRT';
  
  return new Intl.NumberFormat('en-US', {
    style: 'decimal',
    maximumFractionDigits: 0
  }).format(numAmount) + ' IRT';
} 