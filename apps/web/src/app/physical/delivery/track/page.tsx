"use client";

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { 
  Search, 
  Clock, 
  CheckCircle, 
  Truck, 
  Calendar, 
  PackageCheck, 
  ChevronLeft 
} from 'lucide-react';

// Mock delivery status types
type DeliveryStatus = 
  | 'pending' 
  | 'confirmed' 
  | 'processing' 
  | 'dispatched' 
  | 'delivered' 
  | 'cancelled';

interface DeliveryRequest {
  id: string;
  status: DeliveryStatus;
  requestDate: string;
  address: string;
  scheduledDate: string | null;
  actualDeliveryDate: string | null;
  trackingNumber: string;
  weight: number;
  contactPhone: string;
  notes: string | null;
}

// Define base stage and possible stage types
interface BaseStage {
  id: string;
  label: string;
}

interface CompletedStage extends BaseStage {
  isCompleted: true;
  isCurrent?: false;
  isCancelled?: false;
}

interface CurrentStage extends BaseStage {
  isCompleted: false;
  isCurrent: true;
  isCancelled?: false;
}

interface PendingStage extends BaseStage {
  isCompleted: false;
  isCurrent?: false;
  isCancelled?: false;
}

interface CancelledStage extends BaseStage {
  isCompleted: false;
  isCurrent?: false;
  isCancelled: true;
}

type DeliveryStage = CompletedStage | CurrentStage | PendingStage | CancelledStage;

// Mock data
const MOCK_DELIVERIES: DeliveryRequest[] = [
  {
    id: '123456',
    status: 'confirmed',
    requestDate: '2025-04-27',
    address: 'تهران، خیابان ولیعصر، پلاک ۱۲۳',
    scheduledDate: '2025-05-02',
    actualDeliveryDate: null,
    trackingNumber: '123456',
    weight: 10,
    contactPhone: '09121234567',
    notes: 'لطفا قبل از ارسال تماس بگیرید.'
  },
  {
    id: '123457',
    status: 'dispatched',
    requestDate: '2025-04-25',
    address: 'تهران، سعادت آباد، خیابان ۲۴، پلاک ۴۵',
    scheduledDate: '2025-04-30',
    actualDeliveryDate: null,
    trackingNumber: '123457',
    weight: 20,
    contactPhone: '09129876543',
    notes: null
  },
  {
    id: '123458',
    status: 'delivered',
    requestDate: '2025-04-20',
    address: 'تهران، نیاوران، خیابان باهنر، کوچه سوم، پلاک ۷',
    scheduledDate: '2025-04-25',
    actualDeliveryDate: '2025-04-25',
    trackingNumber: '123458',
    weight: 5,
    contactPhone: '09121112233',
    notes: null
  }
];

// Status labels and colors
const STATUS_DETAILS: Record<DeliveryStatus, { label: string; color: string; icon: React.ReactNode }> = {
  pending: { 
    label: 'در انتظار تایید', 
    color: 'bg-yellow-100 text-yellow-800', 
    icon: <Clock className="w-5 h-5" /> 
  },
  confirmed: { 
    label: 'تایید شده', 
    color: 'bg-blue-100 text-blue-800', 
    icon: <CheckCircle className="w-5 h-5" /> 
  },
  processing: { 
    label: 'در حال پردازش', 
    color: 'bg-purple-100 text-purple-800', 
    icon: <PackageCheck className="w-5 h-5" /> 
  },
  dispatched: { 
    label: 'در حال ارسال', 
    color: 'bg-orange-100 text-orange-800', 
    icon: <Truck className="w-5 h-5" /> 
  },
  delivered: { 
    label: 'تحویل داده شده', 
    color: 'bg-green-100 text-green-800', 
    icon: <CheckCircle className="w-5 h-5" /> 
  },
  cancelled: { 
    label: 'لغو شده', 
    color: 'bg-red-100 text-red-800', 
    icon: <Clock className="w-5 h-5" /> 
  }
};

