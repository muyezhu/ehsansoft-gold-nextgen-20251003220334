"use client";

import { useState, useEffect } from "react";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";

import { 
  Package, 
  Truck, 
  Clock,
  CheckCircle, 
  CircleDot, 
  Circle, 
  Search,
  RefreshCw,
  AlertCircle,
  ClipboardCheck
} from "lucide-react";
import Link from "next/link";

export default function DeliveryTrackingPage() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<any[]>([]);
  const [activeOrder, setActiveOrder] = useState<any>(null);
  const [trackingCode, setTrackingCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Mock delivery statuses for demonstration
  const DELIVERY_STATUSES = {
    PROCESSING: "PROCESSING",
    PACKAGING: "PACKAGING",
    SHIPPED: "SHIPPED",
    DELIVERED: "DELIVERED",
    CANCELED: "CANCELED"
  };

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/delivery/orders');
        if (!res.ok) throw new Error('Failed to load orders');
        const data = await res.json();
        setOrders(data.orders);
        if (data.orders.length > 0) {
          setActiveOrder(data.orders[0]);
        }
      } catch (error) {
        console.error('Error fetching orders:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const handleTrackOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    if (!trackingCode.trim()) {
      setError("لطفاً کد رهگیری را وارد کنید");
      return;
    }
    
    const foundOrder = orders.find(order =>
      order.trackingCode?.toLowerCase() === trackingCode.toLowerCase() ||
      order.id.toLowerCase() === trackingCode.toLowerCase()
    );
    
    if (foundOrder) {
      setActiveOrder(foundOrder);
      setTrackingCode("");
    } else {
      setError("سفارشی با این کد رهگیری یافت نشد");
    }
  };

  const copyTrackingCode = (code: string) => {
    navigator.clipboard.writeText(code);
    alert("کد رهگیری کپی شد");
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case DELIVERY_STATUSES.PROCESSING:
        return <Clock className="text-primary" />;
      case DELIVERY_STATUSES.PACKAGING:
        return <Package className="text-warning" />;
      case DELIVERY_STATUSES.SHIPPED:
        return <Truck className="text-info" />;
      case DELIVERY_STATUSES.DELIVERED:
        return <CheckCircle className="text-success" />;
      case DELIVERY_STATUSES.CANCELED:
        return <AlertCircle className="text-danger" />;
      default:
        return <Circle />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case DELIVERY_STATUSES.PROCESSING:
        return "در حال پردازش";
      case DELIVERY_STATUSES.PACKAGING:
        return "در حال بسته‌بندی";
      case DELIVERY_STATUSES.SHIPPED:
        return "ارسال شده";
      case DELIVERY_STATUSES.DELIVERED:
        return "تحویل داده شده";
      case DELIVERY_STATUSES.CANCELED:
        return "لغو شده";
      default:
        return "نامشخص";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case DELIVERY_STATUSES.PROCESSING:
        return "text-primary";
      case DELIVERY_STATUSES.PACKAGING:
        return "text-warning";
      case DELIVERY_STATUSES.SHIPPED:
        return "text-info";
      case DELIVERY_STATUSES.DELIVERED:
        return "text-success";
      case DELIVERY_STATUSES.CANCELED:
        return "text-danger";
      default:
        return "text-gray-500";
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-dark-500 mb-6">پیگیری سفارشات</h1>
            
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
              
              {/* Tracking Code Search */}
              <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
                <form onSubmit={handleTrackOrder} className="flex flex-col md:flex-row gap-3">
                  <div className="flex-1">
                    <label htmlFor="trackingCode" className="block text-dark-500 mb-2">
                      کد رهگیری یا شماره سفارش
                    </label>
                    <input
                      type="text"
                      id="trackingCode"
                      className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none focus:border-primary text-dark-400"
                      placeholder="کد رهگیری را وارد کنید"
                      value={trackingCode}
                      onChange={(e) => setTrackingCode(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-primary text-white rounded-xl px-6 h-12 flex items-center justify-center mt-auto"
                  >
                    <Search className="w-5 h-5 ml-2" />
                    جستجو
                  </button>
                </form>
              </div>
              
              {loading ? (
                <div className="flex justify-center items-center h-64">
                  <RefreshCw className="w-10 h-10 text-primary animate-spin" />
                </div>
              ) : orders.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                  <div className="text-center py-12">
                    <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-dark-500 mb-2">سفارشی یافت نشد</h2>
                    <p className="text-dark-300">در حال حاضر سفارشی برای پیگیری ندارید</p>
                    <Link 
                      href="/dashboard" 
                      className="bg-primary text-white rounded-xl px-6 py-3 inline-block mt-6"
                    >
                      بازگشت به داشبورد
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Order List */}
                  <div className="lg:col-span-1">
                    <div className="bg-white rounded-2xl border border-gray-100 p-6 sticky top-24">
                      <h2 className="font-bold text-dark-500 mb-4">سفارش‌های اخیر</h2>
                      
                      <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                        {orders.map((order) => (
                          <div 
                            key={order.id}
                            className={`p-4 rounded-xl border cursor-pointer transition-colors ${
                              activeOrder?.id === order.id 
                                ? 'bg-primary/10 border-primary/25' 
                                : 'border-gray-100 hover:bg-gray-50'
                            }`}
                            onClick={() => setActiveOrder(order)}
                          >
                            <div className="flex justify-between items-start mb-2">
                              <div className="flex items-center">
                                {getStatusIcon(order.status)}
                                <span className={`font-bold mr-2 ${getStatusColor(order.status)}`}>
                                  {getStatusText(order.status)}
                                </span>
                              </div>
                              <span className="text-dark-300 text-sm">
                                {formatDate(order.createdAt)}
                              </span>
                            </div>
                            
                            <div className="flex justify-between items-center">
                              <div>
                                <p className="text-sm text-dark-400">سفارش: {order.id}</p>
                                <p className="text-sm text-dark-300">
                                  {order.goldAmount} گرم طلا
                                </p>
                              </div>
                              
                              <button 
                                className="bg-gray-100 p-2 rounded-lg hover:bg-gray-200 transition"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyTrackingCode(order.trackingCode ?? '');
                                }}
                                title="کپی کد رهگیری"
                              >
                                <ClipboardCheck className="w-4 h-4 text-dark-400" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  {/* Order Details */}
                  {activeOrder && (
                    <div className="lg:col-span-2">
                      <div className="bg-white rounded-2xl border border-gray-100 p-6">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 pb-6 border-b border-gray-100">
                          <div>
                            <h2 className="font-bold text-xl text-dark-500">سفارش {activeOrder.id}</h2>
                            <p className="text-dark-300 mt-1">
                              تاریخ سفارش: {formatDate(activeOrder.createdAt)}
                            </p>
                          </div>
                          <div className="mt-4 sm:mt-0">
                            <div className={`px-4 py-2 rounded-full ${
                              activeOrder.status === DELIVERY_STATUSES.DELIVERED 
                                ? 'bg-success/10 text-success' 
                                : activeOrder.status === DELIVERY_STATUSES.CANCELED 
                                ? 'bg-danger/10 text-danger'
                                : 'bg-primary/10 text-primary'
                            }`}>
                              {getStatusText(activeOrder.status)}
                            </div>
                          </div>
                        </div>
                        
                        {/* Order Info */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                          <div className="p-4 rounded-xl bg-gray-50">
                            <h3 className="font-bold text-dark-500 mb-2">اطلاعات سفارش</h3>
                            <div className="space-y-2">
                              <div className="flex justify-between">
                                <span className="text-dark-300">مقدار طلا:</span>
                                <span className="text-dark-500 font-bold">{activeOrder.goldAmount} گرم</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-dark-300">کد رهگیری:</span>
                                <div className="flex items-center">
                                  <span className="text-dark-500">{activeOrder.trackingCode}</span>
                                  <button 
                                    className="mr-2 text-primary"
                                    onClick={() => copyTrackingCode(activeOrder.trackingCode ?? '')}
                                  >
                                    <ClipboardCheck className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="p-4 rounded-xl bg-gray-50">
                            <h3 className="font-bold text-dark-500 mb-2">اطلاعات تحویل</h3>
                            <div className="space-y-2">
                              {activeOrder.status === DELIVERY_STATUSES.DELIVERED ? (
                                <div className="flex justify-between">
                                  <span className="text-dark-300">تاریخ تحویل:</span>
                                  <span className="text-success font-bold">
                                    {formatDate(activeOrder.deliveryDate)}
                                  </span>
                                </div>
                              ) : (
                                <div className="flex justify-between">
                                  <span className="text-dark-300">تاریخ تخمینی تحویل:</span>
                                  <span className="text-primary font-bold">
                                    {formatDate(activeOrder.estimatedDelivery)}
                                  </span>
                                </div>
                              )}
                              <div className="flex justify-between">
                                <span className="text-dark-300">شیوه تحویل:</span>
                                <span className="text-dark-500">پست سفارشی</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Tracking Timeline */}
                        <div>
                          <h3 className="font-bold text-dark-500 mb-4">وضعیت ارسال</h3>
                          <div className="space-y-6">
                            {activeOrder.updates.map((update: any, index: number) => (
                              <div key={index} className="relative">
                                {/* Connector Line */}
                                {index < activeOrder.updates.length - 1 && (
                                  <div className="absolute top-7 bottom-0 right-4 w-0.5 bg-gray-200"></div>
                                )}
                                
                                <div className="flex">
                                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-white z-10 ml-4">
                                    {index === 0 ? (
                                      <CircleDot className={`w-5 h-5 ${getStatusColor(update.status)}`} />
                                    ) : (
                                      getStatusIcon(update.status)
                                    )}
                                  </div>
                                  
                                  <div className="flex-1">
                                    <div className="flex justify-between items-center mb-1">
                                      <h4 className={`font-bold ${getStatusColor(update.status)}`}>
                                        {getStatusText(update.status)}
                                      </h4>
                                      <span className="text-dark-300 text-sm">
                                        {formatDate(update.timestamp)}
                                      </span>
                                    </div>
                                    <p className="text-dark-300 text-sm">{update.note}</p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 