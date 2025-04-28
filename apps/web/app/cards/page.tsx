"use client";

import { useState } from "react";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { CreditCard, PlusCircle, Trash2, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

export default function CardsPage() {
  const [cards, setCards] = useState([
    { id: 1, bank: "ملی", number: "6037-9971-1234-5678", isDefault: true },
    { id: 2, bank: "ملت", number: "6104-3378-9876-5432", isDefault: false },
  ]);
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCard, setNewCard] = useState({
    bank: "",
    number: "",
    expiry: "",
    cvv: "",
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error", text: string } | null>(null);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setNewCard(prev => ({ ...prev, [name]: value }));
  };
  
  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Validate card number (simple validation)
    if (newCard.number.replace(/[^0-9]/g, "").length !== 16) {
      setMessage({ type: "error", text: "شماره کارت باید 16 رقم باشد." });
      setIsSubmitting(false);
      return;
    }
    
    // Simulate API call
    setTimeout(() => {
      const newId = Math.max(...cards.map(card => card.id), 0) + 1;
      const formattedNumber = newCard.number.replace(/(\d{4})(?=\d)/g, "$1-");
      
      setCards(prev => [...prev, { 
        id: newId, 
        bank: newCard.bank, 
        number: formattedNumber, 
        isDefault: false 
      }]);
      
      setShowAddForm(false);
      setNewCard({ bank: "", number: "", expiry: "", cvv: "" });
      setMessage({ type: "success", text: "کارت بانکی با موفقیت اضافه شد." });
      setIsSubmitting(false);
      
      // Clear success message after 3 seconds
      setTimeout(() => setMessage(null), 3000);
    }, 1000);
  };
  
  const handleRemoveCard = (id: number) => {
    setCards(prev => prev.filter(card => card.id !== id));
    setMessage({ type: "success", text: "کارت بانکی با موفقیت حذف شد." });
    
    // Clear success message after 3 seconds
    setTimeout(() => setMessage(null), 3000);
  };
  
  const handleSetDefault = (id: number) => {
    setCards(prev => prev.map(card => ({
      ...card,
      isDefault: card.id === id
    })));
    
    setMessage({ type: "success", text: "کارت پیش‌فرض با موفقیت تغییر کرد." });
    
    // Clear success message after 3 seconds
    setTimeout(() => setMessage(null), 3000);
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">کارت‌های بانکی</h1>
            
            {message && (
              <div className={`p-4 rounded-lg mb-6 flex items-center ${message.type === "success" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                {message.type === "success" ? (
                  <CheckCircle className="w-5 h-5 ml-2 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 ml-2 flex-shrink-0" />
                )}
                <span>{message.text}</span>
              </div>
            )}
            
            <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-8">
              <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                <h2 className="text-lg font-semibold">کارت‌های بانکی شما</h2>
                
                <button
                  onClick={() => setShowAddForm(prev => !prev)}
                  className="text-primary hover:bg-primary/10 rounded-lg py-2 px-4 flex items-center text-sm transition"
                >
                  {showAddForm ? "انصراف" : (
                    <>
                      <PlusCircle className="w-4 h-4 ml-1" />
                      افزودن کارت جدید
                    </>
                  )}
                </button>
              </div>
              
              {/* Add Card Form */}
              {showAddForm && (
                <div className="p-6 border-b border-gray-100 bg-gray-50">
                  <form onSubmit={handleAddCard}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div>
                        <label htmlFor="bank" className="block text-sm font-medium text-gray-700 mb-1">
                          بانک <span className="text-red-500">*</span>
                        </label>
                        <select
                          id="bank"
                          name="bank"
                          required
                          value={newCard.bank}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        >
                          <option value="">انتخاب کنید</option>
                          <option value="ملی">بانک ملی</option>
                          <option value="صادرات">بانک صادرات</option>
                          <option value="ملت">بانک ملت</option>
                          <option value="تجارت">بانک تجارت</option>
                          <option value="سپه">بانک سپه</option>
                          <option value="پاسارگاد">بانک پاسارگاد</option>
                          <option value="سامان">بانک سامان</option>
                        </select>
                      </div>
                      
                      <div>
                        <label htmlFor="number" className="block text-sm font-medium text-gray-700 mb-1">
                          شماره کارت <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          id="number"
                          name="number"
                          required
                          dir="ltr"
                          placeholder="XXXX-XXXX-XXXX-XXXX"
                          value={newCard.number}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                      </div>
                      
                      <div>
                        <label htmlFor="expiry" className="block text-sm font-medium text-gray-700 mb-1">
                          تاریخ انقضا
                        </label>
                        <input
                          type="text"
                          id="expiry"
                          name="expiry"
                          placeholder="MM/YY"
                          dir="ltr"
                          value={newCard.expiry}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                      </div>
                      
                      <div>
                        <label htmlFor="cvv" className="block text-sm font-medium text-gray-700 mb-1">
                          CVV2
                        </label>
                        <input
                          type="text"
                          id="cvv"
                          name="cvv"
                          dir="ltr"
                          placeholder="123"
                          value={newCard.cvv}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                      </div>
                    </div>
                    
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-primary text-white rounded-lg px-6 py-2 font-medium flex items-center justify-center disabled:bg-gray-400"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="ml-2 w-5 h-5 animate-spin" />
                            در حال ثبت...
                          </>
                        ) : (
                          "افزودن کارت"
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}
              
              {/* Cards List */}
              <div className="p-4">
                {cards.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <CreditCard className="w-12 h-12 mx-auto opacity-20 mb-3" />
                    <p>هیچ کارت بانکی ثبت نشده است.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {cards.map((card) => (
                      <div 
                        key={card.id} 
                        className={`border rounded-lg p-4 ${card.isDefault ? 'border-primary bg-primary/5' : 'border-gray-200'}`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex items-center">
                            <CreditCard className="w-6 h-6 text-primary ml-3" />
                            <div>
                              <div className="font-medium">بانک {card.bank}</div>
                              <div className="text-gray-600 mt-1 dir-ltr">{card.number}</div>
                            </div>
                          </div>
                          
                          <div className="flex space-x-1 space-x-reverse">
                            {!card.isDefault && (
                              <button
                                onClick={() => handleSetDefault(card.id)}
                                className="text-gray-400 hover:text-primary p-1 rounded-md hover:bg-gray-100"
                                title="تنظیم به عنوان پیش‌فرض"
                              >
                                <CheckCircle className="w-5 h-5" />
                              </button>
                            )}
                            
                            <button
                              onClick={() => handleRemoveCard(card.id)}
                              className="text-gray-400 hover:text-red-500 p-1 rounded-md hover:bg-gray-100"
                              title="حذف کارت"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                        
                        {card.isDefault && (
                          <div className="mt-2 text-xs text-primary bg-primary/10 rounded px-2 py-1 inline-block">
                            کارت پیش‌فرض
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 