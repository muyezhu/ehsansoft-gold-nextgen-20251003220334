"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Wallet, 
  CreditCard, 
  Gift, 
  BarChart3, 
  UserPlus, 
  TruckIcon, 
  Settings, 
  HelpCircle,
  LogOut,
  ChevronDown,
  ChevronUp,
  X
} from 'lucide-react';
import { cn } from '../lib/utils';

interface SidebarItemProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  hasSubmenu?: boolean;
  submenuItems?: Array<{ href: string; label: string }>;
  pathname: string;
}

const SidebarItem = ({ 
  href, 
  icon, 
  label, 
  isActive, 
  hasSubmenu = false, 
  submenuItems = [],
  pathname
}: SidebarItemProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const submenuId = `submenu-${label.toLowerCase().replace(/\s+/g, '-')}`;
  
  const toggleSubmenu = (e: React.MouseEvent) => {
    if (hasSubmenu) {
      e.preventDefault();
      setIsOpen(!isOpen);
    }
  };
  
  return (
    <div className="mb-1">
      <Link 
        href={hasSubmenu ? '#' : href}
        onClick={toggleSubmenu}
        className={cn(
          "flex items-center justify-between py-3 px-4 rounded-lg transition-colors",
          isActive ? 'bg-primary text-white' : 'text-dark-500 hover:bg-gray-100'
        )}
        aria-current={isActive ? 'page' : undefined}
        aria-expanded={hasSubmenu ? isOpen : undefined}
        aria-controls={hasSubmenu ? submenuId : undefined}
        role={hasSubmenu ? 'button' : undefined}
      >
        <div className="flex items-center gap-3">
          <span className="shrink-0" aria-hidden="true">{icon}</span>
          <span>{label}</span>
        </div>
        {hasSubmenu && (
          <span className="text-current" aria-hidden="true">
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        )}
      </Link>
      
      {hasSubmenu && (
        <div 
          id={submenuId}
          className={cn(
            "mr-6 mt-1 border-r pr-3 border-gray-200 overflow-hidden transition-all duration-300 ease-in-out",
            isOpen ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
          )}
        >
          {submenuItems.map((item) => (
            <Link 
              key={item.href}
              href={item.href}
              className="flex items-center py-2 px-4 text-dark-500 hover:text-primary transition-colors"
              aria-current={pathname === item.href ? 'page' : undefined}
            >
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export const Sidebar = () => {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [windowWidth, setWindowWidth] = useState(0);
  
  // Handle responsive behavior
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };
    
    // Set initial width
    handleResize();
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Close sidebar when navigating on mobile
  useEffect(() => {
    if (windowWidth < 768) {
      setIsMobileOpen(false);
    }
  }, [pathname, windowWidth]);
  
  // Custom classes based on screen size
  const isMobile = windowWidth > 0 && windowWidth < 768;
  
  return (
    <>
      {/* Mobile overlay */}
      {isMobile && isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-[99]" 
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}
      
      <aside 
        className={cn(
          "bg-white h-full fixed top-0 z-[100] overflow-y-auto transition-all duration-300",
          isMobile 
            ? `w-[80%] max-w-[320px] ${isMobileOpen ? 'right-0' : '-right-[320px]'}` 
            : 'w-[280px] right-0 shadow-sm'
        )}
        aria-label="サイドバー"
        data-testid="sidebar"
      >
        <div className="sticky top-0 bg-white z-10">
          <div className="p-4 border-b flex justify-between items-center">
            <Link href="/" className="font-bold text-primary text-xl">
              ملّی گلد
            </Link>
            
            {isMobile && (
              <button 
                onClick={() => setIsMobileOpen(false)}
                className="p-2 rounded-full hover:bg-gray-100"
                aria-label="بستن منو"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
        
        <div className="p-4">
          <nav className="flex flex-col" aria-label="منوی اصلی">
            <SidebarItem 
              href="/wallet/gold" 
              icon={<Wallet className="w-5 h-5" />} 
              label="کیف پول" 
              isActive={pathname.startsWith('/wallet')}
              hasSubmenu={true}
              submenuItems={[
                { href: '/wallet/gold', label: 'کیف پول طلا' },
                { href: '/wallet/irt', label: 'کیف پول تومان' },
              ]}
              pathname={pathname}
            />
            
            <SidebarItem 
              href="/fast-buy" 
              icon={<BarChart3 className="w-5 h-5" />} 
              label="خرید و فروش" 
              isActive={pathname === '/fast-buy' || pathname === '/time-buy'}
              hasSubmenu={true}
              submenuItems={[
                { href: '/fast-buy', label: 'خرید و فروش سریع' },
                { href: '/time-buy', label: 'خرید و فروش زمانی' },
              ]}
              pathname={pathname}
            />
            
            <SidebarItem 
              href="/trading" 
              icon={<BarChart3 className="w-5 h-5" />} 
              label="ترید ارزهای دیجیتال" 
              isActive={pathname === '/trading'}
              pathname={pathname}
            />
            
            <SidebarItem 
              href="/cards" 
              icon={<CreditCard className="w-5 h-5" />} 
              label="کارت‌های بانکی" 
              isActive={pathname === '/cards'}
              pathname={pathname}
            />
            
            <SidebarItem 
              href="/funds/increase" 
              icon={<CreditCard className="w-5 h-5" />} 
              label="امور مالی" 
              isActive={pathname.startsWith('/funds')}
              hasSubmenu={true}
              submenuItems={[
                { href: '/funds/increase', label: 'افزایش موجودی' },
                { href: '/funds/withdraw', label: 'برداشت وجه' },
                { href: '/funds/history', label: 'تاریخچه تراکنش‌ها' },
              ]}
              pathname={pathname}
            />
            
            <SidebarItem 
              href="/delivery" 
              icon={<TruckIcon className="w-5 h-5" />} 
              label="تحویل فیزیکی" 
              isActive={pathname === '/delivery'}
              pathname={pathname}
            />
            
            <SidebarItem 
              href="/referral" 
              icon={<UserPlus className="w-5 h-5" />} 
              label="دعوت از دوستان" 
              isActive={pathname === '/referral'}
              pathname={pathname}
            />
            
            <SidebarItem 
              href="/gift" 
              icon={<Gift className="w-5 h-5" />} 
              label="کدهای هدیه" 
              isActive={pathname === '/gift'}
              pathname={pathname}
            />
            
            <SidebarItem 
              href="/ticket" 
              icon={<HelpCircle className="w-5 h-5" />} 
              label="پشتیبانی" 
              isActive={pathname === '/ticket'}
              pathname={pathname}
            />
            
            <SidebarItem 
              href="/security" 
              icon={<Settings className="w-5 h-5" />} 
              label="تنظیمات امنیتی" 
              isActive={pathname === '/security'}
              pathname={pathname}
            />
            
            <div className="mt-8 border-t pt-4">
              <button 
                className="flex items-center gap-3 w-full py-3 px-4 text-danger hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="خروج از حساب کاربری"
              >
                <LogOut className="w-5 h-5" aria-hidden="true" />
                <span>خروج از حساب کاربری</span>
              </button>
            </div>
          </nav>
        </div>
      </aside>
      
      {/* Mobile toggle button - should be placed in the main layout where the sidebar is used */}
      {isMobile && (
        <button
          onClick={() => setIsMobileOpen(true)}
          className="fixed bottom-4 left-4 z-[90] bg-primary text-white p-3 rounded-full shadow-lg"
          aria-label="باز کردن منو"
          aria-expanded={isMobileOpen}
          aria-controls="mobile-sidebar"
        >
          <BarChart3 className="w-6 h-6" />
        </button>
      )}
    </>
  );
}; 