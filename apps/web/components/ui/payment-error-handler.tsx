'use client';

import React from 'react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw, HelpCircle, ArrowLeft } from 'lucide-react';

interface PaymentErrorHandlerProps {
  errorCode?: string;
  errorMessage?: string;
  transactionId: string;
  onRetry?: () => void;
  onContactSupport?: () => void;
  onGoBack?: () => void;
}

const ERROR_CODES: Record<string, string> = {
  // Zarinpal error codes
  '-1': 'Information submitted is incomplete',
  '-2': 'Merchant ID or IP address is not valid',
  '-3': 'Amount should be higher than 1,000 Rials',
  '-4': 'Approved level of Merchant is lower than the silver level',
  '-11': 'Request not found',
  '-12': 'Transaction failed or cancelled by user',
  '-21': 'No financial action found with this transaction ID',
  '-22': 'Transaction failed',
  '-33': 'Transaction amount does not match the payment amount',
  '-34': 'Transaction limit exceeded',
  '-40': 'Session timeout',
  '-41': 'Request already processed',
  '-42': 'Payment verification failed',
  '-54': 'Transaction reference archived',
  
  // Shaparak error codes
  '1003': 'Invalid card information',
  '1004': 'Card expired',
  '1005': 'Insufficient funds',
  '1006': 'Incorrect PIN',
  '1007': 'Exceed daily limit',
  '1008': 'Card is blocked',
  '1011': 'Transaction timed out',
  '1012': 'Transaction cancelled by user',
  '1015': 'Issuer not available',
  '1017': 'System error',
  '1025': 'Transaction not permitted to cardholder',
  
  // System error codes
  'API_ERROR': 'Connection to payment service failed',
  'TIMEOUT': 'The payment request timed out',
  'AUTH_ERROR': 'Authentication error',
  'INVALID_AMOUNT': 'The payment amount is invalid',
  'SERVER_ERROR': 'An internal server error occurred',
  'DUPLICATE_TRANSACTION': 'A duplicate transaction was detected',
  'SERVICE_UNAVAILABLE': 'The payment service is temporarily unavailable',
};

export function PaymentErrorHandler({
  errorCode,
  errorMessage,
  transactionId,
  onRetry,
  onContactSupport,
  onGoBack
}: PaymentErrorHandlerProps) {
  // Get error description from code
  const getErrorDescription = () => {
    if (!errorCode) return 'An unknown error occurred during the payment process.';
    return ERROR_CODES[errorCode] || 'An unexpected error occurred.';
  };
  
  return (
    <div className="space-y-4">
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Payment Failed</AlertTitle>
        <AlertDescription>
          {errorMessage || getErrorDescription()}
        </AlertDescription>
      </Alert>
      
      {errorCode && (
        <div className="text-sm text-gray-500 mt-2">
          <p>Error Code: {errorCode}</p>
          <p>Transaction ID: {transactionId}</p>
        </div>
      )}
      
      <div className="flex flex-col sm:flex-row gap-2 mt-4">
        {onRetry && (
          <Button variant="default" onClick={onRetry} className="flex items-center">
            <RefreshCw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
        )}
        
        {onContactSupport && (
          <Button variant="outline" onClick={onContactSupport} className="flex items-center">
            <HelpCircle className="mr-2 h-4 w-4" />
            Contact Support
          </Button>
        )}
        
        {onGoBack && (
          <Button variant="ghost" onClick={onGoBack} className="flex items-center">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Go Back
          </Button>
        )}
      </div>
      
      <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-sm text-amber-800 mt-4">
        <p className="font-medium">Common Solutions:</p>
        <ul className="list-disc list-inside mt-1 space-y-1">
          <li>Check your card balance and limits</li>
          <li>Ensure your card is activated for online payments</li>
          <li>Try using a different payment method</li>
          <li>Contact your bank if the issue persists</li>
        </ul>
      </div>
    </div>
  );
} 