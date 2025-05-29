'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MultiStepTradeFlow } from '@/components/trading/MultiStepTradeFlow';
import { Order } from '@/lib/services/orders';
import { useMediaQuery } from '@/hooks/useMediaQuery';

export default function MultiStepTradingPage() {
  const router = useRouter();
  const isMobile = useMediaQuery('(max-width: 640px)');
  
  const handleComplete = (order: Order) => {
    // Redirect to orders page or show confirmation
    router.push('/trading/orders');
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <main className="flex-1 py-6 sm:py-12">
        <div className="container mx-auto px-4 sm:px-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-center mb-4 sm:mb-8">
            {isMobile ? 'Trade' : 'Trade Gold & Silver'}
          </h1>
          
          <MultiStepTradeFlow onComplete={handleComplete} />
        </div>
      </main>
    </div>
  );
} 