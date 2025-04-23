"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSupabase } from "../../../../../hooks/useSupabase";
import { ArrowLeft, Loader2, PlusCircle, MessageCircle, Check, AlertCircle, ChevronDown } from "lucide-react";
import Link from "next/link";
import Navbar from "../../../../../components/Navbar";
import Sidebar from "../../../../../components/Sidebar";

// Ticket type definition
type Ticket = {
  id: string;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "closed";
  priority: "low" | "medium" | "high";
  category: string;
  created_at: string;
  updated_at: string;
  responses: TicketResponse[];
};

// Ticket response type
type TicketResponse = {
  id: string;
  ticket_id: string;
  message: string;
  is_from_support: boolean;
  created_at: string;
};

export default function TicketPage() {
  const router = useRouter();
  const { supabase } = useSupabase();
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // State for tickets
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [activeTicket, setActiveTicket] = useState<Ticket | null>(null);
  const [showNewTicketForm, setShowNewTicketForm] = useState(false);
  
  // New ticket form
  const [newTicket, setNewTicket] = useState({
    subject: "",
    message: "",
    category: "general",
    priority: "medium",
  });
  
  // New response
  const [newResponse, setNewResponse] = useState("");
  
  // Load tickets
  useEffect(() => {
    async function loadTickets() {
      try {
        setIsLoading(true);
        
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          router.push('/account/login');
          return;
        }
        
        // Mock data for development
        const mockTickets: Ticket[] = [
          {
            id: "ticket-1",
            subject: "مشکل در برداشت وجه",
            message: "سلام، من تلاش کردم مبلغی از حساب خود برداشت کنم اما با خطا مواجه شدم. لطفا راهنمایی کنید.",
            status: "open",
            priority: "high",
            category: "financial",
            created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            responses: [
              {
                id: "response-1",
                ticket_id: "ticket-1",
                message: "با سلام، لطفا جزئیات بیشتری از خطای دریافتی و زمان تراکنش ارائه دهید.",
                is_from_support: true,
                created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
              }
            ]
          },
          {
            id: "ticket-2",
            subject: "سوال در مورد تحویل فیزیکی طلا",
            message: "با سلام، من می‌خواهم بدانم فرآیند تحویل فیزیکی طلا چگونه است و چه مدارکی نیاز است؟",
            status: "in_progress",
            priority: "medium",
            category: "delivery",
            created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            responses: [
              {
                id: "response-2-1",
                ticket_id: "ticket-2",
                message: "با سلام، برای تحویل فیزیکی طلا نیاز به کارت شناسایی معتبر و رسید خرید دارید. لطفا از بخش 'تحویل فیزیکی' در سایت، درخواست خود را ثبت کنید.",
                is_from_support: true,
                created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
              },
              {
                id: "response-2-2",
                ticket_id: "ticket-2",
                message: "ممنون از راهنمایی. آیا امکان تحویل در آدرس دیگری غیر از آدرس ثبت شده در سیستم وجود دارد؟",
                is_from_support: false,
                created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
              },
              {
                id: "response-2-3",
                ticket_id: "ticket-2",
                message: "بله، امکان تحویل در آدرس دیگر وجود دارد. لطفا در زمان ثبت درخواست، آدرس جدید را در بخش توضیحات وارد کنید. توجه داشته باشید که تحویل فقط به شخص صاحب حساب و با احراز هویت انجام می‌شود.",
                is_from_support: true,
                created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
              }
            ]
          },
          {
            id: "ticket-3",
            subject: "مشکل در ثبت‌نام",
            message: "من نمی‌توانم ثبت‌نام خود را تکمیل کنم. بعد از وارد کردن کد تایید با خطا مواجه می‌شوم.",
            status: "closed",
            priority: "medium",
            category: "account",
            created_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            responses: [
              {
                id: "response-3-1",
                ticket_id: "ticket-3",
                message: "با سلام، لطفا اسکرین‌شات خطا را ارسال کنید تا بررسی کنیم.",
                is_from_support: true,
                created_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
              },
              {
                id: "response-3-2",
                ticket_id: "ticket-3",
                message: "اسکرین‌شات خطا را در ایمیل ارسال کردم.",
                is_from_support: false,
                created_at: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString(),
              },
              {
                id: "response-3-3",
                ticket_id: "ticket-3",
                message: "با تشکر از ارسال اسکرین‌شات. مشکل شناسایی شد و برطرف گردید. لطفا مجددا تلاش کنید.",
                is_from_support: true,
                created_at: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
              },
              {
                id: "response-3-4",
                ticket_id: "ticket-3",
                message: "مشکل حل شد. با تشکر از پشتیبانی شما.",
                is_from_support: false,
                created_at: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString(),
              }
            ]
          }
        ];
        
        setTickets(mockTickets);
      } catch (err) {
        console.error('Error loading tickets:', err);
        setError('خطا در بارگذاری تیکت‌ها');
      } finally {
        setIsLoading(false);
      }
    }
    
    loadTickets();
  }, [supabase, router]);
  
  // Handle new ticket form change
  const handleNewTicketChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setNewTicket(prev => ({ ...prev, [name]: value }));
  };
  
  // Handle new ticket submission
  const handleSubmitNewTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setError(null);
    
    try {
      // Validate form
      if (!newTicket.subject.trim() || !newTicket.message.trim()) {
        throw new Error('لطفا همه فیلدهای ضروری را پر کنید');
      }
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Create new ticket (mock)
      const newTicketObj: Ticket = {
        id: `ticket-${Date.now()}`,
        subject: newTicket.subject,
        message: newTicket.message,
        status: "open",
        priority: newTicket.priority as "low" | "medium" | "high",
        category: newTicket.category,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        responses: []
      };
      
      // Update state
      setTickets(prev => [newTicketObj, ...prev]);
      setShowNewTicketForm(false);
      setNewTicket({
        subject: "",
        message: "",
        category: "general",
        priority: "medium",
      });
      
      setSuccess('تیکت با موفقیت ایجاد شد');
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err: any) {
      console.error('Error creating ticket:', err);
      setError(err.message || 'خطا در ایجاد تیکت');
    } finally {
      setIsProcessing(false);
    }
  };
  
  // Handle new response submission
  const handleSubmitResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!activeTicket || !newResponse.trim()) {
      return;
    }
    
    setIsProcessing(true);
    setError(null);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Create new response (mock)
      const response: TicketResponse = {
        id: `response-${Date.now()}`,
        ticket_id: activeTicket.id,
        message: newResponse,
        is_from_support: false,
        created_at: new Date().toISOString()
      };
      
      // Update active ticket with new response
      const updatedTicket = {
        ...activeTicket,
        responses: [...activeTicket.responses, response],
        status: "in_progress" as const,
        updated_at: new Date().toISOString()
      };
      
      // Update tickets state
      setTickets(prev => prev.map(ticket => 
        ticket.id === activeTicket.id ? updatedTicket : ticket
      ));
      
      // Update active ticket
      setActiveTicket(updatedTicket);
      
      // Clear response input
      setNewResponse("");
      
      setSuccess('پاسخ با موفقیت ارسال شد');
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      console.error('Error sending response:', err);
      setError('خطا در ارسال پاسخ');
    } finally {
      setIsProcessing(false);
    }
  };
  
  // Format date to readable string
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };
  
  // Get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return <span className="bg-blue-50 text-blue-600 text-xs rounded-full px-2 py-1">جدید</span>;
      case 'in_progress':
        return <span className="bg-yellow-50 text-yellow-600 text-xs rounded-full px-2 py-1">در حال بررسی</span>;
      case 'closed':
        return <span className="bg-green-50 text-green-600 text-xs rounded-full px-2 py-1">بسته شده</span>;
      default:
        return <span className="bg-gray-50 text-gray-600 text-xs rounded-full px-2 py-1">نامشخص</span>;
    }
  };
  
  // Get priority badge
  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high':
        return <span className="bg-red-50 text-red-600 text-xs rounded-full px-2 py-1">بالا</span>;
      case 'medium':
        return <span className="bg-yellow-50 text-yellow-600 text-xs rounded-full px-2 py-1">متوسط</span>;
      case 'low':
        return <span className="bg-green-50 text-green-600 text-xs rounded-full px-2 py-1">پایین</span>;
      default:
        return <span className="bg-gray-50 text-gray-600 text-xs rounded-full px-2 py-1">نامشخص</span>;
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-dark-500">تیکت‌های پشتیبانی</h1>
              
              <button
                onClick={() => setShowNewTicketForm(true)}
                className="bg-primary text-white rounded-xl py-2 px-4 flex items-center"
              >
                <PlusCircle className="w-5 h-5 ml-2" />
                تیکت جدید
              </button>
            </div>
            
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center mb-6">
                <AlertCircle className="h-5 w-5 ml-2" />
                {error}
              </div>
            )}
            
            {success && (
              <div className="bg-green-50 text-green-600 p-4 rounded-lg flex items-center mb-6">
                <Check className="h-5 w-5 ml-2" />
                {success}
              </div>
            )}
            
            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : showNewTicketForm ? (
              <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-dark-500">ایجاد تیکت جدید</h2>
                  <button
                    onClick={() => setShowNewTicketForm(false)}
                    className="text-dark-400 hover:text-dark-600"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                </div>
                
                <form onSubmit={handleSubmitNewTicket} className="space-y-6">
                  <div>
                    <label htmlFor="subject" className="block text-dark-500 mb-2">
                      موضوع
                    </label>
                    <input
                      id="subject"
                      name="subject"
                      type="text"
                      value={newTicket.subject}
                      onChange={handleNewTicketChange}
                      className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="category" className="block text-dark-500 mb-2">
                        دسته‌بندی
                      </label>
                      <div className="relative">
                        <select
                          id="category"
                          name="category"
                          value={newTicket.category}
                          onChange={handleNewTicketChange}
                          className="appearance-none bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                        >
                          <option value="general">عمومی</option>
                          <option value="account">حساب کاربری</option>
                          <option value="financial">مالی</option>
                          <option value="technical">فنی</option>
                          <option value="delivery">تحویل فیزیکی</option>
                        </select>
                        <div className="absolute left-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
                          <ChevronDown className="h-4 w-4 text-dark-400" />
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <label htmlFor="priority" className="block text-dark-500 mb-2">
                        اولویت
                      </label>
                      <div className="relative">
                        <select
                          id="priority"
                          name="priority"
                          value={newTicket.priority}
                          onChange={handleNewTicketChange}
                          className="appearance-none bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                        >
                          <option value="low">پایین</option>
                          <option value="medium">متوسط</option>
                          <option value="high">بالا</option>
                        </select>
                        <div className="absolute left-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
                          <ChevronDown className="h-4 w-4 text-dark-400" />
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <label htmlFor="message" className="block text-dark-500 mb-2">
                      پیام
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      value={newTicket.message}
                      onChange={handleNewTicketChange}
                      className="bg-white w-full border border-gray-300 rounded-xl h-40 p-4 focus:outline-none resize-none"
                      required
                    ></textarea>
                  </div>
                  
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="bg-primary text-white rounded-xl py-3 px-6 flex items-center"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="h-5 w-5 ml-2 animate-spin" />
                          در حال ثبت...
                        </>
                      ) : (
                        "ثبت تیکت"
                      )}
                    </button>
                  </div>
                </form>
              </div>
            ) : activeTicket ? (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-dark-500">
                      {activeTicket.subject}
                    </h2>
                    <button
                      onClick={() => setActiveTicket(null)}
                      className="text-dark-400 hover:text-dark-600"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                  </div>
                  
                  <div className="flex flex-wrap gap-3 mb-4">
                    {getStatusBadge(activeTicket.status)}
                    {getPriorityBadge(activeTicket.priority)}
                    <span className="bg-gray-50 text-gray-600 text-xs rounded-full px-2 py-1">
                      {activeTicket.category === "general" ? "عمومی" :
                       activeTicket.category === "account" ? "حساب کاربری" :
                       activeTicket.category === "financial" ? "مالی" :
                       activeTicket.category === "technical" ? "فنی" :
                       activeTicket.category === "delivery" ? "تحویل فیزیکی" :
                       activeTicket.category}
                    </span>
                    <span className="bg-gray-50 text-gray-600 text-xs rounded-full px-2 py-1">
                      تاریخ: {formatDate(activeTicket.created_at)}
                    </span>
                  </div>
                  
                  <div className="border border-gray-100 rounded-xl p-4 bg-gray-50 mb-6">
                    <p className="text-dark-500 leading-relaxed">
                      {activeTicket.message}
                    </p>
                  </div>
                  
                  <h3 className="font-bold text-dark-500 mb-4">گفتگو</h3>
                  
                  <div className="space-y-4 mb-6">
                    {activeTicket.responses.map((response) => (
                      <div 
                        key={response.id} 
                        className={`p-4 rounded-xl ${
                          response.is_from_support 
                            ? "bg-primary/10 mr-auto ml-0" 
                            : "bg-gray-50 ml-auto mr-0"
                        } max-w-[80%]`}
                      >
                        <p className="text-dark-500 leading-relaxed mb-2">
                          {response.message}
                        </p>
                        <div className="flex justify-between items-center text-xs text-dark-300">
                          <span>
                            {response.is_from_support ? "پشتیبانی" : "شما"}
                          </span>
                          <span>
                            {formatDate(response.created_at)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {activeTicket.status !== "closed" && (
                    <form onSubmit={handleSubmitResponse} className="space-y-4">
                      <div>
                        <label htmlFor="newResponse" className="block text-dark-500 mb-2">
                          پاسخ شما
                        </label>
                        <textarea
                          id="newResponse"
                          value={newResponse}
                          onChange={(e) => setNewResponse(e.target.value)}
                          className="bg-white w-full border border-gray-300 rounded-xl h-28 p-4 focus:outline-none resize-none"
                          required
                        ></textarea>
                      </div>
                      
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={isProcessing || !newResponse.trim()}
                          className="bg-primary text-white rounded-xl py-3 px-6 flex items-center"
                        >
                          {isProcessing ? (
                            <>
                              <Loader2 className="h-5 w-5 ml-2 animate-spin" />
                              در حال ارسال...
                            </>
                          ) : (
                            "ارسال پاسخ"
                          )}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {tickets.length === 0 ? (
                  <div className="bg-white rounded-2xl shadow-sm p-8 text-center">
                    <MessageCircle className="w-12 h-12 mx-auto mb-4 text-primary/50" />
                    <h2 className="text-lg font-bold text-dark-500 mb-2">هیچ تیکتی یافت نشد</h2>
                    <p className="text-dark-300 mb-6">
                      هنوز هیچ تیکت پشتیبانی ایجاد نکرده‌اید.
                    </p>
                    <button
                      onClick={() => setShowNewTicketForm(true)}
                      className="bg-primary text-white rounded-xl py-2 px-6 inline-flex items-center"
                    >
                      <PlusCircle className="w-5 h-5 ml-2" />
                      ایجاد تیکت جدید
                    </button>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl shadow-sm divide-y">
                    {tickets.map((ticket) => (
                      <div 
                        key={ticket.id}
                        className="p-6 hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => setActiveTicket(ticket)}
                      >
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                          <div>
                            <h3 className="font-bold text-dark-500 mb-1">
                              {ticket.subject}
                            </h3>
                            <p className="text-dark-400 text-sm line-clamp-1 mb-2">
                              {ticket.message}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {getStatusBadge(ticket.status)}
                              {getPriorityBadge(ticket.priority)}
                              <span className="text-dark-300 text-xs">
                                {formatDate(ticket.updated_at)}
                              </span>
                            </div>
                          </div>
                          <div className="md:text-left">
                            <span className="text-primary text-sm flex items-center gap-1">
                              <MessageCircle className="w-4 h-4" />
                              {ticket.responses.length} پاسخ
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
