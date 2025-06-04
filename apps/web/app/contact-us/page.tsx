"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building,
  MapPin,
  Phone,
  Mail,
  Send,
  CheckCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/Sidebar";

export default function ContactUs() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "general",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Contact information
  const contactInfo = {
    addresses: [
      {
        title: "دفتر مرکزی",
        address:
          "تهران، خیابان ولیعصر، بالاتر از میدان ونک، برج آسمان، طبقه 12",
        phone: "021-12345678",
        email: "info@melligold.com",
      },
      {
        title: "شعبه اصفهان",
        address:
          "اصفهان، خیابان چهارباغ بالا، مجتمع تجاری پارسیان، طبقه 3، واحد 302",
        phone: "031-12345678",
        email: "isfahan@melligold.com",
      },
    ],
    departments: [
      {
        name: "پشتیبانی مشتریان",
        email: "support@melligold.com",
        phone: "021-12345679",
      },
      {
        name: "روابط عمومی",
        email: "pr@melligold.com",
        phone: "021-12345680",
      },
      {
        name: "فروش",
        email: "sales@melligold.com",
        phone: "021-12345681",
      },
    ],
    workingHours: {
      weekdays: "شنبه تا چهارشنبه: ۹ صبح تا ۵ بعدازظهر",
      thursday: "پنج‌شنبه: ۹ صبح تا ۱ بعدازظهر",
      friday: "جمعه: تعطیل",
    },
  };

  // Form handling
  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      // Form validation
      if (
        !formData.name.trim() ||
        !formData.email.trim() ||
        !formData.message.trim()
      ) {
        throw new Error("لطفاً تمام فیلدهای ضروری را پر کنید");
      }

      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        throw new Error("لطفاً یک آدرس ایمیل معتبر وارد کنید");
      }

      // Send data to backend API
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "خطا در ارسال پیام");
      }

      await response.json();

      // Success
      setSuccess(true);
      setFormData({
        name: "",
        email: "",
        phone: "",
        subject: "general",
        message: "",
      });
    } catch (err: any) {
      setError(err.message || "خطا در ارسال پیام. لطفاً دوباره تلاش کنید");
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
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-dark-500">تماس با ما</h1>
              <Link
                href="/"
                className="text-primary flex items-center hover:underline"
              >
                <ArrowLeft className="h-4 w-4 ml-1" />
                بازگشت به خانه
              </Link>
            </div>

            {/* Hero Section */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden mb-8">
              <div className="relative h-48 md:h-64 bg-primary/10">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-transparent"></div>
                <div className="absolute inset-0 flex items-center p-8 md:p-12">
                  <div className="max-w-2xl">
                    <h2 className="text-2xl md:text-3xl font-bold text-dark-500 mb-4">
                      ما همیشه آماده شنیدن صدای شما هستیم
                    </h2>
                    <p className="text-dark-400 leading-relaxed">
                      تیم پشتیبانی ملی گلد در تمام روزهای هفته آماده پاسخگویی به
                      سوالات، پیشنهادات و انتقادات شما است.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              {/* Contact Form */}
              <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm p-6">
                <h2 className="text-xl font-bold text-dark-500 mb-6">
                  ارسال پیام
                </h2>

                {success ? (
                  <div className="bg-green-50 rounded-xl p-8 text-center">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
                      <CheckCircle className="h-8 w-8 text-green-600" />
                    </div>
                    <h3 className="text-lg font-bold text-dark-500 mb-2">
                      پیام شما با موفقیت ارسال شد
                    </h3>
                    <p className="text-dark-400 mb-6">
                      تیم پشتیبانی ما به زودی با شما تماس خواهد گرفت. با تشکر از
                      صبر و شکیبایی شما.
                    </p>
                    <button
                      onClick={() => setSuccess(false)}
                      className="bg-primary text-white rounded-xl py-2 px-6"
                    >
                      ارسال پیام جدید
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {error && (
                      <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center">
                        <AlertCircle className="h-5 w-5 ml-2" />
                        {error}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="name"
                          className="block text-dark-500 mb-2"
                        >
                          نام و نام خانوادگی *
                        </label>
                        <input
                          id="name"
                          name="name"
                          type="text"
                          value={formData.name}
                          onChange={handleInputChange}
                          className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                          required
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="email"
                          className="block text-dark-500 mb-2"
                        >
                          ایمیل *
                        </label>
                        <input
                          id="email"
                          name="email"
                          type="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="phone"
                          className="block text-dark-500 mb-2"
                        >
                          شماره تماس
                        </label>
                        <input
                          id="phone"
                          name="phone"
                          type="tel"
                          value={formData.phone}
                          onChange={handleInputChange}
                          className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="subject"
                          className="block text-dark-500 mb-2"
                        >
                          موضوع
                        </label>
                        <select
                          id="subject"
                          name="subject"
                          value={formData.subject}
                          onChange={handleInputChange}
                          className="bg-white w-full border border-gray-300 rounded-xl h-12 px-4 focus:outline-none"
                        >
                          <option value="general">پرسش عمومی</option>
                          <option value="support">پشتیبانی فنی</option>
                          <option value="account">حساب کاربری</option>
                          <option value="order">سفارش و خرید</option>
                          <option value="suggestion">پیشنهاد و انتقاد</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="message"
                        className="block text-dark-500 mb-2"
                      >
                        پیام شما *
                      </label>
                      <textarea
                        id="message"
                        name="message"
                        value={formData.message}
                        onChange={handleInputChange}
                        className="bg-white w-full border border-gray-300 rounded-xl h-40 p-4 focus:outline-none resize-none"
                        required
                      ></textarea>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-primary text-white rounded-xl py-3 px-6 flex items-center"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="h-5 w-5 ml-2 animate-spin" />
                            در حال ارسال...
                          </>
                        ) : (
                          <>
                            <Send className="h-5 w-5 ml-2" />
                            ارسال پیام
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Contact Information */}
              <div className="bg-white rounded-2xl shadow-sm p-6">
                <h2 className="text-xl font-bold text-dark-500 mb-6">
                  اطلاعات تماس
                </h2>

                <div className="space-y-6">
                  {/* Addresses */}
                  <div className="space-y-4">
                    {contactInfo.addresses.map((address, index) => (
                      <div key={index} className="bg-gray-50 rounded-xl p-4">
                        <h3 className="font-bold text-dark-500 mb-3 flex items-center">
                          <Building className="h-5 w-5 text-primary ml-2" />
                          {address.title}
                        </h3>

                        <div className="space-y-2">
                          <div className="flex items-start">
                            <MapPin className="h-5 w-5 text-primary mt-1 ml-2 shrink-0" />
                            <p className="text-dark-400 text-sm">
                              {address.address}
                            </p>
                          </div>

                          <div className="flex items-center">
                            <Phone className="h-5 w-5 text-primary ml-2 shrink-0" />
                            <p className="text-dark-400 text-sm">
                              {address.phone}
                            </p>
                          </div>

                          <div className="flex items-center">
                            <Mail className="h-5 w-5 text-primary ml-2 shrink-0" />
                            <p className="text-dark-400 text-sm">
                              {address.email}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Work Hours */}
                  <div className="bg-primary/5 rounded-xl p-4">
                    <h3 className="font-bold text-dark-500 mb-3">ساعات کاری</h3>
                    <ul className="space-y-2 text-dark-400 text-sm">
                      <li>{contactInfo.workingHours.weekdays}</li>
                      <li>{contactInfo.workingHours.thursday}</li>
                      <li>{contactInfo.workingHours.friday}</li>
                    </ul>
                  </div>

                  {/* Departments */}
                  <div>
                    <h3 className="font-bold text-dark-500 mb-3">
                      بخش‌های تخصصی
                    </h3>
                    <div className="space-y-3">
                      {contactInfo.departments.map((dept, index) => (
                        <div key={index} className="flex items-start">
                          <div className="w-2 h-2 rounded-full bg-primary mt-2 ml-2"></div>
                          <div>
                            <p className="text-dark-500 text-sm font-medium">
                              {dept.name}
                            </p>
                            <p className="text-dark-400 text-sm">
                              {dept.email}
                            </p>
                            <p className="text-dark-400 text-sm">
                              {dept.phone}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Map Section */}
            <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
              <h2 className="text-xl font-bold text-dark-500 mb-6">
                موقعیت ما روی نقشه
              </h2>

              <div className="relative rounded-xl overflow-hidden h-80 bg-gray-100">
                {/* Replace with actual map implementation */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <p className="text-dark-400">
                    مؤلفه نقشه در اینجا قرار خواهد گرفت
                  </p>
                </div>
              </div>
            </div>

            {/* FAQ Section */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-dark-500 mb-6">
                سوالات متداول
              </h2>

              <div className="space-y-4">
                <div className="border border-gray-200 rounded-xl p-4">
                  <h3 className="font-bold text-dark-500 mb-2">
                    چگونه می‌توانم حساب کاربری خود را فعال کنم؟
                  </h3>
                  <p className="text-dark-400">
                    پس از ثبت‌نام، یک ایمیل حاوی لینک فعال‌سازی برای شما ارسال
                    می‌شود. با کلیک روی این لینک، حساب کاربری شما فعال خواهد شد.
                  </p>
                </div>

                <div className="border border-gray-200 rounded-xl p-4">
                  <h3 className="font-bold text-dark-500 mb-2">
                    زمان پردازش و تحویل سفارشات چقدر است؟
                  </h3>
                  <p className="text-dark-400">
                    سفارشات معمولاً در عرض 1 تا 3 روز کاری پردازش می‌شوند. زمان
                    تحویل به مقصد شما بستگی دارد و معمولاً بین 2 تا 5 روز کاری
                    است.
                  </p>
                </div>

                <div className="border border-gray-200 rounded-xl p-4">
                  <h3 className="font-bold text-dark-500 mb-2">
                    چگونه می‌توانم محصولات را برگشت دهم؟
                  </h3>
                  <p className="text-dark-400">
                    برای برگشت محصول، لطفاً با پشتیبانی مشتریان تماس بگیرید.
                    محصولات باید ظرف 7 روز پس از دریافت و در شرایط اصلی
                    برگردانده شوند.
                  </p>
                </div>

                <div className="text-center mt-6">
                  <Link
                    href="/faq"
                    className="text-primary flex items-center justify-center hover:underline"
                  >
                    مشاهده تمام سوالات متداول
                    <ArrowLeft className="h-4 w-4 mr-1" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
