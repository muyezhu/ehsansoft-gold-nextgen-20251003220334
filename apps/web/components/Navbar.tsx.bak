"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSupabase } from '../hooks/useSupabase';
import { 
  Bell, ChevronDown, User, Menu, X, LogOut, Settings, 
  Layout, CreditCard, FileText, Activity, Package, DollarSign
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const { user, signOut } = useSupabase();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileUserMenuOpen, setIsMobileUserMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      title: 'خرید طلا موفقیت‌آمیز',
      message: 'خرید ۰.۵ گرم طلا با موفقیت انجام شد.',
      date: '۱۵ دقیقه پیش',
      read: false
    },
    {
      id: 2,
      title: 'افزایش موجودی',
      message: 'واریز ۲ میلیون تومان به کیف پول با موفقیت انجام شد.',
      date: '۲ ساعت پیش',
      read: true
    }
  ]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
    if (isUserMenuOpen) setIsUserMenuOpen(false);
    if (isNotificationOpen) setIsNotificationOpen(false);
  };

  const toggleUserMenu = () => {
    setIsUserMenuOpen(!isUserMenuOpen);
    if (isNotificationOpen) setIsNotificationOpen(false);
  };

  const toggleMobileUserMenu = () => {
    setIsMobileUserMenuOpen(!isMobileUserMenuOpen);
  };

  const toggleNotification = () => {
    setIsNotificationOpen(!isNotificationOpen);
    if (isUserMenuOpen) setIsUserMenuOpen(false);
  };

  const handleSignOut = async () => {
    await signOut();
    window.location.href = '/account/login';
  };

  const isActive = (path) => {
    if (path === '/') {
      return pathname === '/';
    }
    return pathname?.startsWith(path);
  };

  const navLinks = [
    { path: '/', label: 'صفحه اصلی' },
    { path: '/wallet/gold', label: 'کیف پول طلا' },
    { path: '/wallet/irt', label: 'کیف پول تومانی' },
    { path: '/trading', label: 'خرید و فروش' },
    { path: '/delivery', label: 'تحویل فیزیکی' },
  ];

  return (
    <>
      <header 
        className={`fixed w-full top-0 z-50 transition-all duration-300 ${
          scrolled 
            ? 'bg-white shadow-md py-2' 
            : 'bg-transparent py-4'
        }`}
      >
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center">
            {/* Logo */}
            <div className="flex items-center">
              <a href="/" className="text-2xl font-bold text-dark flex items-center">
                <span className="text-primary">ملی</span>گلد
              </a>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex space-x-1 space-x-reverse">
              {navLinks.map((link) => (
                <a
                  key={link.path}
                  href={link.path}
                  className={`px-4 py-2 rounded-lg mx-1 transition-colors ${
                    isActive(link.path)
                      ? 'bg-primary/10 text-primary font-medium'
                      : 'text-dark-400 hover:bg-gray-100'
                  }`}
                >
                  {link.label}
                </a>
              ))}
            </nav>

            {/* Desktop User Actions */}
            <div className="hidden md:flex items-center space-x-4 space-x-reverse">
              {/* Notification Bell */}
              <div className="relative">
                <button
                  onClick={toggleNotification}
                  className="p-2 rounded-full hover:bg-gray-100"
                >
                  <Bell className="w-5 h-5 text-dark-400" />
                  {notifications.some(n => !n.read) && (
                    <span className="absolute top-1 left-1 w-2 h-2 bg-primary rounded-full"></span>
                  )}
                </button>

                {/* Notification Dropdown */}
                {isNotificationOpen && (
                  <div className="absolute left-0 mt-2 w-80 bg-white rounded-xl shadow-lg py-2 text-right origin-top-left ring-1 ring-black ring-opacity-5">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <h3 className="font-bold text-dark">اعلان‌ها</h3>
                    </div>
                    {notifications.length > 0 ? (
                      <>
                        {notifications.map((notification) => (
                          <div
                            key={notification.id}
                            className={`px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-0 ${
                              !notification.read ? 'bg-primary/5' : ''
                            }`}
                          >
                            <div className="flex justify-between">
                              <span className="font-bold text-dark">{notification.title}</span>
                              <span className="text-xs text-dark-300">{notification.date}</span>
                            </div>
                            <p className="text-sm text-dark-400 mt-1">{notification.message}</p>
                          </div>
                        ))}
                        <a
                          href="/notifications"
                          className="block px-4 py-2 text-center text-primary text-sm hover:bg-gray-50"
                        >
                          مشاهده همه اعلان‌ها
                        </a>
                      </>
                    ) : (
                      <div className="px-4 py-3 text-center text-dark-300">
                        اعلان جدیدی ندارید
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* User Menu */}
              {user ? (
                <div className="relative">
                  <button
                    onClick={toggleUserMenu}
                    className="flex items-center space-x-2 space-x-reverse bg-gray-100 hover:bg-gray-200 rounded-full px-3 py-1.5"
                  >
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="w-4 h-4 text-primary" />
                    </div>
                    <span className="text-dark text-sm font-medium">حساب کاربری</span>
                    <ChevronDown className="w-4 h-4 text-dark-400" />
                  </button>

                  {isUserMenuOpen && (
                    <div className="absolute left-0 mt-2 w-60 bg-white rounded-xl shadow-lg py-2 text-right z-10 origin-top-left ring-1 ring-black ring-opacity-5">
                      <a
                        href="/dashboard"
                        className="flex items-center px-4 py-2 text-dark hover:bg-gray-50"
                      >
                        <Layout className="w-5 h-5 ml-3 text-dark-400" />
                        <span>داشبورد</span>
                      </a>
                      <a
                        href="/funds/history"
                        className="flex items-center px-4 py-2 text-dark hover:bg-gray-50"
                      >
                        <Activity className="w-5 h-5 ml-3 text-dark-400" />
                        <span>تاریخچه تراکنش‌ها</span>
                      </a>
                      <a
                        href="/cards"
                        className="flex items-center px-4 py-2 text-dark hover:bg-gray-50"
                      >
                        <CreditCard className="w-5 h-5 ml-3 text-dark-400" />
                        <span>کارت‌های بانکی</span>
                      </a>
                      <a
                        href="/settings"
                        className="flex items-center px-4 py-2 text-dark hover:bg-gray-50"
                      >
                        <Settings className="w-5 h-5 ml-3 text-dark-400" />
                        <span>تنظیمات</span>
                      </a>
                      <hr className="my-1 border-gray-100" />
                      <button
                        onClick={handleSignOut}
                        className="flex items-center px-4 py-2 text-red-500 hover:bg-gray-50 w-full text-right"
                      >
                        <LogOut className="w-5 h-5 ml-3" />
                        <span>خروج از حساب</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center space-x-2 space-x-reverse">
                  <a
                    href="/account/login"
                    className="px-4 py-2 bg-white border border-gray-100 rounded-lg text-dark-500 hover:bg-gray-50 transition-colors"
                  >
                    ورود
                  </a>
                  <a
                    href="/account/register"
                    className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
                  >
                    ثبت‌نام
                  </a>
                </div>
              )}
            </div>

            {/* Mobile Menu Button */}
            <div className="flex md:hidden items-center space-x-3 space-x-reverse">
              {user && (
                <button
                  onClick={toggleMobileUserMenu}
                  className="p-2 rounded-full hover:bg-gray-100"
                >
                  <User className="w-5 h-5 text-dark-400" />
                </button>
              )}
              <button
                onClick={toggleMenu}
                className="p-2 rounded-full hover:bg-gray-100"
              >
                {isMenuOpen ? (
                  <X className="w-6 h-6 text-dark-400" />
                ) : (
                  <Menu className="w-6 h-6 text-dark-400" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Menu */}
      {isMenuOpen && (
        <div className="fixed inset-0 bg-white z-40 pt-20 pb-6 md:hidden overflow-y-auto">
          <div className="container mx-auto px-4 h-full flex flex-col">
            <nav className="flex-1">
              <ul className="space-y-1">
                {navLinks.map((link) => (
                  <li key={link.path}>
                    <a
                      href={link.path}
                      className={`block px-4 py-3 rounded-lg ${
                        isActive(link.path)
                          ? 'bg-primary/10 text-primary font-medium'
                          : 'text-dark hover:bg-gray-100'
                      }`}
                      onClick={toggleMenu}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            {!user && (
              <div className="mt-6 grid grid-cols-2 gap-3">
                <a
                  href="/account/login"
                  className="px-4 py-2 text-center bg-white border border-gray-100 rounded-lg text-dark-500 hover:bg-gray-50 transition-colors"
                >
                  ورود
                </a>
                <a
                  href="/account/register"
                  className="px-4 py-2 text-center bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
                >
                  ثبت‌نام
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile User Menu */}
      {isMobileUserMenuOpen && user && (
        <div className="fixed inset-0 bg-white z-40 pt-20 pb-6 md:hidden overflow-y-auto">
          <div className="container mx-auto px-4 h-full flex flex-col">
            <div className="flex-1">
              <ul className="space-y-1">
                <li>
                  <a
                    href="/dashboard"
                    className="flex items-center px-4 py-3 text-dark hover:bg-gray-100 rounded-lg"
                  >
                    <Layout className="w-5 h-5 ml-3 text-dark-400" />
                    <span>داشبورد</span>
                  </a>
                </li>
                <li>
                  <a
                    href="/wallet/gold"
                    className="flex items-center px-4 py-3 text-dark hover:bg-gray-100 rounded-lg"
                  >
                    <DollarSign className="w-5 h-5 ml-3 text-dark-400" />
                    <span>کیف پول طلا</span>
                  </a>
                </li>
                <li>
                  <a
                    href="/wallet/irt"
                    className="flex items-center px-4 py-3 text-dark hover:bg-gray-100 rounded-lg"
                  >
                    <CreditCard className="w-5 h-5 ml-3 text-dark-400" />
                    <span>کیف پول تومانی</span>
                  </a>
                </li>
                <li>
                  <a
                    href="/funds/history"
                    className="flex items-center px-4 py-3 text-dark hover:bg-gray-100 rounded-lg"
                  >
                    <Activity className="w-5 h-5 ml-3 text-dark-400" />
                    <span>تاریخچه تراکنش‌ها</span>
                  </a>
                </li>
                <li>
                  <a
                    href="/delivery"
                    className="flex items-center px-4 py-3 text-dark hover:bg-gray-100 rounded-lg"
                  >
                    <Package className="w-5 h-5 ml-3 text-dark-400" />
                    <span>تحویل فیزیکی</span>
                  </a>
                </li>
                <li>
                  <a
                    href="/settings"
                    className="flex items-center px-4 py-3 text-dark hover:bg-gray-100 rounded-lg"
                  >
                    <Settings className="w-5 h-5 ml-3 text-dark-400" />
                    <span>تنظیمات</span>
                  </a>
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <button
                onClick={handleSignOut}
                className="flex items-center w-full px-4 py-3 text-red-500 hover:bg-gray-100 rounded-lg"
              >
                <LogOut className="w-5 h-5 ml-3" />
                <span>خروج از حساب</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
} 