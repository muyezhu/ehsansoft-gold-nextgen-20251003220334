"use client";

import { useState, useEffect } from "react";
import { Plus, CreditCard, Trash2, AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/Sidebar";
import { useSupabase } from "../../../hooks/useSupabase";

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
  const { supabase } = useSupabase();
  const [cards, setCards] = useState<BankCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
    fetchCards();
  }, []);
  
  const fetchCards = async () => {
    try {
      setLoading(true);
      
      // Get user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("برای مشاهده کارت‌های بانکی ابتدا وارد شوید");
        setLoading(false);
        return;
      }
      
      // Get cards
      const { data, error } = await supabase
        .from("bank_cards")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      
      if (error) {
        throw error;
      }
      
      setCards(data || []);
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
      
      // Get user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error("لطفا ابتدا وارد شوید");
      }
      
      // Format card number
      const formattedCardNumber = cardNumber.replace(/[\s-]/g, "")
        .replace(/(\d{4})/g, "$1-")
        .replace(/-$/, "");
      
      // Format SHEBA number
      const formattedSheba = sheba ? `IR${sheba.replace(/[\s]/g, "")}` : null;
      
      // Check if card already exists
      const { data: existingCards } = await supabase
        .from("bank_cards")
        .select("*")
        .eq("card_number", formattedCardNumber)
        .eq("user_id", user.id);
      
      if (existingCards && existingCards.length > 0) {
        throw new Error("این کارت قبلا ثبت شده است");
      }
      
      // Insert new card
      const { data, error } = await supabase
        .from("bank_cards")
        .insert([
          {
            user_id: user.id,
            card_number: formattedCardNumber,
            bank_name: bankName,
            card_holder: cardHolder,
            sheba: formattedSheba,
            is_default: cards.length === 0 // First card is default
          }
        ])
        .select();
      
      if (error) {
        throw error;
      }
      
      // Success notification would go here
      alert("کارت بانکی با موفقیت ثبت شد");
      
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
      setError(err.message || "خطا در ثبت کارت بانکی");
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleSetDefault = async (cardId: string) => {
    try {
      // Get user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error("لطفا ابتدا وارد شوید");
      }
      
      // Update all cards to not default
      await supabase
        .from("bank_cards")
        .update({ is_default: false })
        .eq("user_id", user.id);
      
      // Set the selected card as default
      const { error } = await supabase
        .from("bank_cards")
        .update({ is_default: true })
        .eq("id", cardId);
      
      if (error) {
        throw error;
      }
      
      // Refresh cards
      fetchCards();
      
      alert("کارت پیش‌فرض تغییر کرد");
      
    } catch (err: any) {
      console.error("Error setting default card:", err);
      alert(err.message || "خطا در تغییر کارت پیش‌فرض");
    }
  };
  
  const handleDelete = async (cardId: string) => {
    if (!confirm("آیا از حذف این کارت اطمینان دارید؟")) {
      return;
    }
    
    try {
      // Get user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error("لطفا ابتدا وارد شوید");
      }
      
      // Check if the card is default
      const cardToDelete = cards.find(card => card.id === cardId);
      
      // Delete card
      const { error } = await supabase
        .from("bank_cards")
        .delete()
        .eq("id", cardId)
        .eq("user_id", user.id);
      
      if (error) {
        throw error;
      }
      
      // If deleted card was default, set a new default
      if (cardToDelete?.is_default && cards.length > 1) {
        const otherCard = cards.find(card => card.id !== cardId);
        if (otherCard) {
          await supabase
            .from("bank_cards")
            .update({ is_default: true })
            .eq("id", otherCard.id);
        }
      }
      
      // Refresh cards
      fetchCards();
      
      alert("کارت بانکی با موفقیت حذف شد");
      
    } catch (err: any) {
      console.error("Error deleting card:", err);
      alert(err.message || "خطا در حذف کارت بانکی");
    }
  };
  
  const formatCardNumber = (number: string) => {
    return number.replace(/(\d{4})-(\d{4})-(\d{4})-(\d{4})/, "$1-$2-$3-$4");
  };
  
  const getBankCardColor = (bankName: string) => {
    const bankColors: Record<string, string> = {
      "ملت": "bg-[#0050b1]",
      "ملی": "bg-[#0b6c47]",
      "صادرات": "bg-[#2c2f7c]",
      "تجارت": "bg-[#e91b1b]",
      "سپه": "bg-[#16594c]",
      "پارسیان": "bg-[#fc9601]",
      "سامان": "bg-[#16225a]",
      "پاسارگاد": "bg-[#ffae00]",
    };
    
    return bankColors[bankName] || "bg-[#333333]";
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">کارت‌های بانکی</h1>
            
            <div className="shadow-[0px_2px_12px_0px_#00000014] border-[3px] border-white rounded-2xl p-4 md:p-6 bg-white/45">
              {/* Error Message */}
              {error && (
                <div className="bg-red-100 border border-red-300 rounded-xl p-4 mb-6 flex items-center">
                  <AlertCircle className="text-red-500 w-6 h-6 ml-3" />
                  <div>
                    <p className="font-bold text-dark-500">خطا</p>
                    <p className="text-dark-300 text-sm">{error}</p>
                  </div>
                </div>
              )}
              
              {/* Add Button */}
              <div className="flex justify-between mb-6">
                <h2 className="text-xl font-bold text-dark-500">کارت‌های ثبت شده</h2>
                
                {!showAddForm && (
                  <button
                    onClick={() => setShowAddForm(true)}
                    className="bg-primary text-white py-2 px-4 rounded-xl flex items-center text-sm font-medium"
                  >
                    <Plus className="ml-1 w-4 h-4" />
                    افزودن کارت جدید
                  </button>
                )}
              </div>
              
              {/* List of Cards */}
              {loading ? (
                <div className="flex justify-center items-center h-40">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : cards.length === 0 && !showAddForm ? (
                <div className="bg-white rounded-xl p-8 text-center border border-gray-200">
                  <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-dark-400 mb-4">هنوز هیچ کارت بانکی ثبت نشده است</p>
                  <button
                    onClick={() => setShowAddForm(true)}
                    className="bg-primary text-white py-2 px-4 rounded-xl flex items-center mx-auto text-sm font-medium"
                  >
                    <Plus className="ml-1 w-4 h-4" />
                    افزودن کارت جدید
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                  {cards.map((card) => (
                    <div 
                      key={card.id} 
                      className={`${getBankCardColor(card.bank_name)} text-white rounded-xl p-5 relative overflow-hidden`}
                    >
                      {card.is_default && (
                        <div className="absolute top-2 left-2 bg-white text-dark-500 rounded-lg px-2 py-1 text-xs font-medium">
                          پیش‌فرض
                        </div>
                      )}
                      
                      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                      
                      <div className="mb-6">
                        <p className="text-white/80 text-sm mb-1">بانک</p>
                        <p className="font-bold">{card.bank_name}</p>
                      </div>
                      
                      <div className="mb-4">
                        <p className="text-white/80 text-sm mb-1">شماره کارت</p>
                        <p className="font-mono text-lg tracking-wide">{formatCardNumber(card.card_number)}</p>
                      </div>
                      
                      <div className="mb-6">
                        <p className="text-white/80 text-sm mb-1">دارنده کارت</p>
                        <p className="font-bold">{card.card_holder}</p>
                      </div>
                      
                      <div className="flex gap-2">
                        {!card.is_default && (
                          <button
                            onClick={() => handleSetDefault(card.id)}
                            className="bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded-lg text-xs"
                          >
                            انتخاب به عنوان پیش‌فرض
                          </button>
                        )}
                        
                        <button
                          onClick={() => handleDelete(card.id)}
                          className="bg-white/20 hover:bg-white/30 text-white p-1.5 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Add Card Form */}
              {showAddForm && (
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-dark-500">افزودن کارت جدید</h3>
                    <button
                      onClick={() => setShowAddForm(false)}
                      className="text-dark-400 text-sm"
                    >
                      انصراف
                    </button>
                  </div>
                  
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="cardNumber" className="block text-dark-500 mb-2">
                        شماره کارت
                      </label>
                      <input
                        type="text"
                        id="cardNumber"
                        value={cardNumber}
                        onChange={(e) => {
                          // Format as user types
                          const value = e.target.value.replace(/[^\d]/g, "");
                          // Limit to 16 digits
                          if (value.length <= 16) {
                            setCardNumber(value);
                          }
                        }}
                        placeholder="مثال: 6104337844128876"
                        className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none focus:border-primary text-dark-400 text-left"
                        dir="ltr"
                        required
                      />
                    </div>
                    
                    <div>
                      <label htmlFor="cardHolder" className="block text-dark-500 mb-2">
                        نام و نام خانوادگی دارنده کارت
                      </label>
                      <input
                        type="text"
                        id="cardHolder"
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        placeholder="نام و نام خانوادگی به فارسی"
                        className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none focus:border-primary text-dark-400"
                        required
                      />
                    </div>
                    
                    <div>
                      <label htmlFor="bankName" className="block text-dark-500 mb-2">
                        بانک صادرکننده
                      </label>
                      <select
                        id="bankName"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none focus:border-primary text-dark-400"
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
                      <label htmlFor="sheba" className="block text-dark-500 mb-2">
                        شماره شبا (اختیاری)
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-500 font-mono">
                          IR
                        </div>
                        <input
                          type="text"
                          id="sheba"
                          value={sheba}
                          onChange={(e) => {
                            const value = e.target.value.replace(/[^\d]/g, "");
                            // Limit to 24 digits
                            if (value.length <= 24) {
                              setSheba(value);
                            }
                          }}
                          placeholder="شماره ۲۴ رقمی بدون IR"
                          className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none focus:border-primary text-dark-400 text-left pr-10"
                          dir="ltr"
                        />
                      </div>
                    </div>
                    
                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-primary text-white py-3 px-6 rounded-xl w-full flex items-center justify-center"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            در حال ثبت...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="ml-2 h-5 w-5" />
                            ثبت کارت
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
