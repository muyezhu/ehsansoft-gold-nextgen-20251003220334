import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

interface TransactionTimelineProps {
  status: 'COMPLETED' | 'PENDING' | 'FAILED' | 'CANCELLED' | string;
  createdAt: string;
  updatedAt?: string;
  completedAt?: string;
}

interface TimelineStep {
  id: string;
  title: string;
  description: string;
  timestamp?: string;
  status: 'completed' | 'current' | 'pending' | 'error';
  icon: string;
}

/**
 * A timeline component to visualize the transaction process stages
 */
export function TransactionTimeline({
  status,
  createdAt,
  updatedAt,
  completedAt
}: TransactionTimelineProps) {
  // Generate timeline steps based on transaction status and timestamps
  const timelineSteps = generateTimelineSteps(status, createdAt, updatedAt, completedAt);
  
  return (
    <Card className="w-full overflow-hidden border border-gray-200">
      <CardContent className="p-4">
        <div className="relative">
          {/* Progress Line */}
          <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
          
          {/* Timeline Steps */}
          <div className="space-y-6">
            {timelineSteps.map((step, index) => (
              <div key={step.id} className="relative flex gap-4 items-start">
                {/* Step Icon */}
                <div className={`z-10 flex items-center justify-center w-8 h-8 rounded-full text-white ${getStepColorClass(step.status)}`}>
                  <span className="text-sm">{step.icon}</span>
                </div>
                
                {/* Step Content */}
                <div className="flex flex-col">
                  <h4 className="text-sm font-medium">{step.title}</h4>
                  <p className="text-xs text-gray-500">{step.description}</p>
                  {step.timestamp && (
                    <span className="text-xs text-gray-400 mt-1">{formatDate(step.timestamp)}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Generate timeline steps based on transaction status and timestamps
 */
function generateTimelineSteps(
  status: string,
  createdAt: string,
  updatedAt?: string,
  completedAt?: string
): TimelineStep[] {
  const steps: TimelineStep[] = [
    {
      id: 'created',
      title: 'Transaction Created',
      description: 'Payment request initiated',
      timestamp: createdAt,
      status: 'completed',
      icon: '📝'
    },
    {
      id: 'processing',
      title: 'Payment Processing',
      description: 'Waiting for payment gateway confirmation',
      timestamp: updatedAt,
      status: status === 'PENDING' ? 'current' : (status === 'COMPLETED' || status === 'FAILED' || status === 'CANCELLED') ? 'completed' : 'pending',
      icon: '⏳'
    }
  ];
  
  // Add final step based on status
  if (status === 'COMPLETED') {
    steps.push({
      id: 'completed',
      title: 'Payment Completed',
      description: 'Funds have been added to your wallet',
      timestamp: completedAt || updatedAt,
      status: 'completed',
      icon: '✅'
    });
  } else if (status === 'FAILED') {
    steps.push({
      id: 'failed',
      title: 'Payment Failed',
      description: 'The payment process encountered an error',
      timestamp: updatedAt,
      status: 'error',
      icon: '❌'
    });
  } else if (status === 'CANCELLED') {
    steps.push({
      id: 'cancelled',
      title: 'Payment Cancelled',
      description: 'The payment process was cancelled',
      timestamp: updatedAt,
      status: 'error',
      icon: '🚫'
    });
  }
  
  return steps;
}

/**
 * Get CSS class for step status
 */
function getStepColorClass(status: string): string {
  switch (status) {
    case 'completed':
      return 'bg-green-500';
    case 'current':
      return 'bg-blue-500';
    case 'pending':
      return 'bg-gray-400';
    case 'error':
      return 'bg-red-500';
    default:
      return 'bg-gray-300';
  }
}

/**
 * Format date string to a readable format
 */
function formatDate(dateString?: string): string {
  if (!dateString) return '';
  
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  } catch (error) {
    return dateString;
  }
} 