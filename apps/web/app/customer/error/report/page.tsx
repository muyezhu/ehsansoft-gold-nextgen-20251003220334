"use client";

import { useState } from "react";
import Navbar from "../../../../components/Navbar";
import Sidebar from "../../../../components/Sidebar";
import { useSupabase } from "../../../../hooks/useSupabase";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle, Upload, X, Loader2, Camera, ArrowLeft } from "lucide-react";
import Link from "next/link";
import Image from 'next/image'; // Added import

// Error types for selection
const errorTypes = [
  { id: "technical", label: "مشکل فنی" },
  { id: "account", label: "مشکل حساب کاربری" },
  { id: "payment", label: "مشکل پرداخت" },
  { id: "order", label: "مشکل در سفارش" },
  { id: "delivery", label: "مشکل در تحویل" },
  { id: "other", label: "سایر موارد" }
];

export default function ErrorReportPage() {
  const { supabase } = useSupabase();
  const router = useRouter();
  
  // Form state
  const [errorType, setErrorType] = useState<string>("");
  const [errorDescription, setErrorDescription] = useState<string>("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [attachmentUrls, setAttachmentUrls] = useState<string[]>([]);
  const [contactMethod, setContactMethod] = useState<string>("email");
  
  // UI state
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  
  // Upload image preview handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      // Limit to 3 files
      if (attachments.length + e.target.files.length > 3) {
        setError("حداکثر ۳ فایل می‌توانید آپلود کنید");
        return;
      }
      
      const newFiles = Array.from(e.target.files);
      setAttachments([...attachments, ...newFiles]);
      
      // Create object URLs for preview
      const newUrls = newFiles.map(file => URL.createObjectURL(file));
      setAttachmentUrls([...attachmentUrls, ...newUrls]);
    }
  };
  
  // Remove attachment
  const removeAttachment = (index: number) => {
    setAttachments(attachments.filter((_, i) => i !== index));
    
    // Revoke object URL to avoid memory leaks
    URL.revokeObjectURL(attachmentUrls[index]);
    setAttachmentUrls(attachmentUrls.filter((_, i) => i !== index));
  };
  
  // Form submit handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    
    try {
      // Validation
      if (!errorType) {
        throw new Error("لطفا نوع مشکل را انتخاب کنید");
      }
      
      if (!errorDescription || errorDescription.length < 10) {
        throw new Error("لطفا توضیحی درباره مشکل بنویسید (حداقل ۱۰ کاراکتر)");
      }
      
      // Check if user is authenticated
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push('/account/login');
        return;
      }
      
      // Upload attachments if any
      const uploadedUrls: string[] = [];
      
      if (attachments.length > 0) {
        for (const file of attachments) {
          const fileNameParts = file.name.split('.');
          const fileExt = fileNameParts.length > 1 ? fileNameParts.pop() as string : 'jpg';
          const filePath = `error-reports/${session.user.id}/${Date.now()}.${fileExt}`;
          
          const { error: uploadError, data } = await supabase.storage
            .from('attachments')
            .upload(filePath, file);
            
          if (uploadError) throw uploadError;
          
          if (data) {
            const { data: urlData } = supabase.storage
              .from('attachments')
              .getPublicUrl(filePath);
              
            uploadedUrls.push(urlData.publicUrl);
          }
        }
      }
      
      // Save error report to database
      const { error: insertError } = await supabase
        .from('error_reports')
        .insert({
          user_id: session.user.id,
          error_type: errorType,
          description: errorDescription,
          attachments: uploadedUrls,
          contact_method: contactMethod,
          status: 'pending',
          created_at: new Date().toISOString()
        });
        
      if (insertError) throw insertError;
      
      // Show success message
      setSuccess(true);
      
      // Reset form
      setErrorType("");
      setErrorDescription("");
      setAttachments([]);
      setAttachmentUrls([]);
      
      // Redirect after 3 seconds
      setTimeout(() => {
        router.push('/dashboard');
      }, 3000);
      
    } catch (err: any) {
      console.error('Error submitting report:', err);
      setError(err.message || 'خطا در ثبت گزارش. لطفا مجددا تلاش کنید.');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-dark-500">گزارش خطا و مشکل</h1>
              <Link href="/dashboard" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به داشبورد
              </Link>
            </div>
            
            {success ? (
              <div className="bg-white rounded-2xl shadow-sm p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8 text-green-500" />
                </div>
                <h2 className="text-xl font-bold text-dark-500 mb-2">گزارش شما با موفقیت ثبت شد</h2>
                <p className="text-dark-300 mb-6">
                  کارشناسان ما در اسرع وقت گزارش شما را بررسی خواهند کرد و با شما تماس خواهند گرفت.
                </p>
                <div className="mt-6">
                  <Link href="/dashboard" className="bg-primary text-white rounded-xl px-6 py-3">
                    بازگشت به داشبورد
                  </Link>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
                <p className="text-dark-300 mb-8">
                  از طریق این فرم می‌توانید مشکلات یا خطاهایی که در سایت مشاهده می‌کنید را گزارش دهید. 
                  تیم پشتیبانی ما در اسرع وقت به گزارش شما رسیدگی خواهد کرد.
                </p>
                
                {error && (
                  <div className="bg-red-100 border border-red-300 rounded-xl p-4 mb-6 flex items-center">
                    <AlertCircle className="text-red-500 w-5 h-5 ml-3 flex-shrink-0" />
                    <p className="text-red-600 text-sm">{error}</p>
                  </div>
                )}
                
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Error Type */}
                  <div>
                    <label htmlFor="errorType" className="block text-dark-500 mb-2 font-medium">
                      نوع مشکل <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="errorType"
                      className="w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                      value={errorType}
                      onChange={(e) => setErrorType(e.target.value)}
                      required
                    >
                      <option value="" disabled>انتخاب کنید</option>
                      {errorTypes.map((type) => (
                        <option key={type.id} value={type.id}>{type.label}</option>
                      ))}
                    </select>
                  </div>
                  
                  {/* Error Description */}
                  <div>
                    <label htmlFor="errorDescription" className="block text-dark-500 mb-2 font-medium">
                      توضیحات <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="errorDescription"
                      className="w-full border border-gray-300 rounded-xl p-4 h-32 focus:outline-none resize-none"
                      placeholder="لطفا مشکل خود را با جزئیات کامل شرح دهید..."
                      value={errorDescription}
                      onChange={(e) => setErrorDescription(e.target.value)}
                      required
                      minLength={10}
                    />
                    <p className="text-xs text-dark-300 mt-1">
                      لطفا مراحلی که طی کرده‌اید و منجر به بروز خطا شده است را ذکر کنید
                    </p>
                  </div>
                  
                  {/* Attachments */}
                  <div>
                    <label className="block text-dark-500 mb-2 font-medium">
                      پیوست تصویر (اختیاری)
                    </label>
                    
                    <div className="flex flex-wrap gap-3 mb-3">
                      {attachmentUrls.map((url, index) => (
                        <div key={index} className="relative w-24 h-24 border rounded-lg overflow-hidden">
                          <Image
                            src={url}
                            alt={`Attachment ${index+1}`}
                            fill
                            style={{ objectFit: 'cover' }} // Equivalent to object-cover
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" // Optional: for performance
                          />
                          <button
                            type="button"
                            onClick={() => removeAttachment(index)}
                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      
                      {attachments.length < 3 && (
                        <label className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50">
                          <Camera className="w-6 h-6 text-gray-400 mb-1" />
                          <span className="text-xs text-dark-300">افزودن تصویر</span>
                          <input 
                            type="file" 
                            className="hidden" 
                            accept="image/*" 
                            onChange={handleFileChange} 
                            multiple={attachments.length < 2}
                          />
                        </label>
                      )}
                    </div>
                    
                    <p className="text-xs text-dark-300">
                      می‌توانید حداکثر ۳ تصویر اضافه کنید. تصاویر کمک می‌کنند تا مشکل بهتر درک شود.
                    </p>
                  </div>
                  
                  {/* Contact Method */}
                  <div>
                    <label className="block text-dark-500 mb-2 font-medium">
                      روش پاسخگویی
                    </label>
                    <div className="flex flex-wrap gap-4">
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="contactMethod"
                          value="email"
                          checked={contactMethod === "email"}
                          onChange={() => setContactMethod("email")}
                          className="ml-2"
                        />
                        <span>ایمیل</span>
                      </label>
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="contactMethod"
                          value="sms"
                          checked={contactMethod === "sms"}
                          onChange={() => setContactMethod("sms")}
                          className="ml-2"
                        />
                        <span>پیامک</span>
                      </label>
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="contactMethod"
                          value="call"
                          checked={contactMethod === "call"}
                          onChange={() => setContactMethod("call")}
                          className="ml-2"
                        />
                        <span>تماس تلفنی</span>
                      </label>
                    </div>
                  </div>
                  
                  {/* Submit Button */}
                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="bg-primary text-white rounded-xl py-3 px-8 flex items-center justify-center disabled:bg-gray-400"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin ml-2" />
                          در حال ارسال...
                        </>
                      ) : (
                        "ثبت گزارش"
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}
            
            {/* Help Section */}
            <div className="mt-6 bg-primary/5 rounded-2xl p-6 border border-primary/20">
              <h3 className="text-lg font-bold text-dark-500 mb-4">راهنمای گزارش خطا</h3>
              <ul className="space-y-2 text-dark-400">
                <li className="flex items-start">
                  <span className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs ml-2 mt-0.5">1</span>
                  <span>نوع مشکل را مشخص کنید تا به کارشناس مربوطه ارجاع داده شود.</span>
                </li>
                <li className="flex items-start">
                  <span className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs ml-2 mt-0.5">2</span>
                  <span>جزئیات مشکل را با دقت شرح دهید. لطفاً ذکر کنید دقیقاً چه کاری انجام می‌دادید که با مشکل مواجه شدید.</span>
                </li>
                <li className="flex items-start">
                  <span className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs ml-2 mt-0.5">3</span>
                  <span>در صورت امکان، تصویری از خطا یا مشکل را ضمیمه کنید تا به رفع سریع‌تر آن کمک کند.</span>
                </li>
                <li className="flex items-start">
                  <span className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs ml-2 mt-0.5">4</span>
                  <span>روش دلخواه برای پاسخگویی را انتخاب کنید. کارشناسان ما از همان طریق با شما تماس خواهند گرفت.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
