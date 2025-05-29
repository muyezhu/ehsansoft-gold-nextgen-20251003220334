"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { 
  Package, 
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Info
} from "lucide-react";

export default function RequestDeliveryPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const certificateId = searchParams?.get('certificateId');
  
  const [loading, setLoading] = useState(true);
  const [certificate, setCertificate] = useState<any>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    address: {
      fullName: "",
      phone: "",
      city: "",
      postalCode: "",
      address: ""
    },
    delivery: {
      option: "standard",
      insurance: true
    },
    payment: {
      method: "wallet"
    }
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  
  useEffect(() => {
    const fetchCertificate = async () => {
      setLoading(true);
      try {
        // In a real implementation, this would fetch from an API
        // Mock data for demonstration
        if (certificateId) {
          const mockCertificate = {
            id: certificateId,
            gold_amount: 5.0,
            purity: "24K",
            issue_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            status: "active",
            certificate_number: "GC-123456",
            serial_number: "SN-987654",
            vault_location: "تهران",
            delivery_fee: 250000, // In Toman
            insurance_fee: 120000 // In Toman
          };
          
          setCertificate(mockCertificate);
        } else {
          router.push('/physical/delivery');
        }
      } catch (error) {
        console.error("Error fetching certificate:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCertificate();
  }, [certificateId, router]);

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('fa-IR').format(num);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  };

  const handleInputChange = (section: string, field: string, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section as keyof typeof prev],
        [field]: value
      }
    }));
    
    // Clear error when field is updated
    if (errors[`${section}.${field}`]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[`${section}.${field}`];
        return newErrors;
      });
    }
  };

  const validateStep = (step: number) => {
    const newErrors: Record<string, string> = {};
    
    if (step === 1) {
      const { fullName, phone, city, postalCode, address } = formData.address;
      
      if (!fullName.trim()) newErrors['address.fullName'] = 'نام و نام خانوادگی الزامی است';
      if (!phone.trim()) newErrors['address.phone'] = 'شماره تماس الزامی است';
      else if (!/^09\d{9}$/.test(phone)) newErrors['address.phone'] = 'شماره تماس معتبر نیست';
      
      if (!city.trim()) newErrors['address.city'] = 'شهر الزامی است';
      if (!postalCode.trim()) newErrors['address.postalCode'] = 'کد پستی الزامی است';
      else if (!/^\d{10}$/.test(postalCode)) newErrors['address.postalCode'] = 'کد پستی باید 10 رقم باشد';
      
      if (!address.trim()) newErrors['address.address'] = 'آدرس الزامی است';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleContinue = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => prev - 1);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    
    try {
      // In a real implementation, this would submit to an API
      // Mock submission for demonstration
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setSuccess(true);
    } catch (error) {
      console.error("Error submitting delivery request:", error);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 flex justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
          <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-dark-500 mb-4">درخواست تحویل با موفقیت ثبت شد</h1>
          <p className="text-dark-300 mb-8">
            درخواست تحویل فیزیکی طلای شما با موفقیت ثبت شد. پس از بررسی و تایید، به زودی برای شما ارسال خواهد شد.
          </p>
          <div className="bg-gray-50 rounded-lg p-4 mb-8 max-w-md mx-auto">
            <p className="text-dark-500 font-medium">کد رهگیری درخواست:</p>
            <p className="text-primary text-xl font-bold mt-2 dir-ltr text-center">DR-908712</p>
          </div>
          <div className="flex justify-center gap-4">
            <button
              onClick={() => router.push('/physical/delivery')}
              className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              مشاهده درخواست‌ها
            </button>
            <button
              onClick={() => router.push('/dashboard')}
              className="px-6 py-3 bg-gray-100 text-dark-500 rounded-lg hover:bg-gray-200 transition-colors"
            >
              بازگشت به داشبورد
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center mb-8">
        <button
          onClick={() => router.push('/physical/delivery')}
          className="flex items-center text-dark-300 hover:text-dark-500 transition-colors"
        >
          <ChevronRight className="w-5 h-5 ml-1" />
          بازگشت
        </button>
      </div>
      
      <h1 className="text-2xl font-bold text-dark-500 mb-6">درخواست تحویل فیزیکی طلا</h1>
      
      {/* Stepper */}
      <div className="mb-8">
        <div className="flex items-center">
          <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
            currentStep >= 1 ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500'
          }`}>
            1
          </div>
          <div className={`flex-1 h-1 mx-2 ${
            currentStep >= 2 ? 'bg-primary' : 'bg-gray-200'
          }`}></div>
          <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
            currentStep >= 2 ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500'
          }`}>
            2
          </div>
          <div className={`flex-1 h-1 mx-2 ${
            currentStep >= 3 ? 'bg-primary' : 'bg-gray-200'
          }`}></div>
          <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
            currentStep >= 3 ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500'
          }`}>
            3
          </div>
        </div>
        <div className="flex justify-between mt-2 text-sm">
          <span className={currentStep >= 1 ? 'text-primary font-medium' : 'text-gray-500'}>آدرس تحویل</span>
          <span className={currentStep >= 2 ? 'text-primary font-medium' : 'text-gray-500'}>نحوه ارسال</span>
          <span className={currentStep >= 3 ? 'text-primary font-medium' : 'text-gray-500'}>تایید و پرداخت</span>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            {currentStep === 1 && (
              <div>
                <h2 className="text-xl font-bold text-dark-500 mb-6">آدرس تحویل</h2>
                <div className="space-y-4">
                  <div>
                    <label htmlFor="fullName" className="block text-dark-500 font-medium mb-2">
                      نام و نام خانوادگی گیرنده
                    </label>
                    <input
                      type="text"
                      id="fullName"
                      className={`w-full rounded-lg border ${
                        errors['address.fullName'] ? 'border-red-300' : 'border-gray-300'
                      } p-3 focus:outline-none focus:border-primary`}
                      value={formData.address.fullName}
                      onChange={(e) => handleInputChange('address', 'fullName', e.target.value)}
                    />
                    {errors['address.fullName'] && (
                      <p className="text-red-500 text-sm mt-1">{errors['address.fullName']}</p>
                    )}
                  </div>
                  
                  <div>
                    <label htmlFor="phone" className="block text-dark-500 font-medium mb-2">
                      شماره تماس
                    </label>
                    <input
                      type="text"
                      id="phone"
                      className={`w-full rounded-lg border ${
                        errors['address.phone'] ? 'border-red-300' : 'border-gray-300'
                      } p-3 focus:outline-none focus:border-primary`}
                      value={formData.address.phone}
                      onChange={(e) => handleInputChange('address', 'phone', e.target.value)}
                    />
                    {errors['address.phone'] && (
                      <p className="text-red-500 text-sm mt-1">{errors['address.phone']}</p>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="city" className="block text-dark-500 font-medium mb-2">
                        شهر
                      </label>
                      <input
                        type="text"
                        id="city"
                        className={`w-full rounded-lg border ${
                          errors['address.city'] ? 'border-red-300' : 'border-gray-300'
                        } p-3 focus:outline-none focus:border-primary`}
                        value={formData.address.city}
                        onChange={(e) => handleInputChange('address', 'city', e.target.value)}
                      />
                      {errors['address.city'] && (
                        <p className="text-red-500 text-sm mt-1">{errors['address.city']}</p>
                      )}
                    </div>
                    
                    <div>
                      <label htmlFor="postalCode" className="block text-dark-500 font-medium mb-2">
                        کد پستی
                      </label>
                      <input
                        type="text"
                        id="postalCode"
                        className={`w-full rounded-lg border ${
                          errors['address.postalCode'] ? 'border-red-300' : 'border-gray-300'
                        } p-3 focus:outline-none focus:border-primary`}
                        value={formData.address.postalCode}
                        onChange={(e) => handleInputChange('address', 'postalCode', e.target.value)}
                      />
                      {errors['address.postalCode'] && (
                        <p className="text-red-500 text-sm mt-1">{errors['address.postalCode']}</p>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <label htmlFor="address" className="block text-dark-500 font-medium mb-2">
                      آدرس دقیق
                    </label>
                    <textarea
                      id="address"
                      rows={3}
                      className={`w-full rounded-lg border ${
                        errors['address.address'] ? 'border-red-300' : 'border-gray-300'
                      } p-3 focus:outline-none focus:border-primary`}
                      value={formData.address.address}
                      onChange={(e) => handleInputChange('address', 'address', e.target.value)}
                    ></textarea>
                    {errors['address.address'] && (
                      <p className="text-red-500 text-sm mt-1">{errors['address.address']}</p>
                    )}
                  </div>
                </div>
              </div>
            )}
            
            {currentStep === 2 && (
              <div>
                <h2 className="text-xl font-bold text-dark-500 mb-6">نحوه ارسال</h2>
                <div className="space-y-4">
                  <div>
                    <div className="text-dark-500 font-medium mb-3">انتخاب روش ارسال</div>
                    <div className="space-y-3">
                      <label className={`block p-4 border rounded-lg cursor-pointer ${
                        formData.delivery.option === 'standard' 
                          ? 'border-primary bg-primary/5' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}>
                        <div className="flex items-center">
                          <input
                            type="radio"
                            name="deliveryOption"
                            className="form-radio text-primary focus:ring-primary"
                            checked={formData.delivery.option === 'standard'}
                            onChange={() => handleInputChange('delivery', 'option', 'standard')}
                          />
                          <div className="mr-3">
                            <div className="font-medium text-dark-500">ارسال استاندارد</div>
                            <div className="text-sm text-dark-300">7-10 روز کاری</div>
                          </div>
                          <div className="mr-auto font-bold text-dark-500">رایگان</div>
                        </div>
                      </label>
                      
                      <label className={`block p-4 border rounded-lg cursor-pointer ${
                        formData.delivery.option === 'express' 
                          ? 'border-primary bg-primary/5' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}>
                        <div className="flex items-center">
                          <input
                            type="radio"
                            name="deliveryOption"
                            className="form-radio text-primary focus:ring-primary"
                            checked={formData.delivery.option === 'express'}
                            onChange={() => handleInputChange('delivery', 'option', 'express')}
                          />
                          <div className="mr-3">
                            <div className="font-medium text-dark-500">ارسال سریع</div>
                            <div className="text-sm text-dark-300">3-5 روز کاری</div>
                          </div>
                          <div className="mr-auto font-bold text-dark-500">
                            {formatNumber(350000)} تومان
                          </div>
                        </div>
                      </label>
                    </div>
                  </div>
                  
                  <div className="mt-6">
                    <label className={`flex p-4 border rounded-lg cursor-pointer ${
                      formData.delivery.insurance 
                        ? 'border-primary bg-primary/5' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}>
                      <div className="flex items-center w-full">
                        <input
                          type="checkbox"
                          className="form-checkbox text-primary focus:ring-primary rounded"
                          checked={formData.delivery.insurance}
                          onChange={(e) => handleInputChange('delivery', 'insurance', e.target.checked)}
                        />
                        <div className="mr-3 flex-1">
                          <div className="font-medium text-dark-500">بیمه مرسوله</div>
                          <div className="text-sm text-dark-300">
                            پوشش کامل ارزش طلای شما در صورت بروز هرگونه مشکل
                          </div>
                        </div>
                        <div className="font-bold text-dark-500">
                          {formatNumber(certificate?.insurance_fee || 0)} تومان
                        </div>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            )}
            
            {currentStep === 3 && (
              <div>
                <h2 className="text-xl font-bold text-dark-500 mb-6">تایید و پرداخت</h2>
                
                <div className="mb-6">
                  <h3 className="font-bold text-dark-500 mb-4">خلاصه سفارش</h3>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex justify-between mb-2">
                      <span className="text-dark-300">گواهی طلا:</span>
                      <span className="font-medium text-dark-500">{certificate?.certificate_number}</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-dark-300">مقدار طلا:</span>
                      <span className="font-medium text-dark-500">{certificate?.gold_amount} گرم</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-dark-300">عیار:</span>
                      <span className="font-medium text-dark-500">{certificate?.purity}</span>
                    </div>
                  </div>
                </div>
                
                <div className="mb-6">
                  <h3 className="font-bold text-dark-500 mb-4">آدرس تحویل</h3>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="font-medium text-dark-500">{formData.address.fullName}</p>
                    <p className="text-dark-300 mt-1">{formData.address.phone}</p>
                    <p className="text-dark-300 mt-1">
                      {formData.address.city} - کد پستی: {formData.address.postalCode}
                    </p>
                    <p className="text-dark-300 mt-1">{formData.address.address}</p>
                  </div>
                </div>
                
                <div className="mb-6">
                  <h3 className="font-bold text-dark-500 mb-4">روش ارسال</h3>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="font-medium text-dark-500">
                      {formData.delivery.option === 'standard' ? 'ارسال استاندارد' : 'ارسال سریع'}
                    </p>
                    <p className="text-dark-300 mt-1">
                      {formData.delivery.option === 'standard' ? '7-10 روز کاری' : '3-5 روز کاری'}
                    </p>
                    {formData.delivery.insurance && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <p className="font-medium text-dark-500">
                          <span className="inline-block bg-green-100 text-green-800 text-xs px-2 py-1 rounded mr-2">
                            فعال
                          </span>
                          بیمه مرسوله
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="mb-6">
                  <h3 className="font-bold text-dark-500 mb-4">روش پرداخت</h3>
                  <div className="space-y-3">
                    <label className={`block p-4 border rounded-lg cursor-pointer ${
                      formData.payment.method === 'wallet' 
                        ? 'border-primary bg-primary/5' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}>
                      <div className="flex items-center">
                        <input
                          type="radio"
                          name="paymentMethod"
                          className="form-radio text-primary focus:ring-primary"
                          checked={formData.payment.method === 'wallet'}
                          onChange={() => handleInputChange('payment', 'method', 'wallet')}
                        />
                        <div className="mr-3">
                          <div className="font-medium text-dark-500">کیف پول</div>
                          <div className="text-sm text-dark-300">پرداخت از موجودی کیف پول شما</div>
                        </div>
                      </div>
                    </label>
                    
                    <label className={`block p-4 border rounded-lg cursor-pointer ${
                      formData.payment.method === 'online' 
                        ? 'border-primary bg-primary/5' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}>
                      <div className="flex items-center">
                        <input
                          type="radio"
                          name="paymentMethod"
                          className="form-radio text-primary focus:ring-primary"
                          checked={formData.payment.method === 'online'}
                          onChange={() => handleInputChange('payment', 'method', 'online')}
                        />
                        <div className="mr-3">
                          <div className="font-medium text-dark-500">پرداخت آنلاین</div>
                          <div className="text-sm text-dark-300">پرداخت با کارت بانکی</div>
                        </div>
                      </div>
                    </label>
                  </div>
                </div>
                
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex">
                  <Info className="text-blue-500 w-5 h-5 ml-3 flex-shrink-0 mt-0.5" />
                  <p className="text-blue-800 text-sm">
                    با تایید نهایی، درخواست تحویل فیزیکی شما ثبت می‌شود و پس از بررسی و تایید، طلای شما آماده ارسال خواهد شد.
                    لطفاً از صحت اطلاعات وارد شده اطمینان حاصل کنید.
                  </p>
                </div>
              </div>
            )}
            
            <div className="flex justify-between mt-8">
              {currentStep > 1 ? (
                <button
                  onClick={handleBack}
                  className="px-6 py-3 bg-gray-100 text-dark-500 rounded-lg hover:bg-gray-200 transition-colors flex items-center"
                >
                  <ChevronRight className="w-5 h-5 ml-1" />
                  مرحله قبل
                </button>
              ) : (
                <div></div>
              )}
              
              {currentStep < 3 ? (
                <button
                  onClick={handleContinue}
                  className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors flex items-center"
                >
                  مرحله بعد
                  <ChevronLeft className="w-5 h-5 mr-1" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className={`px-6 py-3 bg-primary text-white rounded-lg transition-colors ${
                    submitting ? 'opacity-70 cursor-not-allowed' : 'hover:bg-primary/90'
                  }`}
                >
                  {submitting ? (
                    <>
                      <span className="inline-block animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white ml-2"></span>
                      در حال ثبت...
                    </>
                  ) : (
                    'تایید و پرداخت'
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
        
        <div className="md:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-bold text-dark-500 mb-4">خلاصه سفارش</h3>
            
            {certificate && (
              <>
                <div className="flex justify-between mb-6 pb-6 border-b border-gray-100">
                  <div className="flex items-center">
                    <Package className="text-primary w-10 h-10 ml-3" />
                    <div>
                      <p className="font-bold text-dark-500">{certificate.gold_amount} گرم طلا</p>
                      <p className="text-dark-300 text-sm">عیار {certificate.purity}</p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-3 mb-6 pb-6 border-b border-gray-100">
                  <div className="flex justify-between">
                    <span className="text-dark-300">هزینه ارسال:</span>
                    <span className="font-medium text-dark-500">
                      {formData.delivery.option === 'standard' ? 'رایگان' : `${formatNumber(350000)} تومان`}
                    </span>
                  </div>
                  
                  {formData.delivery.insurance && (
                    <div className="flex justify-between">
                      <span className="text-dark-300">بیمه مرسوله:</span>
                      <span className="font-medium text-dark-500">
                        {formatNumber(certificate.insurance_fee)} تومان
                      </span>
                    </div>
                  )}
                </div>
                
                <div className="flex justify-between font-bold">
                  <span className="text-dark-500">مجموع پرداختی:</span>
                  <span className="text-primary">
                    {formatNumber(
                      (formData.delivery.option === 'express' ? 350000 : 0) +
                      (formData.delivery.insurance ? certificate.insurance_fee : 0)
                    )} تومان
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 