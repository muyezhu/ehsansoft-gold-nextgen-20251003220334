"use client";

import { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { ThemeToggle } from '../ui/ThemeToggle';
import Link from 'next/link';
import { Bell, User } from 'lucide-react';

interface ResponsiveLayoutProps {
  children: React.ReactNode;
}

export function ResponsiveLayout({ children }: ResponsiveLayoutProps) {
  const [isMobileView, setIsMobileView] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Check window size on mount and resize
  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobileView(window.innerWidth < 1024);
    };

    // Initial check
    checkScreenSize();

    // Listen for window resize
    window.addEventListener('resize', checkScreenSize);

    // Cleanup
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  return (
    <div className="flex min-h-screen bg-muted/30">
      {/* Sidebar - hidden on mobile */}
      {!isMobileView && (
        <Sidebar 
          className="h-screen sticky top-0 hidden lg:block" 
          collapsed={sidebarCollapsed} 
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)} 
        />
      )}

      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-background border-b border-border px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              {/* Mobile menu button */}
              {isMobileView && <MobileNav className="ml-2" />}
              
              {/* Logo */}
              <Link href="/" className="text-xl font-bold text-primary lg:hidden">
                ملی گلد
              </Link>
            </div>

            <div className="flex items-center gap-3">
              {/* Theme toggle */}
              <ThemeToggle variant="icon" className="hidden sm:block" />
              
              {/* Notifications */}
              <button 
                className="p-2 rounded-full hover:bg-muted transition-colors relative"
                aria-label="اعلان‌ها"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute top-0 right-0 w-2 h-2 bg-primary rounded-full"></span>
              </button>
              
              {/* User menu */}
              <Link 
                href="/profile" 
                className="flex items-center gap-2 p-1.5 rounded-full hover:bg-muted transition-colors"
              >
                <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                  <User className="h-5 w-5 text-muted-foreground" />
                </div>
                <span className="font-medium hidden md:block">کاربر ملی گلد</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 p-4 md:p-6">
          {children}
        </main>

        {/* Footer - show on mobile only */}
        {isMobileView && (
          <footer className="sticky bottom-0 bg-background border-t border-border p-2">
            <MobileFooterNav />
          </footer>
        )}
      </div>
    </div>
  );
}

// Mobile footer navigation
function MobileFooterNav() {
  const navItems = [
    { href: '/dashboard', label: 'داشبورد', icon: '🏠' },
    { href: '/wallet', label: 'کیف پول', icon: '💰' },
    { href: '/trading', label: 'معاملات', icon: '📊' },
    { href: '/profile', label: 'پروفایل', icon: '👤' },
  ];

  return (
    <div className="flex justify-around items-center">
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="flex flex-col items-center p-2"
        >
          <span className="text-xl">{item.icon}</span>
          <span className="text-xs mt-1">{item.label}</span>
        </Link>
      ))}
    </div>
  );
} 