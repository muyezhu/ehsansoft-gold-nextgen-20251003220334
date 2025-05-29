"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { MapboxPicker } from '../../../components/ui/mapbox-picker';
import { DatePicker } from '../../../components/ui/date-picker';
import { Stepper } from '../../../components/ui/stepper';
import type { Step } from '../../../components/ui/stepper';
import { AddressPicker } from '../../../components/ui/address-picker';
import { 
  Package, 
  Truck, 
  Clock,
  CheckCircle, 
  CircleDot, 
  Circle, 
  Search,
  AlertCircle,
  ChevronDown,
  ArrowRight
} from "lucide-react";

interface DeliveryFormData {
  address: string;
  location: { lat: number; lng: number } | null;
  date: Date | null;
  timeSlot: string | null;
  contactPhone: string;
  deliveryNotes: string;
  weight: number;
}

const DELIVERY_STEPS: Step[] = [
  {
    id: 'location',
    label: 'آدرس تحویل',
    description: 'مکان تحویل طلا را انتخاب کنید'
  },
  {
    id: 'date',
    label: 'زمان تحویل',
    description: 'تاریخ و زمان تحویل را انتخاب کنید'
  },
  {
    id: 'details',
    label: 'جزئیات تحویل',
    description: 'اطلاعات تماس و جزئیات تحویل را وارد کنید'
  },
  {
    id: 'confirm',
    label: 'تأیید نهایی',
    description: 'بررسی و تأیید سفارش تحویل'
  }
];

const TIME_SLOTS = [
  { id: '9-12', label: '۹ صبح تا ۱۲ ظهر' },
  { id: '12-15', label: '۱۲ ظهر تا ۳ بعد از ظهر' },
  { id: '15-18', label: '۳ بعد از ظهر تا ۶ عصر' },
  { id: '18-21', label: '۶ عصر تا ۹ شب' }
];

