"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSupabase } from "../../../../../../hooks/useSupabase";
import { ArrowLeft, Loader2, Upload, Check, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import Navbar from "../../../../../../components/Navbar";
import Sidebar from "../../../../../../components/Sidebar";

// Bank account type
type BankAccount = {
  id: string;
  bank_name: string;
  account_number: string;
  sheba: string;
  is_default: boolean;
};

// User document type
type UserDocument = {
  id: string;
  title: string;
  type: string;
  url: string;
  uploaded_at: string;
  status: "pending" | "verified" | "rejected";
};

export default function ProfileAdditionalInfo() {
  const router = useRouter();
  const { supabase } = useSupabase();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // User additional info
  const [additionalInfo, setAdditionalInfo] = useState({
    education: "",
    job_title: "",
    company: "",
    birthdate: "",
    emergency_contact: "",
    gender: "not_specified"
  });
  
  // Bank accounts
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [newBankAccount, setNewBankAccount] = useState<Omit<BankAccount, "id" | "is_default">>({
    bank_name: "",
    account_number: "",
    sheba: ""
  });
  const [showAddBankForm, setShowAddBankForm] = useState(false);
  
  // Documents
  const [documents, setDocuments] = useState<UserDocument[]>([]);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  
  // Bank options
  const bankOptions = [
    { value: "mellat", label: "بانک ملت" },
    { value: "melli", label: "بانک ملی" },
    { value: "saman", label: "بانک سامان" },
    { value: "pasargad", label: "بانک پاسارگاد" },
    { value: "keshavarzi", label: "بانک کشاورزی" },
    { value: "saderat", label: "بانک صادرات" },
    { value: "ayandeh", label: "بانک آینده" },
    { value: "tejarat", label: "بانک تجارت" }
  ];
  
  // Load user additional info
  useEffect(() => {
    async function loadUserInfo() {
      try {
        setIsLoading(true);
        
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          router.push('/account/login');
          return;
        }
        
        // Load user additional info
        const { data: additionalData, error: additionalError } = await supabase
          .from('user_additional_info')
          .select('*')
          .eq('user_id', session.user.id)
          .single();
          
        if (additionalData) {
          setAdditionalInfo({
            education: additionalData.education || "",
            job_title: additionalData.job_title || "",
            company: additionalData.company || "",
            birthdate: additionalData.birthdate || "",
            emergency_contact: additionalData.emergency_contact || "",
            gender: additionalData.gender || "not_specified"
          });
        }
        
        // Load bank accounts
        const { data: bankData } = await supabase
          .from('bank_accounts')
          .select('*')
          .eq('user_id', session.user.id)
          .order('is_default', { ascending: false });
          
        if (bankData) {
          setBankAccounts(bankData);
        }
        
        // Load documents
        const { data: documentData } = await supabase
          .from('user_documents')
          .select('*')
          .eq('user_id', session.user.id)
          .order('uploaded_at', { ascending: false });
          
        if (documentData) {
          setDocuments(documentData);
        }
      } catch (err) {
        console.error('Error loading user info:', err);
        setError('خطا در بارگذاری اطلاعات');
      } finally {
        setIsLoading(false);
      }
    }
    
    loadUserInfo();
  }, [supabase, router]);
  
  // Handle input change for additional info
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setAdditionalInfo(prev => ({ ...prev, [name]: value }));
  };
  
  // Handle input change for new bank account
  const handleBankInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setNewBankAccount(prev => ({ ...prev, [name]: value }));
  };
  
  // Handle save additional info
  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setSuccess(null);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push('/account/login');
        return;
      }
      
      const { error } = await supabase
        .from('user_additional_info')
        .upsert({
          user_id: session.user.id,
          education: additionalInfo.education,
          job_title: additionalInfo.job_title,
          company: additionalInfo.company,
          birthdate: additionalInfo.birthdate,
          emergency_contact: additionalInfo.emergency_contact,
          gender: additionalInfo.gender,
          updated_at: new Date().toISOString()
        });
      
      if (error) throw error;
      
      setSuccess('اطلاعات تکمیلی با موفقیت بروزرسانی شد');
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      console.error('Error updating info:', err);
      setError('خطا در بروزرسانی اطلاعات تکمیلی');
    } finally {
      setIsSaving(false);
    }
  };
  
  // Handle add bank account
  const handleAddBankAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push('/account/login');
        return;
      }
      
      // Validate SHEBA format
      if (newBankAccount.sheba.length !== 24) {
        throw new Error('شماره شبا باید 24 رقم باشد');
      }
      
      // Set as default if first account
      const isDefault = bankAccounts.length === 0;
      
      const { data, error } = await supabase
        .from('bank_accounts')
        .insert({
          user_id: session.user.id,
          bank_name: newBankAccount.bank_name,
          account_number: newBankAccount.account_number,
          sheba: newBankAccount.sheba,
          is_default: isDefault,
          created_at: new Date().toISOString()
        })
        .select();
      
      if (error) throw error;
      
      // Update local state
      if (data) {
        setBankAccounts([...bankAccounts, data[0]]);
        
        // Reset form
        setNewBankAccount({
          bank_name: "",
          account_number: "",
          sheba: ""
        });
        setShowAddBankForm(false);
      }
    } catch (err: any) {
      console.error('Error adding bank account:', err);
      setError(err.message || 'خطا در افزودن حساب بانکی');
    } finally {
      setIsSaving(false);
    }
  };
  
  // Handle set default bank account
  const handleSetDefaultBank = async (id: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push('/account/login');
        return;
      }
      
      // Update all accounts to non-default
      await supabase
        .from('bank_accounts')
        .update({ is_default: false })
        .eq('user_id', session.user.id);
      
      // Set selected account as default
      const { error } = await supabase
        .from('bank_accounts')
        .update({ is_default: true })
        .eq('id', id);
      
      if (error) throw error;
      
      // Update local state
      setBankAccounts(bankAccounts.map(account => ({
        ...account,
        is_default: account.id === id
      })));
    } catch (err) {
      console.error('Error setting default account:', err);
      setError('خطا در تنظیم حساب پیش‌فرض');
    }
  };
  
  // Handle delete bank account
  const handleDeleteBank = async (id: string) => {
    try {
      // Check if it's the default account
      const isDefault = bankAccounts.find(account => account.id === id)?.is_default;
      
      if (isDefault && bankAccounts.length > 1) {
        setError('ابتدا یک حساب دیگر را به عنوان پیش‌فرض تنظیم کنید');
        return;
      }
      
      const { error } = await supabase
        .from('bank_accounts')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      // Update local state
      setBankAccounts(bankAccounts.filter(account => account.id !== id));
    } catch (err) {
      console.error('Error deleting account:', err);
      setError('خطا در حذف حساب بانکی');
    }
  };
  
  // Handle document upload
  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    if (!e.target.files || e.target.files.length === 0) {
      return;
    }
    
    const file = e.target.files[0];
    const fileExt = file.name.split('.').pop();
    
    // Validate file type
    const validTypes = ['jpg', 'jpeg', 'png', 'pdf'];
    if (!validTypes.includes(fileExt?.toLowerCase() || '')) {
      setError('فرمت فایل باید یکی از موارد JPG، PNG یا PDF باشد');
      return;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('حجم فایل نباید بیشتر از 5 مگابایت باشد');
      return;
    }
    
    setUploadingDocument(true);
    setError(null);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push('/account/login');
        return;
      }
      
      // Upload to storage
      const fileName = `${session.user.id}-${type}-${Date.now()}.${fileExt}`;
      const { data: fileData, error: uploadError } = await supabase.storage
        .from('user_documents')
        .upload(fileName, file);
      
      if (uploadError) throw uploadError;
      
      // Get public URL
      const { data: urlData } = await supabase.storage
        .from('user_documents')
        .getPublicUrl(fileName);
      
      // Add document record
      const documentTitle = type === 'national_card' ? 'تصویر کارت ملی' :
                           type === 'birth_certificate' ? 'تصویر شناسنامه' : 'مدرک شناسایی';
      
      const { data, error } = await supabase
        .from('user_documents')
        .insert({
          user_id: session.user.id,
          title: documentTitle,
          type: type,
          url: urlData.publicUrl,
          status: 'pending',
          uploaded_at: new Date().toISOString()
        })
        .select();
      
      if (error) throw error;
      
      // Update local state
      if (data) {
        setDocuments([data[0], ...documents]);
      }
      
      setSuccess('مدرک با موفقیت بارگذاری شد و در حال بررسی است');
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      console.error('Error uploading document:', err);
      setError('خطا در بارگذاری مدرک');
    } finally {
      setUploadingDocument(false);
    }
  };
  
  // Get document status info
  const getDocumentStatusInfo = (status: string) => {
    switch (status) {
      case 'verified':
        return { text: 'تایید شده', color: 'text-green-600 bg-green-50' };
      case 'pending':
        return { text: 'در حال بررسی', color: 'text-amber-600 bg-amber-50' };
      case 'rejected':
        return { text: 'رد شده', color: 'text-red-600 bg-red-50' };
      default:
        return { text: 'نامشخص', color: 'text-gray-600 bg-gray-50' };
    }
  };
  
  // Format date for display
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR').format(date);
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-dark-500">اطلاعات تکمیلی</h1>
              <Link href="/customer/profile/edit" className="text-primary flex items-center hover:underline">
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به پروفایل
              </Link>
            </div>
            
            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-8">
                {error && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-lg">
                    {error}
                  </div>
                )}
                
                {success && (
                  <div className="bg-green-50 text-green-600 p-4 rounded-lg flex items-center">
                    <Check className="h-5 w-5 ml-2" />
                    {success}
                  </div>
                )}
                
                {/* Personal Additional Information */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <h2 className="text-lg font-bold text-dark-500 mb-4">اطلاعات تکمیلی</h2>
                  
                  <form onSubmit={handleSaveInfo} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Education */}
                      <div>
                        <label htmlFor="education" className="block text-dark-500 mb-2">
                          تحصیلات
                        </label>
                        <input
                          id="education"
                          name="education"
                          type="text"
                          value={additionalInfo.education}
                          onChange={handleInputChange}
                          placeholder="مدرک و رشته تحصیلی"
                          className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                        />
                      </div>
                      
                      {/* Job Title */}
                      <div>
                        <label htmlFor="job_title" className="block text-dark-500 mb-2">
                          عنوان شغلی
                        </label>
                        <input
                          id="job_title"
                          name="job_title"
                          type="text"
                          value={additionalInfo.job_title}
                          onChange={handleInputChange}
                          placeholder="عنوان شغلی شما"
                          className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                        />
                      </div>
                      
                      {/* Company */}
                      <div>
                        <label htmlFor="company" className="block text-dark-500 mb-2">
                          سازمان / شرکت
                        </label>
                        <input
                          id="company"
                          name="company"
                          type="text"
                          value={additionalInfo.company}
                          onChange={handleInputChange}
                          placeholder="نام محل کار"
                          className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                        />
                      </div>
                      
                      {/* Birthdate */}
                      <div>
                        <label htmlFor="birthdate" className="block text-dark-500 mb-2">
                          تاریخ تولد
                        </label>
                        <input
                          id="birthdate"
                          name="birthdate"
                          type="date"
                          value={additionalInfo.birthdate}
                          onChange={handleInputChange}
                          className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                        />
                      </div>
                      
                      {/* Emergency Contact */}
                      <div>
                        <label htmlFor="emergency_contact" className="block text-dark-500 mb-2">
                          شماره تماس اضطراری
                        </label>
                        <input
                          id="emergency_contact"
                          name="emergency_contact"
                          type="tel"
                          value={additionalInfo.emergency_contact}
                          onChange={handleInputChange}
                          placeholder="شماره تماس شخص مورد اعتماد"
                          className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                        />
                      </div>
                      
                      {/* Gender */}
                      <div>
                        <label htmlFor="gender" className="block text-dark-500 mb-2">
                          جنسیت
                        </label>
                        <select
                          id="gender"
                          name="gender"
                          value={additionalInfo.gender}
                          onChange={handleInputChange}
                          className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none text-dark-400"
                        >
                          <option value="not_specified">ترجیح می‌دهم نگویم</option>
                          <option value="male">مرد</option>
                          <option value="female">زن</option>
                        </select>
                      </div>
                    </div>
                    
                    <div className="flex justify-end pt-4">
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="bg-primary text-white rounded-xl py-3 px-6 flex items-center"
                      >
                        {isSaving ? (
                          <>
                            <Loader2 className="h-5 w-5 ml-2 animate-spin" />
                            در حال ذخیره...
                          </>
                        ) : (
                          "ذخیره اطلاعات"
                        )}
                      </button>
                    </div>
                  </form>
                </div>
                
                {/* Bank Accounts */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <h2 className="text-lg font-bold text-dark-500 mb-4">حساب‌های بانکی</h2>
                  
                  {bankAccounts.length > 0 ? (
                    <div className="mb-6">
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[650px]">
                          <thead>
                            <tr className="border-b border-gray-200">
                              <th className="py-3 px-4 text-right text-dark-300 font-medium">بانک</th>
                              <th className="py-3 px-4 text-right text-dark-300 font-medium">شماره حساب</th>
                              <th className="py-3 px-4 text-right text-dark-300 font-medium">شماره شبا</th>
                              <th className="py-3 px-4 text-right text-dark-300 font-medium">پیش‌فرض</th>
                              <th className="py-3 px-4 text-right text-dark-300 font-medium">عملیات</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bankAccounts.map((account) => (
                              <tr key={account.id} className="border-b border-gray-100 hover:bg-gray-50">
                                <td className="py-4 px-4">
                                  {bankOptions.find(b => b.value === account.bank_name)?.label || account.bank_name}
                                </td>
                                <td className="py-4 px-4 font-mono">
                                  {account.account_number}
                                </td>
                                <td className="py-4 px-4 font-mono">
                                  IR{account.sheba}
                                </td>
                                <td className="py-4 px-4">
                                  {account.is_default ? (
                                    <span className="px-3 py-1 rounded-full text-xs bg-green-50 text-green-600">
                                      پیش‌فرض
                                    </span>
                                  ) : (
                                    <button
                                      onClick={() => handleSetDefaultBank(account.id)}
                                      className="text-primary hover:underline text-xs"
                                    >
                                      تنظیم به عنوان پیش‌فرض
                                    </button>
                                  )}
                                </td>
                                <td className="py-4 px-4">
                                  <button
                                    onClick={() => handleDeleteBank(account.id)}
                                    className="text-red-500 hover:text-red-700"
                                    disabled={account.is_default && bankAccounts.length > 1}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
                      <p className="text-amber-700">
                        هنوز حساب بانکی ثبت نکرده‌اید. برای برداشت وجه از کیف پول، نیاز به ثبت حساب بانکی دارید.
                      </p>
                    </div>
                  )}
                  
                  {showAddBankForm ? (
                    <form onSubmit={handleAddBankAccount} className="border border-gray-200 rounded-xl p-4">
                      <h3 className="font-medium mb-4">افزودن حساب بانکی جدید</h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <label htmlFor="bank_name" className="block text-dark-500 mb-2 text-sm">
                            نام بانک
                          </label>
                          <select
                            id="bank_name"
                            name="bank_name"
                            value={newBankAccount.bank_name}
                            onChange={handleBankInputChange}
                            className="bg-white w-full border border-gray-300 rounded-xl h-10 px-3 focus:outline-none text-dark-400 text-sm"
                            required
                          >
                            <option value="">انتخاب کنید</option>
                            {bankOptions.map(bank => (
                              <option key={bank.value} value={bank.value}>
                                {bank.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        
                        <div>
                          <label htmlFor="account_number" className="block text-dark-500 mb-2 text-sm">
                            شماره حساب
                          </label>
                          <input
                            id="account_number"
                            name="account_number"
                            type="text"
                            value={newBankAccount.account_number}
                            onChange={handleBankInputChange}
                            className="bg-white w-full border border-gray-300 rounded-xl h-10 px-3 focus:outline-none text-dark-400 text-sm"
                            required
                          />
                        </div>
                        
                        <div className="md:col-span-2">
                          <label htmlFor="sheba" className="block text-dark-500 mb-2 text-sm">
                            شماره شبا (بدون IR)
                          </label>
                          <input
                            id="sheba"
                            name="sheba"
                            type="text"
                            value={newBankAccount.sheba}
                            onChange={handleBankInputChange}
                            className="bg-white w-full border border-gray-300 rounded-xl h-10 px-3 focus:outline-none text-dark-400 text-sm"
                            placeholder="24 رقم بدون IR"
                            maxLength={24}
                            required
                          />
                          <p className="text-xs text-dark-300 mt-1">
                            مثال: 123456789012345678901234
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex justify-end space-x-2 space-x-reverse">
                        <button
                          type="button"
                          onClick={() => setShowAddBankForm(false)}
                          className="border border-gray-300 text-dark-400 rounded-lg px-4 py-2 text-sm"
                        >
                          انصراف
                        </button>
                        <button
                          type="submit"
                          disabled={isSaving}
                          className="bg-primary text-white rounded-lg px-4 py-2 text-sm flex items-center"
                        >
                          {isSaving ? (
                            <>
                              <Loader2 className="h-4 w-4 ml-1 animate-spin" />
                              در حال ثبت...
                            </>
                          ) : (
                            "ثبت حساب"
                          )}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      onClick={() => setShowAddBankForm(true)}
                      className="flex items-center text-primary hover:underline"
                    >
                      <Plus className="h-4 w-4 ml-1" />
                      افزودن حساب بانکی
                    </button>
                  )}
                </div>
                
                {/* Documents */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <h2 className="text-lg font-bold text-dark-500 mb-4">مدارک هویتی</h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div className="border border-dashed border-gray-300 rounded-xl p-4 text-center">
                      <h3 className="font-medium mb-2">تصویر کارت ملی</h3>
                      <p className="text-dark-300 text-sm mb-4">فرمت‌های مجاز: JPG، PNG، PDF (حداکثر 5 مگابایت)</p>
                      
                      <div className="relative">
                        <input
                          type="file"
                          id="national_card"
                          accept=".jpg,.jpeg,.png,.pdf"
                          onChange={(e) => handleDocumentUpload(e, 'national_card')}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                        <button
                          type="button"
                          className="bg-white border border-primary text-primary rounded-lg px-4 py-2 w-full flex items-center justify-center"
                          disabled={uploadingDocument}
                        >
                          {uploadingDocument ? (
                            <>
                              <Loader2 className="h-4 w-4 ml-2 animate-spin" />
                              در حال بارگذاری...
                            </>
                          ) : (
                            <>
                              <Upload className="h-4 w-4 ml-2" />
                              بارگذاری تصویر
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                    
                    <div className="border border-dashed border-gray-300 rounded-xl p-4 text-center">
                      <h3 className="font-medium mb-2">تصویر شناسنامه</h3>
                      <p className="text-dark-300 text-sm mb-4">فرمت‌های مجاز: JPG، PNG، PDF (حداکثر 5 مگابایت)</p>
                      
                      <div className="relative">
                        <input
                          type="file"
                          id="birth_certificate"
                          accept=".jpg,.jpeg,.png,.pdf"
                          onChange={(e) => handleDocumentUpload(e, 'birth_certificate')}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                        <button
                          type="button"
                          className="bg-white border border-primary text-primary rounded-lg px-4 py-2 w-full flex items-center justify-center"
                          disabled={uploadingDocument}
                        >
                          {uploadingDocument ? (
                            <>
                              <Loader2 className="h-4 w-4 ml-2 animate-spin" />
                              در حال بارگذاری...
                            </>
                          ) : (
                            <>
                              <Upload className="h-4 w-4 ml-2" />
                              بارگذاری تصویر
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                  
                  {/* Document History */}
                  {documents.length > 0 && (
                    <div>
                      <h3 className="font-medium mb-3">مدارک بارگذاری شده</h3>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[500px]">
                          <thead>
                            <tr className="border-b border-gray-200">
                              <th className="py-3 px-4 text-right text-dark-300 font-medium">عنوان</th>
                              <th className="py-3 px-4 text-right text-dark-300 font-medium">تاریخ بارگذاری</th>
                              <th className="py-3 px-4 text-right text-dark-300 font-medium">وضعیت</th>
                              <th className="py-3 px-4 text-right text-dark-300 font-medium">نمایش</th>
                            </tr>
                          </thead>
                          <tbody>
                            {documents.map((doc) => {
                              const statusInfo = getDocumentStatusInfo(doc.status);
                              
                              return (
                                <tr key={doc.id} className="border-b border-gray-100 hover:bg-gray-50">
                                  <td className="py-3 px-4">
                                    {doc.title}
                                  </td>
                                  <td className="py-3 px-4">
                                    {formatDate(doc.uploaded_at)}
                                  </td>
                                  <td className="py-3 px-4">
                                    <span className={`px-3 py-1 rounded-full text-xs ${statusInfo.color}`}>
                                      {statusInfo.text}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4">
                                    <a 
                                      href={doc.url} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="text-primary hover:underline"
                                    >
                                      مشاهده
                                    </a>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
