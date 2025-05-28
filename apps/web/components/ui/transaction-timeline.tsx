'use client';

import React from 'react';
import { CheckCircle2, Clock, XCircle, AlertTriangle } from 'lucide-react';
import { PaymentStatus } from '@/lib/services/payment';

interface TimelineStepProps {
  title: string;
  description: string;
  timestamp?: string;
  status: 'completed' | 'current' | 'upcoming' | 'failed';
  isLast?: boolean;
}

function TimelineStep({ title, description, timestamp, status, isLast }: TimelineStepProps) {
  // Determine the icon based on status
  const icon = () => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-6 w-6 text-green-500" />;
      case 'current':
        return <Clock className="h-6 w-6 text-amber-500 animate-pulse" />;
      case 'failed':
        return <XCircle className="h-6 w-6 text-red-500" />;
      case 'upcoming':
        return <Clock className="h-6 w-6 text-gray-300" />;
    }
  };

  // Format timestamp
  const formattedTime = timestamp 
    ? new Date(timestamp).toLocaleString('fa-IR')
    : '';

  return (
    <div className="relative flex items-start gap-4">
      {/* Icon */}
      <div className="flex-shrink-0 flex h-8 w-8 items-center justify-center rounded-full bg-white border">
        <span className="flex h-6 w-6 items-center justify-center rounded-full">
          {icon()}
        </span>
      </div>
      
      {/* Connecting line */}
      {!isLast && (
        <div className="absolute left-4 top-8 -bottom-[calc(100%-32px)] w-[2px] bg-gray-200" />
      )}
      
      {/* Content */}
      <div className="pb-8 flex-1">
        <div className="flex items-baseline justify-between">
          <h4 className="font-medium text-gray-900">{title}</h4>
          {timestamp && (
            <time className="text-xs text-gray-500">{formattedTime}</time>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      </div>
    </div>
  );
}

interface TransactionTimelineProps {
  status: PaymentStatus;
  createdAt: string;
  updatedAt?: string;
  completedAt?: string;
  failedAt?: string;
}

export function TransactionTimeline({
  status,
  createdAt,
  updatedAt,
  completedAt,
  failedAt
}: TransactionTimelineProps) {
  // Define steps based on current status
  const steps = [];
  
  // Step 1: Payment Initiated
  steps.push({
    title: 'Payment Initiated',
    description: 'Your payment request was created',
    timestamp: createdAt,
    status: 'completed' as const
  });
  
  // Step 2: Payment Processing
  if (status === 'PENDING' || status === 'PROCESSING') {
    steps.push({
      title: 'Payment Processing',
      description: 'Your payment is being processed by the payment gateway',
      timestamp: updatedAt,
      status: 'current' as const
    });
    
    // Step 3: Payment Completion (upcoming)
    steps.push({
      title: 'Payment Verification',
      description: 'Payment verification and wallet update',
      status: 'upcoming' as const
    });
  } else if (status === 'COMPLETED') {
    // Step 2: Payment Processing (completed)
    steps.push({
      title: 'Payment Processing',
      description: 'Your payment was processed by the payment gateway',
      timestamp: updatedAt,
      status: 'completed' as const
    });
    
    // Step 3: Payment Completion (completed)
    steps.push({
      title: 'Payment Verification',
      description: 'Payment successfully verified and your wallet has been updated',
      timestamp: completedAt || updatedAt,
      status: 'completed' as const
    });
  } else if (status === 'FAILED' || status === 'CANCELLED') {
    // Step 2: Payment Processing (failed)
    steps.push({
      title: 'Payment Processing',
      description: status === 'CANCELLED' 
        ? 'The payment was cancelled' 
        : 'There was an issue processing your payment',
      timestamp: failedAt || updatedAt,
      status: 'failed' as const
    });
  }
  
  return (
    <div className="flow-root">
      <div className="py-2">
        {steps.map((step, index) => (
          <TimelineStep
            key={index}
            title={step.title}
            description={step.description}
            timestamp={step.timestamp}
            status={step.status}
            isLast={index === steps.length - 1}
          />
        ))}
      </div>
    </div>
  );
} 