export default function PhysicalDeliveryPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'certificates' | 'delivery'>('certificates');
  const [loading, setLoading] = useState(true);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [selectedCertificate, setSelectedCertificate] = useState<any>(null);
  const [deliveryRequests, setDeliveryRequests] = useState<any[]>([]);
  const [activeStep, setActiveStep] = useState(0);
  const [formData, setFormData] = useState<DeliveryFormData>({
    address: '',
    location: null,
    date: null,
    timeSlot: null,
    contactPhone: '',
    deliveryNotes: '',
    weight: 10 // Default to 10 grams for this example
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Mock data for demonstration
        const mockCertificates = [
          {
            id: "CERT-001",
            gold_amount: 5.0,
            purity: "24K",
            issue_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            status: "active",
            certificate_number: "GC-123456",
            serial_number: "SN-987654",
            vault_location: "تهران"
          },
          {
            id: "CERT-002",
            gold_amount: 10.0,
            purity: "24K",
            issue_date: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
            status: "active",
            certificate_number: "GC-654321",
            serial_number: "SN-123456",
            vault_location: "تهران"
          },
          {
            id: "CERT-003",
            gold_amount: 2.5,
            purity: "22K",
            issue_date: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
            status: "active",
            certificate_number: "GC-789123",
            serial_number: "SN-456789",
            vault_location: "اصفهان"
          }
        ];
        
        const mockDeliveryRequests = [
          {
            id: "DR-001",
            certificate_id: "CERT-001",
            request_date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
            status: "processing",
            tracking_code: "TRK-987123",
            gold_amount: 5.0,
            delivery_address: {
              name: "محمد احمدی",
              city: "تهران",
              address: "خیابان ولیعصر، بالاتر از میدان ونک، پلاک ۲۴",
              postal_code: "1234567890",
              phone: "09123456789"
            },
            estimated_delivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
          }
        ];
        
        setCertificates(mockCertificates);
        setDeliveryRequests(mockDeliveryRequests);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Format the date in Persian
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(date);
  };

  const handleCertificateSelect = (certificate: any) => {
    setSelectedCertificate(certificate);
  };

  const handleRequestDelivery = () => {
    if (selectedCertificate) {
      router.push(`/physical/delivery/request?certificateId=${selectedCertificate.id}`);
    }
  };

  const handleTrackDelivery = (requestId: string) => {
    router.push(`/physical/delivery/track?requestId=${requestId}`);
  };

  // Calculate delivery fee based on weight and location
  const calculateDeliveryFee = (): number => {
    const basePrice = 150000; // Base price in Tomans
    const weightMultiplier = Math.max(1, formData.weight / 10);
    return basePrice * weightMultiplier;
  };

  // Validate the current step
  const validateCurrentStep = (): boolean => {
    const newErrors: Record<string, string> = {};

    switch (activeStep) {
      case 0: // Location step
        if (!formData.address) {
          newErrors.address = 'لطفاً آدرس تحویل را وارد کنید';
        }
        if (!formData.location) {
          newErrors.location = 'لطفاً موقعیت دقیق را روی نقشه انتخاب کنید';
        }
        break;
      case 1: // Date step
        if (!formData.date) {
          newErrors.date = 'لطفاً تاریخ تحویل را انتخاب کنید';
        }
        if (!formData.timeSlot) {
          newErrors.timeSlot = 'لطفاً بازه زمانی تحویل را انتخاب کنید';
        }
        break;
      case 2: // Details step
        if (!formData.contactPhone) {
          newErrors.contactPhone = 'لطفاً شماره تماس را وارد کنید';
        } else if (!/^09\d{9}$/.test(formData.contactPhone)) {
          newErrors.contactPhone = 'لطفاً یک شماره موبایل معتبر وارد کنید';
        }
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle next step
  const handleNextStep = () => {
    if (validateCurrentStep()) {
      if (activeStep < DELIVERY_STEPS.length - 1) {
        setActiveStep(activeStep + 1);
      } else {
        handleSubmit();
      }
    }
  };

  // Handle previous step
  const handlePrevStep = () => {
    if (activeStep > 0) {
      setActiveStep(activeStep - 1);
    }
  };

  // Handle form submission
  const handleSubmit = async () => {
    setIsLoading(true);
    
    try {
      // This would be an API call to submit the delivery request
      await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate API delay
      
      // On successful submission, redirect to confirmation page
      router.push('/physical/delivery/success');
    } catch (error) {
      console.error('Error submitting delivery request:', error);
      setErrors({
        submit: 'خطایی در ثبت سفارش رخ داد. لطفاً دوباره تلاش کنید.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle step click in stepper
  const handleStepClick = (index: number) => {
    if (index < activeStep) {
      setActiveStep(index);
    }
  };

  // Handle form field changes
  const handleChange = (field: keyof DeliveryFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  // Minimum date is tomorrow
  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
  };

  // Maximum date is 30 days from now
  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 30);
    return maxDate;
  };

  // Render different step content based on active step
  const renderStepContent = () => {
    switch (activeStep) {
      case 0: // Location step
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium">آدرس تحویل</label>
              <AddressPicker
                value={formData.address}
                onChange={(value) => handleChange('address', value)}
                placeholder="آدرس خود را وارد کنید..."
                className="w-full"
              />
              {errors.address && (
                <p className="text-red-500 text-sm mt-1">{errors.address}</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">موقعیت دقیق روی نقشه</label>
              <MapboxPicker
                defaultLocation={formData.location || { lat: 35.7219, lng: 51.3347 }}
                onLocationChange={(location) => handleChange('location', location)}
                height={300}
                label="موقعیت دقیق تحویل"
                className="w-full"
              />
              {errors.location && (
                <p className="text-red-500 text-sm mt-1">{errors.location}</p>
              )}
            </div>
          </div>
        );
      
      case 1: // Date step
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium">تاریخ تحویل</label>
              <DatePicker
                value={formData.date || undefined}
                onChange={(date) => handleChange('date', date)}
                minDate={getMinDate()}
                maxDate={getMaxDate()}
                className="w-full"
                label="انتخاب تاریخ تحویل"
                placeholder="تاریخ تحویل را انتخاب کنید..."
              />
              {errors.date && (
                <p className="text-red-500 text-sm mt-1">{errors.date}</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">بازه زمانی تحویل</label>
              <div className="grid grid-cols-2 gap-4">
                {TIME_SLOTS.map((slot) => (
                  <div
                    key={slot.id}
                    className={`
                      border rounded-lg p-4 text-center cursor-pointer transition-colors
                      ${formData.timeSlot === slot.id 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-gray-300 hover:border-blue-200 hover:bg-blue-50/30'}
                    `}
                    onClick={() => handleChange('timeSlot', slot.id)}
                  >
                    {slot.label}
                  </div>
                ))}
              </div>
              {errors.timeSlot && (
                <p className="text-red-500 text-sm mt-1">{errors.timeSlot}</p>
              )}
            </div>
          </div>
        );
      
      case 2: // Details step
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium">شماره تماس</label>
              <input
                type="tel"
                value={formData.contactPhone}
                onChange={(e) => handleChange('contactPhone', e.target.value)}
                placeholder="مثال: 09121234567"
                className="w-full p-2 border border-gray-300 rounded-md"
              />
              {errors.contactPhone && (
                <p className="text-red-500 text-sm mt-1">{errors.contactPhone}</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">توضیحات تکمیلی تحویل</label>
              <textarea
                value={formData.deliveryNotes}
                onChange={(e) => handleChange('deliveryNotes', e.target.value)}
                placeholder="هرگونه توضیح اضافی برای تحویل گیرنده..."
                className="w-full p-2 border border-gray-300 rounded-md h-32"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">مقدار طلا برای تحویل (گرم)</label>
              <input
                type="number"
                min="1"
                max="1000"
                value={formData.weight}
                onChange={(e) => handleChange('weight', Number(e.target.value))}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
        );
      
      case 3: // Confirm step
        return (
          <div className="space-y-6">
            <div className="bg-gray-50 rounded-lg p-6 space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">خلاصه سفارش تحویل</h3>
              
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">آدرس تحویل:</span>
                  <span className="font-medium">{formData.address}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">تاریخ تحویل:</span>
                  <span className="font-medium">
                    {formData.date ? formatDate(formData.date) : 'انتخاب نشده'}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">بازه زمانی:</span>
                  <span className="font-medium">
                    {TIME_SLOTS.find(slot => slot.id === formData.timeSlot)?.label || 'انتخاب نشده'}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">شماره تماس:</span>
                  <span className="font-medium">{formData.contactPhone}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">مقدار طلا:</span>
                  <span className="font-medium">{formData.weight} گرم</span>
                </div>
                
                {formData.deliveryNotes && (
                  <div className="flex flex-col">
                    <span className="text-gray-600">توضیحات تکمیلی:</span>
                    <span className="font-medium mt-1">{formData.deliveryNotes}</span>
                  </div>
                )}
              </div>
              
              <div className="border-t pt-4 mt-4">
                <div className="flex justify-between text-lg font-semibold">
                  <span>هزینه تحویل:</span>
                  <span className="text-blue-600">
                    {new Intl.NumberFormat('fa-IR').format(calculateDeliveryFee())} تومان
                  </span>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded p-3 mt-4">
                <p className="text-sm text-yellow-800">
                  پس از تأیید نهایی، کارشناس ما با شما تماس خواهد گرفت تا جزئیات تحویل را نهایی کند.
                </p>
              </div>
            </div>
            
            {errors.submit && (
              <div className="bg-red-50 text-red-700 p-3 rounded-md">
                {errors.submit}
              </div>
            )}
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-dark-500 mb-6">مدیریت تحویل فیزیکی</h1>
      
      {/* Tab Selection */}
      <div className="flex border-b border-gray-200 mb-6">
        <button
          className={`py-3 px-6 font-medium text-base ${
            activeTab === 'certificates' 
              ? 'text-primary border-b-2 border-primary' 
              : 'text-gray-500 hover:text-gray-700'
          }`}
          onClick={() => setActiveTab('certificates')}
        >
          گواهی‌های طلا
        </button>
        <button
          className={`py-3 px-6 font-medium text-base ${
            activeTab === 'delivery' 
              ? 'text-primary border-b-2 border-primary' 
              : 'text-gray-500 hover:text-gray-700'
          }`}
          onClick={() => setActiveTab('delivery')}
        >
          درخواست‌های تحویل
        </button>
      </div>
      
      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : activeTab === 'certificates' ? (
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {certificates.length > 0 ? (
            certificates.map((certificate) => (
              <div 
                key={certificate.id}
                className={`border rounded-xl p-6 cursor-pointer transition-all ${
                  selectedCertificate?.id === certificate.id 
                    ? 'border-primary shadow-lg bg-white'
                    : 'border-gray-200 hover:border-primary bg-white'
                }`}
                onClick={() => handleCertificateSelect(certificate)}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-dark-500">{certificate.certificate_number}</h3>
                    <p className="text-sm text-dark-300 mt-1">تاریخ صدور: {formatDate(new Date(certificate.issue_date))}</p>
                  </div>
                  <span className="px-3 py-1 bg-green-50 text-green-600 rounded-full text-xs font-medium">
                    فعال
                  </span>
                </div>
                
                <div className="space-y-3 mb-4">
                  <div className="flex justify-between">
                    <span className="text-dark-300">مقدار طلا:</span>
                    <span className="font-medium text-dark-500">{certificate.gold_amount} گرم</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-300">عیار:</span>
                    <span className="font-medium text-dark-500">{certificate.purity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-300">محل نگهداری:</span>
                    <span className="font-medium text-dark-500">{certificate.vault_location}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-300">شماره سریال:</span>
                    <span className="font-medium text-dark-500">{certificate.serial_number}</span>
                  </div>
                </div>
                
                {selectedCertificate?.id === certificate.id && (
                  <button
                    onClick={() => router.push('/physical/delivery/request?certificateId=' + certificate.id)}
                    className="w-full py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
                  >
                    درخواست تحویل فیزیکی
                  </button>
                )}
              </div>
            ))
          ) : (
            <div className="col-span-full bg-white rounded-xl border border-gray-200 p-8 text-center">
              <Package className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-bold text-dark-500 mb-2">گواهی طلایی یافت نشد</h3>
              <p className="text-dark-300 mb-6">شما در حال حاضر هیچ گواهی طلایی ندارید</p>
              <button 
                onClick={() => router.push('/trading')}
                className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
              >
                خرید طلا
              </button>
            </div>
          )}
        </div>
      ) : (
        <div>
          {deliveryRequests.length > 0 ? (
            <div className="space-y-6">
              {deliveryRequests.map((request) => (
                <div key={request.id} className="border border-gray-200 rounded-xl bg-white">
                  <div className="p-6 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-bold text-dark-500">درخواست تحویل #{request.id}</h3>
                        <p className="text-sm text-dark-300 mt-1">
                          تاریخ درخواست: {formatDate(new Date(request.request_date))}
                        </p>
                      </div>
                      <div className="flex items-center">
                        <span 
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium 
                            ${request.status === 'processing' ? 'bg-blue-50 text-blue-600' : 
                              request.status === 'shipped' ? 'bg-yellow-50 text-yellow-600' : 
                              request.status === 'delivered' ? 'bg-green-50 text-green-600' : 
                              'bg-gray-50 text-gray-600'}`}
                        >
                          {request.status === 'processing' ? 'در حال پردازش' : 
                            request.status === 'shipped' ? 'ارسال شده' : 
                            request.status === 'delivered' ? 'تحویل داده شده' : 'نامشخص'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div>
                        <h4 className="font-medium text-dark-500 mb-3">اطلاعات گواهی</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-dark-300">شماره گواهی:</span>
                            <span className="font-medium text-dark-500">
                              {certificates.find(c => c.id === request.certificate_id)?.certificate_number}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-dark-300">مقدار طلا:</span>
                            <span className="font-medium text-dark-500">{request.gold_amount} گرم</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-dark-300">تاریخ تحویل تقریبی:</span>
                            <span className="font-medium text-dark-500">
                              {formatDate(new Date(request.estimated_delivery))}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div>
                        <h4 className="font-medium text-dark-500 mb-3">آدرس تحویل</h4>
                        <div className="space-y-2">
                          <p className="text-dark-500">{request.delivery_address.name}</p>
                          <p className="text-dark-300">{request.delivery_address.address}</p>
                          <p className="text-dark-300">
                            {request.delivery_address.city} - کد پستی: {request.delivery_address.postal_code}
                          </p>
                          <p className="text-dark-300">شماره تماس: {request.delivery_address.phone}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        onClick={() => handleTrackDelivery(request.id)}
                        className="flex items-center px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
                      >
                        پیگیری مرسوله
                        <ArrowRight className="w-4 h-4 mr-2" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
              <Truck className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-bold text-dark-500 mb-2">درخواست تحویلی یافت نشد</h3>
              <p className="text-dark-300 mb-6">شما در حال حاضر هیچ درخواست تحویل فعالی ندارید</p>
            </div>
          )}
        </div>
      )}

      <div className="container mx-auto px-4 py-8 max-w-4xl mt-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold">تحویل فیزیکی طلا</h1>
          <p className="text-gray-600 mt-2">
            طلای خود را در محل مورد نظر تحویل بگیرید
          </p>
        </div>

        <div className="mb-8">
          <Stepper
            steps={DELIVERY_STEPS}
            activeStep={activeStep}
            onStepClick={handleStepClick}
            allowClickOnCompleted={true}
          />
        </div>
        
        <div className="bg-white rounded-lg shadow-md p-6">
          {renderStepContent()}
          
          <div className="flex justify-between mt-8">
            <button
              type="button"
              onClick={handlePrevStep}
              disabled={activeStep === 0}
              className={`
                px-6 py-2 rounded-md
                ${activeStep === 0 
                  ? 'bg-gray-200 text-gray-500 cursor-not-allowed' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}
              `}
            >
              بازگشت
            </button>
            
            <button
              type="button"
              onClick={handleNextStep}
              disabled={isLoading}
              className={`
                px-6 py-2 rounded-md bg-blue-600 text-white
                ${isLoading ? 'opacity-70 cursor-not-allowed' : 'hover:bg-blue-700'}
              `}
            >
              {isLoading ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  در حال پردازش...
                </span>
              ) : activeStep === DELIVERY_STEPS.length - 1 ? (
                'ثبت نهایی سفارش'
              ) : (
                'مرحله بعدی'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