export default function TrackDeliveryPage() {
  const searchParams = useSearchParams();
  const requestId = searchParams.get('requestId');
  
  const [trackingNumber, setTrackingNumber] = useState(requestId || '');
  const [deliveryRequest, setDeliveryRequest] = useState<DeliveryRequest | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Format date in Persian
  const formatDate = (dateString: string) => {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(dateString));
  };

  // Get delivery stages based on status
  const getDeliveryStages = (status: DeliveryStatus): DeliveryStage[] => {
    const allStages: BaseStage[] = [
      { id: 'pending', label: 'درخواست ثبت شده' },
      { id: 'confirmed', label: 'تایید شده' },
      { id: 'processing', label: 'آماده‌سازی تحویل' },
      { id: 'dispatched', label: 'در مسیر تحویل' },
      { id: 'delivered', label: 'تحویل داده شده' }
    ];
    
    const statusIndex = allStages.findIndex(stage => stage.id === status);
    
    if (status === 'cancelled') {
      return allStages.map((stage, index): DeliveryStage => {
        if (index === 0) {
          return { ...stage, isCompleted: true };
        }
        return { ...stage, isCompleted: false, isCancelled: true };
      });
    }
    
    return allStages.map((stage, index): DeliveryStage => {
      if (index < statusIndex) {
        return { ...stage, isCompleted: true };
      } else if (index === statusIndex) {
        return { ...stage, isCompleted: false, isCurrent: true };
      } else {
        return { ...stage, isCompleted: false };
      }
    });
  };

  // Search for delivery by tracking number
  const searchDelivery = () => {
    if (!trackingNumber.trim()) {
      setError('لطفا شماره پیگیری را وارد کنید.');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    // Simulate API call
    setTimeout(() => {
      const found = MOCK_DELIVERIES.find(delivery => 
        delivery.trackingNumber === trackingNumber || delivery.id === trackingNumber
      );
      
      if (found) {
        setDeliveryRequest(found);
      } else {
        setError('درخواست تحویلی با این شماره پیگیری یافت نشد.');
      }
      
      setIsLoading(false);
    }, 800);
  };

  // Search on page load if requestId is provided
  useEffect(() => {
    if (requestId) {
      searchDelivery();
    }
  }, [requestId]);

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold">پیگیری وضعیت تحویل</h1>
        <p className="text-gray-600 mt-2">
          وضعیت درخواست تحویل فیزیکی طلای خود را پیگیری کنید
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium mb-1">شماره پیگیری یا شناسه درخواست</label>
            <div className="relative">
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="شماره پیگیری را وارد کنید..."
                className="w-full p-2 pr-10 border border-gray-300 rounded-md"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            </div>
          </div>
          <button
            onClick={searchDelivery}
            disabled={isLoading}
            className={`
              px-6 py-2 rounded-md bg-blue-600 text-white self-end md:self-auto
              ${isLoading ? 'opacity-70 cursor-not-allowed' : 'hover:bg-blue-700'}
            `}
          >
            {isLoading ? 'در حال جستجو...' : 'جستجو'}
          </button>
        </div>
        
        {error && (
          <div className="mt-4 p-3 bg-red-50 text-red-700 rounded-md">
            {error}
          </div>
        )}
      </div>

      {deliveryRequest && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center border-b pb-4 mb-6">
            <div>
              <h2 className="text-xl font-bold">درخواست #{deliveryRequest.id}</h2>
              <p className="text-sm text-gray-500">
                تاریخ ثبت: {formatDate(deliveryRequest.requestDate)}
              </p>
            </div>
            <div className={`px-3 py-1 rounded-full flex items-center ${STATUS_DETAILS[deliveryRequest.status].color}`}>
              {STATUS_DETAILS[deliveryRequest.status].icon}
              <span className="mr-1 text-sm font-medium">{STATUS_DETAILS[deliveryRequest.status].label}</span>
            </div>
          </div>
          
          {/* Delivery stages */}
          <div className="mb-8">
            <h3 className="text-lg font-medium mb-4">مراحل تحویل</h3>
            <div className="relative">
              <div className="absolute left-0 right-0 top-4 h-1 bg-gray-200"></div>
              <div className="flex justify-between relative">
                {getDeliveryStages(deliveryRequest.status).map((stage, index) => (
                  <div key={stage.id} className="flex flex-col items-center text-center z-10">
                    <div 
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        stage.isCompleted 
                          ? 'bg-green-500 text-white' 
                          : 'isCancelled' in stage && stage.isCancelled
                          ? 'bg-red-500 text-white'
                          : 'bg-gray-200 text-gray-500'
                      }`}
                    >
                      {stage.isCompleted ? (
                        <CheckCircle size={16} />
                      ) : 'isCancelled' in stage && stage.isCancelled ? (
                        <span>×</span>
                      ) : (
                        index + 1
                      )}
                    </div>
                    <span className={`text-xs mt-2 ${
                      'isCurrent' in stage && stage.isCurrent
                        ? 'font-bold text-blue-600' 
                        : stage.isCompleted 
                        ? 'text-gray-700' 
                        : 'text-gray-400'
                    }`}>
                      {stage.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          {/* Delivery details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="space-y-4">
              <h3 className="text-lg font-medium">اطلاعات تحویل</h3>
              
              <div className="flex">
                <span className="text-gray-500 w-32">آدرس تحویل:</span>
                <span className="font-medium">{deliveryRequest.address}</span>
              </div>
              
              {deliveryRequest.scheduledDate && (
                <div className="flex">
                  <span className="text-gray-500 w-32">تاریخ تحویل:</span>
                  <span className="font-medium">{formatDate(deliveryRequest.scheduledDate)}</span>
                </div>
              )}
              
              <div className="flex">
                <span className="text-gray-500 w-32">شماره تماس:</span>
                <span className="font-medium">{deliveryRequest.contactPhone}</span>
              </div>
              
              <div className="flex">
                <span className="text-gray-500 w-32">مقدار طلا:</span>
                <span className="font-medium">{deliveryRequest.weight} گرم</span>
              </div>
              
              {deliveryRequest.notes && (
                <div className="flex">
                  <span className="text-gray-500 w-32">توضیحات:</span>
                  <span className="font-medium">{deliveryRequest.notes}</span>
                </div>
              )}
            </div>
            
            <div>
              <h3 className="text-lg font-medium mb-4">خلاصه وضعیت</h3>
              <div className="bg-gray-50 p-4 rounded-lg">
                {deliveryRequest.status === 'pending' && (
                  <p className="text-gray-700">
                    درخواست شما ثبت شده و در انتظار تایید است. کارشناس ما به زودی با شما تماس خواهد گرفت.
                  </p>
                )}
                
                {deliveryRequest.status === 'confirmed' && (
                  <p className="text-gray-700">
                    درخواست شما تایید شده است. کارشناس ما در تاریخ {deliveryRequest.scheduledDate && formatDate(deliveryRequest.scheduledDate)} با شما تماس خواهد گرفت.
                  </p>
                )}
                
                {deliveryRequest.status === 'processing' && (
                  <p className="text-gray-700">
                    درخواست شما در حال آماده‌سازی است. کارشناس ما برای هماهنگی نهایی با شما تماس خواهد گرفت.
                  </p>
                )}
                
                {deliveryRequest.status === 'dispatched' && (
                  <p className="text-gray-700">
                    کارشناس تحویل در مسیر است و طبق هماهنگی انجام شده در تاریخ {deliveryRequest.scheduledDate && formatDate(deliveryRequest.scheduledDate)} به آدرس شما مراجعه خواهد کرد.
                  </p>
                )}
                
                {deliveryRequest.status === 'delivered' && (
                  <p className="text-gray-700">
                    سفارش شما با موفقیت در تاریخ {deliveryRequest.actualDeliveryDate && formatDate(deliveryRequest.actualDeliveryDate)} تحویل داده شد.
                  </p>
                )}
                
                {deliveryRequest.status === 'cancelled' && (
                  <p className="text-gray-700">
                    متاسفانه درخواست شما لغو شده است. برای اطلاعات بیشتر با پشتیبانی تماس بگیرید.
                  </p>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex justify-center mt-8">
            <Link
              href="/physical/delivery"
              className="flex items-center text-blue-600 hover:text-blue-800"
            >
              <ChevronLeft className="w-4 h-4 ml-1" />
              بازگشت به صفحه تحویل
            </Link>
          </div>
        </div>
      )}
    </div>
  );
} 