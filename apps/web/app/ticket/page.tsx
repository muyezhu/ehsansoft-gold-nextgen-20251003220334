"use client";

import { useState } from "react";
import { Navbar } from "../../components/Navbar";
import { Sidebar } from "../../components/Sidebar";
import { MessageSquare, Plus, Check, AlertCircle, Loader2, Clock, ChevronDown, ChevronUp } from "lucide-react";

export default function TicketPage() {
  const [tickets, setTickets] = useState([
    { id: 1, subject: "مشکل در برداشت وجه", department: "مالی", status: "pending", date: "1402/03/15", messages: 2 },
    { id: 2, subject: "سوال درباره تحویل فیزیکی طلا", department: "پشتیبانی", status: "closed", date: "1402/02/10", messages: 3 },
  ]);
  
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [expandedTicket, setExpandedTicket] = useState<number | null>(null);
  
  const [newTicket, setNewTicket] = useState({
    subject: "",
    department: "",
    message: "",
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error", text: string } | null>(null);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewTicket(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate API call
    setTimeout(() => {
      // Create a new ticket
      const newId = Math.max(...tickets.map(ticket => ticket.id), 0) + 1;
      const now = new Date();
      // Convert date to Persian format (simplified)
      const persianDate = `${1402}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;
      
      setTickets(prev => [{
        id: newId,
        subject: newTicket.subject,
        department: newTicket.department,
        status: "pending",
        date: persianDate,
        messages: 1
      }, ...prev]);
      
      setShowNewTicket(false);
      setNewTicket({
        subject: "",
        department: "",
        message: "",
      });
      setMessage({ type: "success", text: "تیکت شما با موفقیت ثبت شد. کارشناسان ما در اسرع وقت پاسخگو خواهند بود." });
      setIsSubmitting(false);
      
      // Clear success message after 3 seconds
      setTimeout(() => setMessage(null), 3000);
    }, 1000);
  };
  
  const toggleTicket = (id: number) => {
    setExpandedTicket(expandedTicket === id ? null : id);
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-4xl mx-auto">
            <div className="flex justify-between items-center mb-6">
              <h1 className="text-3xl font-bold text-dark-500">تیکت‌های پشتیبانی</h1>
              
              <button
                onClick={() => setShowNewTicket(prev => !prev)}
                className={`text-white rounded-lg py-2 px-4 flex items-center text-sm transition ${showNewTicket ? "bg-gray-500 hover:bg-gray-600" : "bg-primary hover:bg-primary-dark"}`}
              >
                {showNewTicket ? "انصراف" : (
                  <>
                    <Plus className="w-4 h-4 ml-1" />
                    تیکت جدید
                  </>
                )}
              </button>
            </div>
            
            {message && (
              <div className={`p-4 rounded-lg mb-6 flex items-center ${message.type === "success" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                {message.type === "success" ? (
                  <Check className="w-5 h-5 ml-2 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 ml-2 flex-shrink-0" />
                )}
                <span>{message.text}</span>
              </div>
            )}
            
            {/* New Ticket Form */}
            {showNewTicket && (
              <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-6">
                <div className="p-4 border-b border-gray-100">
                  <h2 className="text-lg font-semibold">ارسال تیکت جدید</h2>
                </div>
                
                <div className="p-6">
                  <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div>
                        <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-1">
                          موضوع <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          id="subject"
                          name="subject"
                          required
                          value={newTicket.subject}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                      </div>
                      
                      <div>
                        <label htmlFor="department" className="block text-sm font-medium text-gray-700 mb-1">
                          دپارتمان <span className="text-red-500">*</span>
                        </label>
                        <select
                          id="department"
                          name="department"
                          required
                          value={newTicket.department}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        >
                          <option value="">انتخاب کنید</option>
                          <option value="پشتیبانی">پشتیبانی عمومی</option>
                          <option value="فنی">مشکلات فنی</option>
                          <option value="مالی">امور مالی</option>
                          <option value="تحویل">تحویل طلا</option>
                        </select>
                      </div>
                      
                      <div className="md:col-span-2">
                        <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
                          متن پیام <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          id="message"
                          name="message"
                          rows={4}
                          required
                          value={newTicket.message}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        ></textarea>
                      </div>
                    </div>
                    
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-primary text-white rounded-lg px-6 py-3 font-medium flex items-center justify-center disabled:bg-gray-400"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="ml-2 w-5 h-5 animate-spin" />
                            در حال ارسال...
                          </>
                        ) : (
                          <>
                            <MessageSquare className="ml-2 w-5 h-5" />
                            ارسال تیکت
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
            
            {/* Tickets List */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-100">
                <h2 className="text-lg font-semibold">تیکت‌های شما</h2>
              </div>
              
              {tickets.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <MessageSquare className="w-12 h-12 mx-auto opacity-20 mb-3" />
                  <p>شما هیچ تیکتی ندارید</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {tickets.map((ticket) => (
                    <div key={ticket.id} className="p-4">
                      <div 
                        className="flex items-center justify-between cursor-pointer"
                        onClick={() => toggleTicket(ticket.id)}
                      >
                        <div className="flex items-center">
                          <div className={`w-2 h-2 rounded-full mr-3 ${ticket.status === "pending" ? "bg-yellow-500" : "bg-green-500"}`}></div>
                          <div>
                            <h3 className="font-medium">{ticket.subject}</h3>
                            <div className="flex items-center text-xs text-gray-500 mt-1">
                              <span className="ml-3">{ticket.department}</span>
                              <span className="ml-3 flex items-center">
                                <Clock className="w-3 h-3 ml-1" />
                                {ticket.date}
                              </span>
                              <span className="flex items-center">
                                <MessageSquare className="w-3 h-3 ml-1" />
                                {ticket.messages} پیام
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center">
                          <span className={`text-xs px-2 py-1 rounded-full mr-3 ${ticket.status === "pending" ? "bg-yellow-100 text-yellow-800" : "bg-green-100 text-green-800"}`}>
                            {ticket.status === "pending" ? "در انتظار پاسخ" : "پاسخ داده شده"}
                          </span>
                          
                          {expandedTicket === ticket.id ? (
                            <ChevronUp className="w-5 h-5 text-gray-400" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                      </div>
                      
                      {expandedTicket === ticket.id && (
                        <div className="mt-4 border-t border-gray-100 pt-4">
                          <div className="bg-gray-50 p-4 rounded-lg">
                            <div className="flex justify-between items-start mb-2">
                              <span className="font-medium text-sm">شما</span>
                              <span className="text-xs text-gray-500">{ticket.date}</span>
                            </div>
                            <p className="text-sm text-gray-700">
                              با سلام، {ticket.subject === "مشکل در برداشت وجه" ? 
                                "من چند روز پیش درخواست برداشت وجه دادم اما هنوز به حساب من واریز نشده است. لطفا بررسی کنید." : 
                                "می‌خواستم بدونم شرایط تحویل فیزیکی طلا چگونه است و آیا امکان تحویل در شهرستان وجود دارد؟"}
                            </p>
                          </div>
                          
                          {ticket.status === "closed" && (
                            <div className="bg-blue-50 p-4 rounded-lg mt-3">
                              <div className="flex justify-between items-start mb-2">
                                <span className="font-medium text-sm text-blue-700">پشتیبانی</span>
                                <span className="text-xs text-blue-500">{ticket.date.split("/")[0] + "/" + ticket.date.split("/")[1] + "/" + (parseInt(ticket.date.split("/")[2]) + 1)}</span>
                              </div>
                              <p className="text-sm text-blue-700">
                                {ticket.subject === "سوال درباره تحویل فیزیکی طلا" ?
                                  "با سلام و احترام، تحویل فیزیکی طلا در حال حاضر فقط در شهر تهران انجام می‌شود. برای شهرستان‌ها امکان ارسال با پست امانات ویژه وجود دارد که هزینه ارسال و بیمه به عهده مشتری است. برای اطلاعات بیشتر می‌توانید با شماره 021-88886666 تماس بگیرید." :
                                  "سلام، لطفاً جزئیات تراکنش شامل تاریخ و مبلغ را ارسال کنید تا بررسی شود."}
                              </p>
                            </div>
                          )}
                          
                          {ticket.status === "pending" ? (
                            <div className="mt-4">
                              <textarea
                                placeholder="پاسخ خود را بنویسید..."
                                rows={3}
                                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                              ></textarea>
                              <div className="flex justify-end mt-2">
                                <button className="bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium flex items-center">
                                  <MessageSquare className="w-4 h-4 ml-1" />
                                  ارسال پاسخ
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex justify-end mt-4">
                              <button className="text-primary hover:bg-primary/10 rounded-lg px-4 py-2 text-sm font-medium flex items-center">
                                <MessageSquare className="w-4 h-4 ml-1" />
                                بازگشایی تیکت
                              </button>
                            </div>
                          )}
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
  );
} 