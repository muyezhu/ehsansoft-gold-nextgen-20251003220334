"use client";

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, X, Bell, User, LogOut } from 'lucide-react';
import { cn } from '../lib/utils';

export const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false); // This would normally come from an auth context
  const [isScrolled, setIsScrolled] = useState(false);
  
  const userMenuRef = useRef<HTMLDivElement>(null);
  const userButtonRef = useRef<HTMLButtonElement>(null);

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  
  const toggleUserMenu = () => setIsUserMenuOpen(!isUserMenuOpen);
  
  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        userMenuRef.current && 
        userButtonRef.current && 
        !userMenuRef.current.contains(event.target as Node) && 
        !userButtonRef.current.contains(event.target as Node)
      ) {
        setIsUserMenuOpen(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [userMenuRef, userButtonRef]);
  
  // Add scroll effect for navbar
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);
  
  // Handle escape key for accessibility
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsUserMenuOpen(false);
        setIsMenuOpen(false);
      }
    };
    
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);
  
  return (
    <header 
      className={cn(
        "sticky top-0 z-50 transition-all duration-300",
        isScrolled ? "bg-white shadow-md" : "bg-[#eff8f4]"
      )}
    >
      <div className="flex items-center justify-between p-4 container mx-auto">
        {/* Logo */}
        <Link href="/" className="flex items-center" aria-label="ملّی گلد - صفحه اصلی">
          <span className="text-2xl font-bold text-primary">ملّی گلد</span>
        </Link>
        
        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center space-x-8 space-x-reverse" aria-label="منوی اصلی">
          <Link href="/" className="text-dark-500 hover:text-primary transition-colors">
            صفحه اصلی
          </Link>
          <Link href="/fast-buy" className="text-dark-500 hover:text-primary transition-colors">
            خرید و فروش
          </Link>
          <Link href="/trading" className="text-dark-500 hover:text-primary transition-colors">
            ترید ارزهای دیجیتال
          </Link>
          <Link href="/delivery" className="text-dark-500 hover:text-primary transition-colors">
            تحویل فیزیکی
          </Link>
          <Link href="/blog" className="text-dark-500 hover:text-primary transition-colors">
            وبلاگ
          </Link>
          <Link href="/about-us" className="text-dark-500 hover:text-primary transition-colors">
            درباره ما
          </Link>
          <Link href="/contact-us" className="text-dark-500 hover:text-primary transition-colors">
            تماس با ما
          </Link>
        </nav>
        
        {/* User Actions */}
        <div className="flex items-center space-x-4 space-x-reverse">
          {isAuthenticated ? (
            <>
              {/* Notification Bell */}
              <button 
                className="relative bg-secondary w-8 h-8 rounded-lg flex items-center justify-center"
                aria-label="اعلان‌ها"
                aria-haspopup="true"
                aria-expanded="false"
              >
                <Bell className="w-5 h-5 text-white" aria-hidden="true" />
                <span 
                  className="absolute top-[-6px] right-[-6px] w-[18px] h-[18px] pt-0.5 bg-danger flex items-center justify-center rounded-full text-sm text-white"
                  aria-label="2 اعلان جدید"
                >
                  2
                </span>
              </button>
              
              {/* User Menu */}
              <div className="relative">
                <button 
                  ref={userButtonRef}
                  onClick={toggleUserMenu}
                  className="bg-primary w-8 h-8 rounded-lg flex items-center justify-center"
                  aria-label="منوی کاربر"
                  aria-haspopup="true"
                  aria-expanded={isUserMenuOpen}
                  data-testid="user-menu-button"
                >
                  <User className="w-5 h-5 text-white" aria-hidden="true" />
                </button>
                
                {isUserMenuOpen && (
                  <div 
                    ref={userMenuRef}
                    className="absolute left-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 z-10"
                    role="menu"
                    aria-orientation="vertical"
                    aria-labelledby="user-menu-button"
                  >
                    <Link 
                      href="/wallet/gold" 
                      className="block px-4 py-2 text-dark-500 hover:bg-gray-100"
                      role="menuitem"
                    >
                      کیف پول طلا
                    </Link>
                    <Link 
                      href="/wallet/irt" 
                      className="block px-4 py-2 text-dark-500 hover:bg-gray-100"
                      role="menuitem"
                    >
                      کیف پول تومان
                    </Link>
                    <Link 
                      href="/security" 
                      className="block px-4 py-2 text-dark-500 hover:bg-gray-100"
                      role="menuitem"
                    >
                      تنظیمات امنیتی
                    </Link>
                    <button 
                      className="flex items-center w-full px-4 py-2 text-danger hover:bg-gray-100"
                      role="menuitem"
                    >
                      <LogOut className="w-4 h-4 ml-2" aria-hidden="true" />
                      خروج
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link 
              href="/account/login" 
              className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
            >
              ورود / ثبت‌نام
            </Link>
          )}
          
          {/* Mobile Menu Button */}
          <button 
            onClick={toggleMenu}
            className="md:hidden bg-primary w-8 h-8 rounded-lg flex items-center justify-center"
            aria-label={isMenuOpen ? "بستن منو" : "باز کردن منو"}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            data-testid="mobile-menu-button"
          >
            {isMenuOpen ? (
              <X className="w-5 h-5 text-white" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5 text-white" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
      
      {/* Mobile Menu */}
      <div 
        id="mobile-menu"
        className={cn(
          "md:hidden bg-white overflow-hidden transition-all duration-300 ease-in-out",
          isMenuOpen ? "max-h-[300px] opacity-100" : "max-h-0 opacity-0"
        )}
        aria-hidden={!isMenuOpen}
        data-testid="sidebar"
      >
        <nav className="flex flex-col p-4" aria-label="منوی موبایل">
          <Link href="/" className="py-2 text-dark-500 hover:text-primary transition-colors">
            صفحه اصلی
          </Link>
          <Link href="/fast-buy" className="py-2 text-dark-500 hover:text-primary transition-colors">
            خرید و فروش
          </Link>
          <Link href="/trading" className="py-2 text-dark-500 hover:text-primary transition-colors">
            ترید ارزهای دیجیتال
          </Link>
          <Link href="/delivery" className="py-2 text-dark-500 hover:text-primary transition-colors">
            تحویل فیزیکی
          </Link>
          <Link href="/blog" className="py-2 text-dark-500 hover:text-primary transition-colors">
            وبلاگ
          </Link>
          <Link href="/about-us" className="py-2 text-dark-500 hover:text-primary transition-colors">
            درباره ما
          </Link>
          <Link href="/contact-us" className="py-2 text-dark-500 hover:text-primary transition-colors">
            تماس با ما
          </Link>
        </nav>
      </div>
    </header>
  );
}; 