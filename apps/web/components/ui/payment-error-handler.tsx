import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

interface PaymentErrorProps {
  errorCode?: string | number;
  errorMessage?: string;
  transactionId?: string;
  onRetry?: () => void;
  onViewHistory?: () => void;
  onDownloadReceipt?: () => void;
}

/**
 * Payment error handler component that provides user-friendly error messages
 * and recovery options based on different error scenarios
 */
export function PaymentErrorHandler({
  errorCode,
  errorMessage,
  transactionId,
  onRetry,
  onViewHistory,
  onDownloadReceipt
}: PaymentErrorProps) {
  // Get error details based on error code
  const errorDetails = getErrorDetails(errorCode, errorMessage);
  
  return (
    <Card className="w-full max-w-md mx-auto border border-red-200 shadow-sm">
      <CardHeader className="bg-red-50 border-b border-red-100">
        <div className="flex items-center gap-2">
          <span className="text-red-500">⚠️</span>
          <CardTitle className="text-red-700">{errorDetails.title}</CardTitle>
        </div>
        <CardDescription className="text-red-600">
          {transactionId && `Transaction ID: ${transactionId}`}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="pt-6">
        <Alert variant="destructive" className="mb-4">
          <div className="flex items-start gap-2">
            <span className="mt-0.5">⚠️</span>
            <div>
              <AlertTitle>{errorDetails.alertTitle}</AlertTitle>
              <AlertDescription>{errorDetails.description}</AlertDescription>
            </div>
          </div>
        </Alert>
        
        {errorDetails.suggestion && (
          <p className="text-sm text-gray-600 mt-2">{errorDetails.suggestion}</p>
        )}
      </CardContent>
      
      <CardFooter className="flex flex-col gap-2">
        {onRetry && (
          <Button 
            className="w-full" 
            onClick={onRetry}
          >
            <span className="mr-2">🔄</span>
            Try Again
          </Button>
        )}
        
        <div className="flex gap-2 w-full">
          {onViewHistory && (
            <Button 
              variant="outline" 
              className="flex-1" 
              onClick={onViewHistory}
            >
              <span className="mr-2">📋</span>
              View History
            </Button>
          )}
          
          {onDownloadReceipt && transactionId && (
            <Button 
              variant="outline" 
              className="flex-1" 
              onClick={onDownloadReceipt}
            >
              <span className="mr-2">📥</span>
              Download Receipt
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}

/**
 * Get detailed error information based on error code and message
 */
function getErrorDetails(errorCode?: string | number, errorMessage?: string) {
  // Default error information
  const defaultError = {
    title: 'Payment Failed',
    alertTitle: 'Transaction Error',
    description: errorMessage || 'Your payment could not be processed. Please try again.',
    suggestion: 'If the problem persists, please contact customer support.'
  };
  
  // If no error code provided, return default error
  if (!errorCode) return defaultError;
  
  // Map of error codes to user-friendly messages
  const errorMap: Record<string, typeof defaultError> = {
    // Zarinpal specific error codes
    '-1': {
      title: 'Payment Information Incomplete',
      alertTitle: 'Invalid Parameters',
      description: 'The payment request was missing required information.',
      suggestion: 'Please try again with complete payment details.'
    },
    '-2': {
      title: 'Gateway Connection Failed',
      alertTitle: 'Connection Issue',
      description: 'Unable to connect to the payment gateway.',
      suggestion: 'Please check your internet connection and try again later.'
    },
    '-3': {
      title: 'Merchant Error',
      alertTitle: 'Gateway Configuration Issue',
      description: 'The merchant account is not properly configured.',
      suggestion: 'Please contact customer support about this error.'
    },
    '-4': {
      title: 'Payment Gateway Down',
      alertTitle: 'Service Unavailable',
      description: 'The payment gateway is currently unavailable.',
      suggestion: 'Please try again later or use an alternative payment method.'
    },
    '-11': {
      title: 'Transaction Not Found',
      alertTitle: 'Unknown Transaction',
      description: 'The payment transaction was not found in the gateway system.',
      suggestion: 'If funds were deducted from your account, please contact customer support.'
    },
    '-21': {
      title: 'Verification Failed',
      alertTitle: 'Payment Not Verified',
      description: 'The payment transaction could not be verified.',
      suggestion: 'If funds were deducted from your account, please check your bank statement and contact customer support.'
    },
    '-22': {
      title: 'Transaction Failure',
      alertTitle: 'Transaction Failed',
      description: 'The payment was rejected by the payment gateway.',
      suggestion: 'Please check your card information and try again.'
    },
    '-33': {
      title: 'Payment Amount Mismatch',
      alertTitle: 'Amount Discrepancy',
      description: 'The payment amount does not match the requested amount.',
      suggestion: 'Please restart the payment process.'
    },
    '-54': {
      title: 'Transaction Expired',
      alertTitle: 'Session Timeout',
      description: 'The payment session has expired.',
      suggestion: 'Please restart the payment process.'
    },
    
    // Generic banking/payment error codes
    'insufficient_funds': {
      title: 'Insufficient Funds',
      alertTitle: 'Card Declined',
      description: 'Your card has insufficient funds to complete this payment.',
      suggestion: 'Please use a different card or add funds to your account.'
    },
    'expired_card': {
      title: 'Card Expired',
      alertTitle: 'Invalid Card',
      description: 'Your card has expired.',
      suggestion: 'Please use a different card or contact your bank.'
    },
    'invalid_card': {
      title: 'Invalid Card',
      alertTitle: 'Card Error',
      description: 'Your card information is invalid.',
      suggestion: 'Please check your card details and try again.'
    },
    'gateway_timeout': {
      title: 'Gateway Timeout',
      alertTitle: 'Connection Lost',
      description: 'The connection to the payment gateway timed out.',
      suggestion: 'Please try again when you have a stable internet connection.'
    },
    'cancelled_by_user': {
      title: 'Payment Cancelled',
      alertTitle: 'User Cancelled',
      description: 'You cancelled the payment process.',
      suggestion: 'You can try again whenever you\'re ready.'
    },
    'bank_error': {
      title: 'Bank Processing Error',
      alertTitle: 'Bank Error',
      description: 'An error occurred while processing the payment with your bank.',
      suggestion: 'Please try again later or contact your bank for assistance.'
    },
    'network_error': {
      title: 'Network Error',
      alertTitle: 'Connection Problem',
      description: 'A network error occurred during the payment process.',
      suggestion: 'Please check your internet connection and try again.'
    },
    'server_error': {
      title: 'Server Error',
      alertTitle: 'System Issue',
      description: 'Our payment system encountered an error.',
      suggestion: 'Our team has been notified. Please try again later.'
    }
  };
  
  // Return specific error details if available, otherwise return default
  return errorMap[errorCode.toString()] || defaultError;
} 