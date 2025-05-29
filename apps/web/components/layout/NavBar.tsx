"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSupabase } from '@/hooks/useSupabase';
import { 
  Bell, 
  ChevronDown, 
  User, 
  Menu, 
  X, 
  LogOut, 
  Settings, 
  Layout, 
  CreditCard, 
  FileText, 
  Activity, 
  Package, 
  DollarSign,
  Wallet,
  Users
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';

export default function NavBar() {
  const pathname = usePathname();
  const { user, signOut } = useSupabase();
  const [scrolled, setScrolled] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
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

  const toggleNotification = () => {
    setIsNotificationOpen(!isNotificationOpen);
  };

  const handleSignOut = async () => {
    await signOut();
    window.location.href = '/account/login';
  };

  const isActive = (path: string) => {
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
    <header 
      className={cn(
        "fixed w-full top-0 z-50 transition-all duration-300",
        scrolled 
          ? "bg-background/95 backdrop-blur-sm shadow-sm py-2 border-b" 
          : "bg-transparent py-4"
      )}
    >
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/" className="text-2xl font-bold flex items-center">
              <span className="text-primary">ملی</span>
              <span className="text-foreground">گلد</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-1 space-x-reverse">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                href={link.path}
                className={cn(
                  "px-4 py-2 rounded-md mx-1 transition-colors text-sm font-medium",
                  isActive(link.path)
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Desktop User Actions */}
          <div className="hidden md:flex items-center space-x-4 space-x-reverse">
            {/* Language Switcher */}
            <LanguageSwitcher />
            
            {/* Notification Bell */}
            <DropdownMenu
              open={isNotificationOpen}
              onOpenChange={setIsNotificationOpen}
            >
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                  <Bell className="h-5 w-5" />
                  {notifications.some(n => !n.read) && (
                    <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full"></span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>اعلان‌ها</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.length > 0 ? (
                  <>
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={cn(
                          "px-4 py-3 hover:bg-muted/50 border-b border-border last:border-0",
                          !notification.read ? "bg-primary/5" : ""
                        )}
                      >
                        <div className="flex justify-between">
                          <span className="font-medium text-foreground">{notification.title}</span>
                          <span className="text-xs text-muted-foreground">{notification.date}</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{notification.message}</p>
                      </div>
                    ))}
                    <DropdownMenuItem asChild>
                      <Link href="/notifications" className="w-full text-center text-primary text-sm cursor-pointer">
                        مشاهده همه اعلان‌ها
                      </Link>
                    </DropdownMenuItem>
                  </>
                ) : (
                  <div className="px-4 py-3 text-center text-muted-foreground">
                    اعلان جدیدی ندارید
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User Menu */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="outline" 
                    className="flex items-center gap-2"
                  >
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {user.email?.charAt(0).toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm">حساب کاربری</span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>حساب کاربری</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard" className="flex items-center cursor-pointer">
                      <Layout className="w-4 h-4 ml-2" />
                      <span>داشبورد</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/wallet" className="flex items-center cursor-pointer">
                      <Wallet className="w-4 h-4 ml-2" />
                      <span>کیف پول</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/activity" className="flex items-center cursor-pointer">
                      <Activity className="w-4 h-4 ml-2" />
                      <span>معاملات من</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/funds/increase" className="flex items-center cursor-pointer">
                      <CreditCard className="w-4 h-4 ml-2" />
                      <span>افزایش موجودی</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/referral" className="flex items-center cursor-pointer">
                      <Users className="w-4 h-4 ml-2" />
                      <span>دعوت از دوستان</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="flex items-center cursor-pointer">
                      <User className="w-4 h-4 ml-2" />
                      <span>پروفایل</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings" className="flex items-center cursor-pointer">
                      <Settings className="w-4 h-4 ml-2" />
                      <span>تنظیمات</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    className="text-destructive focus:text-destructive cursor-pointer"
                    onClick={handleSignOut}
                  >
                    <LogOut className="w-4 h-4 ml-2" />
                    <span>خروج از حساب</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild variant="default">
                <Link href="/account/login">ورود / ثبت‌نام</Link>
              </Button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-full sm:w-80">
                <SheetHeader className="text-right mb-6">
                  <SheetTitle className="flex items-center justify-center">
                    <span className="text-primary">ملی</span>
                    <span className="text-foreground">گلد</span>
                  </SheetTitle>
                  <SheetDescription>
                    سامانه خرید، فروش و نگهداری طلا
                  </SheetDescription>
                </SheetHeader>
                
                {user && (
                  <div className="flex items-center mb-6 bg-muted p-4 rounded-md">
                    <Avatar className="h-10 w-10 ml-3">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {user.email?.charAt(0).toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-medium">{user.email}</div>
                      <div className="text-xs text-muted-foreground">حساب کاربری شما</div>
                    </div>
                  </div>
                )}
                
                <nav className="flex flex-col space-y-1">
                  {navLinks.map((link) => (
                    <Link
                      key={link.path}
                      href={link.path}
                      className={cn(
                        "px-4 py-3 rounded-md transition-colors",
                        isActive(link.path)
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
                
                {user ? (
                  <div className="flex flex-col space-y-1 mt-8 border-t border-border pt-4">
                    <Link
                      href="/profile"
                      className="flex items-center px-4 py-3 rounded-md text-muted-foreground hover:bg-muted"
                    >
                      <User className="w-5 h-5 ml-3" />
                      <span>پروفایل</span>
                    </Link>
                    
                    <Link
                      href="/settings"
                      className="flex items-center px-4 py-3 rounded-md text-muted-foreground hover:bg-muted"
                    >
                      <Settings className="w-5 h-5 ml-3" />
                      <span>تنظیمات</span>
                    </Link>
                    
                    <button
                      onClick={handleSignOut}
                      className="flex items-center px-4 py-3 rounded-md text-destructive hover:bg-muted text-right w-full"
                    >
                      <LogOut className="w-5 h-5 ml-3" />
                      <span>خروج از حساب</span>
                    </button>
                  </div>
                ) : (
                  <div className="mt-8 border-t border-border pt-4">
                    <Button asChild className="w-full">
                      <Link href="/account/login">ورود / ثبت‌نام</Link>
                    </Button>
                  </div>
                )}
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
} 