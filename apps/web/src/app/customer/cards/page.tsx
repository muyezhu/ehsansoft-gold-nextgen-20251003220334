"use client";

import { useState, useEffect } from "react";
import { Plus, CreditCard, Trash2, AlertCircle, CheckCircle, Loader2, Check } from "lucide-react";
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/Sidebar";
import { useAuth } from "../../../hooks/useAuth";
import axios from "axios";
import { API_BASE_URL } from "../../../lib/constants";

interface BankCard {
  id: string;
  user_id: string;
  card_number: string;
  bank_name: string;
  card_holder: string;
  sheba: string;
  is_default: boolean;
  created_at: string;
}

export default function PaymentMethodsPage() {
  const { user, isLoading: authLoading, getToken } = useAuth();
  const [cards, setCards] = useState<BankCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  
  // Form state
  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [bankName, setBankName] = useState("");
  const [sheba, setSheba] = useState("");
  
  // Banks list
  const banks = [
    "ملت",
    "ملی",
    "صادرات",
    "تجارت",
    "سپه",
    "کشاورزی",
    "مسکن",
    "پارسیان",
    "سامان",
    "پاسارگاد",
    "اقتصاد نوین",
    "سینا",
    "آینده",
    "دی",
    "شهر",
    "رفاه",
    "انصار",
  ];
  
  useEffect(() => {
    if (!authLoading && user) {
      fetchCards();
    }
  }, [user, authLoading]);
  
  const fetchCards = async () => {
    try {
      setLoading(true);
      
      if (!user) {
        setError("برای مشاهده کارت‌های بانکی ابتدا وارد شوید");
        setLoading(false);
        return;
      }
      
      // Get auth token
      const token = await getToken();
      
      // Fetch cards from API
      const response = await axios.get(`${API_BASE_URL}/user/payment-methods`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      setCards(response.data as BankCard[]);
      setError(null);
    } catch (err: any) {
      console.error("Error fetching cards:", err);
      setError("خطا در دریافت اطلاعات کارت‌های بانکی");
    } finally {
      setLoading(false);
    }
  };
  
  const validateCardNumber = (number: string) => {
    // Remove spaces and dashes
    const cleaned = number.replace(/[\s-]/g, "");
    // Check length (16 digits)
    if (cleaned.length !== 16 || !/^\d+$/.test(cleaned)) {
      return false;
    }
    return true;
  };
  
  const validateSheba = (shebaNumber: string) => {
    // Remove IR prefix and spaces
    const cleaned = shebaNumber.replace(/^IR|[\s]/g, "");
    // Check length (24 digits)
    if (cleaned.length !== 24 || !/^\d+$/.test(cleaned)) {
      return false;
    }
    return true;
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    // Validate inputs
    if (!validateCardNumber(cardNumber)) {
      setError("شماره کارت باید ۱۶ رقم باشد");
      return;
    }
    
    if (sheba && !validateSheba(sheba)) {
      setError("شماره شبا باید ۲۴ رقم باشد (بدون IR)");
      return;
    }
    
    try {
      setIsSubmitting(true);
      
      if (!user) {
        throw new Error("لطفا ابتدا وارد شوید");
      }
      
      // Format card number and SHEBA
      const formattedCardNumber = cardNumber.replace(/[\s-]/g, "")
        .replace(/(\d{4})/g, "$1-")
        .replace(/-$/, "");
      
      const formattedSheba = sheba ? `IR${sheba.replace(/[\s]/g, "")}` : null;
      
      // Get auth token
      const token = await getToken();
      
      // Add card via API
      await axios.post(
        `${API_BASE_URL}/user/payment-methods`, 
        {
          card_number: formattedCardNumber,
          bank_name: bankName,
          card_holder: cardHolder,
          sheba: formattedSheba,
          is_default: cards.length === 0 // First card is default
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      // Success notification
      setSuccess("کارت بانکی با موفقیت ثبت شد");
      
      // Reset form
      setCardNumber("");
      setCardHolder("");
      setBankName("");
      setSheba("");
      setShowAddForm(false);
      
      // Refresh cards
      fetchCards();
      
    } catch (err: any) {
      console.error("Error adding card:", err);
      if (err.response?.data?.detail) {
        setError(err.response.data.detail);
      } else {
        setError(err.message || "خطا در ثبت کارت بانکی");
      }
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleSetDefault = async (cardId: string) => {
    try {
      if (!user) {
        throw new Error("لطفا ابتدا وارد شوید");
      }
      
      setLoading(true);
      
      // Get auth token
      const token = await getToken();
      
      // Update card via API
      await axios.patch(
        `${API_BASE_URL}/user/payment-methods/${cardId}/default`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      
      setSuccess("کارت بانکی پیش‌فرض با موفقیت تغییر کرد");
      
      // Refresh cards
      fetchCards();
    } catch (err: any) {
      console.error("Error setting default card:", err);
      setError(err.message || "خطا در تغییر کارت بانکی پیش‌فرض");
    } finally {
      setLoading(false);
    }
  };
  
  const handleDelete = async (cardId: string) => {
    // Confirm deletion
    if (!confirm("آیا از حذف این کارت بانکی اطمینان دارید؟")) {
      return;
    }
    
    try {
      if (!user) {
        throw new Error("لطفا ابتدا وارد شوید");
      }
      
      setLoading(true);
      
      // Get auth token
      const token = await getToken();
      
      // Delete card via API
      await axios.delete(`${API_BASE_URL}/user/payment-methods/${cardId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      setSuccess("کارت بانکی با موفقیت حذف شد");
      
      // Refresh cards
      fetchCards();
    } catch (err: any) {
      console.error("Error deleting card:", err);
      setError(err.message || "خطا در حذف کارت بانکی");
    } finally {
      setLoading(false);
    }
  };
  
  const formatCardNumber = (number: string) => {
    return number.replace(/-/g, " ");
  };
  
  const getBankCardColor = (bankName: string) => {
    const bankColors: {[key: string]: string} = {
      "ملت": "bg-blue-600",
      "ملی": "bg-green-600",
      "صادرات": "bg-red-600",
      "تجارت": "bg-purple-600",
      "سپه": "bg-yellow-600",
      "کشاورزی": "bg-green-700",
      "مسکن": "bg-red-700",
      "پارسیان": "bg-cyan-600",
      "سامان": "bg-blue-500",
      "پاسارگاد": "bg-yellow-500",
    };
    
    return bankColors[bankName] || "bg-gray-600";
  };
  
  return (
    <>
      <div className="flex flex-col min-h-screen bg-gray-100">
        <Navbar />
        
        <div className="flex flex-1">
          <Sidebar />
          
          <main className="flex-1 p-6">
            <div className="max-w-6xl mx-auto">
              <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">کارت‌های بانکی</h1>
                <button
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="bg-primary text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all hover:bg-primary-dark"
                >
                  {showAddForm ? "انصراف" : (
                    <>
                      <Plus size={18} />
                      افزودن کارت جدید
                    </>
                  )}
                </button>
              </div>
              
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-center gap-3">
                  <AlertCircle className="text-red-500" size={20} />
                  <p className="text-red-700">{error}</p>
                </div>
              )}
              
              {success && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6 flex items-center gap-3">
                  <CheckCircle className="text-green-500" size={20} />
                  <p className="text-green-700">{success}</p>
                </div>
              )}
              
              {showAddForm && (
                <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                  <h2 className="text-xl font-semibold mb-4">افزودن کارت جدید</h2>
                  <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          شماره کارت
                        </label>
                        <input
                          type="text"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder="۶۱۰۴ ۳۳۷۰ ۱۲۳۴ ۵۶۷۸"
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                          required
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          نام صاحب کارت
                        </label>
                        <input
                          type="text"
                          value={cardHolder}
                          onChange={(e) => setCardHolder(e.target.value)}
                          placeholder="نام و نام خانوادگی صاحب کارت"
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                          required
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          بانک صادرکننده
                        </label>
                        <select
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                          required
                        >
                          <option value="">انتخاب کنید</option>
                          {banks.map((bank) => (
                            <option key={bank} value={bank}>
                              {bank}
                            </option>
                          ))}
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          شماره شبا (اختیاری)
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-gray-400">
                            IR
                          </div>
                          <input
                            type="text"
                            value={sheba}
                            onChange={(e) => setSheba(e.target.value)}
                            placeholder="۰۶۰۱۷۰۰۰۰۰۰۱۰۰۱۲۳۴۵۶۷۸۹"
                            className="w-full rounded-lg border border-gray-300 px-4 py-2 pr-9 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-6 flex justify-end">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-primary text-white px-6 py-2 rounded-lg flex items-center gap-2 transition-all hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 size={18} className="animate-spin" />
                            در حال ثبت...
                          </>
                        ) : (
                          "ثبت کارت بانکی"
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}
              
              {loading ? (
                <div className="flex justify-center items-center h-40">
                  <Loader2 size={40} className="animate-spin text-primary" />
                </div>
              ) : cards.length === 0 ? (
                <div className="bg-white rounded-lg shadow-md p-8 text-center">
                  <CreditCard size={48} className="mx-auto text-gray-400 mb-3" />
                  <h3 className="text-lg font-medium text-gray-700 mb-2">هیچ کارت بانکی ثبت نشده است</h3>
                  <p className="text-gray-500 mb-4">برای ثبت کارت بانکی جدید روی دکمه "افزودن کارت جدید" کلیک کنید.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {cards.map((card) => (
                    <div key={card.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                      <div className={`${getBankCardColor(card.bank_name)} p-6 text-white`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="text-sm opacity-80 mb-1">بانک {card.bank_name}</div>
                            <div className="font-mono text-xl font-medium tracking-wider">
                              {formatCardNumber(card.card_number)}
                            </div>
                          </div>
                          <CreditCard size={32} />
                        </div>
                        <div className="mt-10">
                          <div className="text-sm opacity-80 mb-1">نام صاحب کارت</div>
                          <div className="font-medium">{card.card_holder}</div>
                        </div>
                      </div>
                      <div className="p-4 flex justify-between items-center">
                        <div>
                          {card.is_default && (
                            <span className="bg-green-100 text-green-800 text-xs px-3 py-1 rounded-full">
                              کارت پیش فرض
                            </span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          {!card.is_default && (
                            <button
                              onClick={() => handleSetDefault(card.id)}
                              className="text-primary hover:text-primary-dark"
                              title="تنظیم به عنوان پیش فرض"
                            >
                              <Check size={18} />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(card.id)}
                            className="text-red-500 hover:text-red-700"
                            title="حذف کارت"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
