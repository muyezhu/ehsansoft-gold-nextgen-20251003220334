"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Home, Wallet, TrendingUp, Bell, User, Settings } from 'lucide-react';
import { ThemeToggle } from '../ui/ThemeToggle';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';

interface MobileNavProps {
  className?: string;
}

export function MobileNav({ className = '' }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  // Close mobile menu when pathname changes
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Prevent scrolling when menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const navItems = [
    { href: '/dashboard', label: 'داشبورد', icon: Home },
    { href: '/wallet', label: 'کیف پول', icon: Wallet },
    { href: '/trading', label: 'معاملات', icon: TrendingUp },
    { href: '/notifications', label: 'اعلان‌ها', icon: Bell },
    { href: '/profile', label: 'پروفایل', icon: User },
    { href: '/security', label: 'تنظیمات امنیتی', icon: Settings },
  ];

  const toggleMenu = () => setIsOpen(!isOpen);
  const closeMenu = () => setIsOpen(false);

  const isActive = (path: string) => {
    if (path === '/') {
      return pathname === '/';
    }
    return pathname?.startsWith(path);
  };

  return (
    <div className={`block lg:hidden ${className}`}>
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        onClick={toggleMenu}
        aria-label="Toggle menu"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm">
          <div className="container mx-auto px-4 py-6">
            <div className="flex justify-between items-center mb-8">
              <Link href="/" className="text-2xl font-bold" onClick={closeMenu}>
                <span className="text-primary">ملی</span>
                <span className="text-foreground">گلد</span>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={closeMenu}
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Language Switcher */}
            <div className="flex justify-end mb-4">
              <LanguageSwitcher />
            </div>

            <nav className="flex-1">
              <ul className="space-y-4">
                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon;
                  
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={`flex items-center py-3 px-4 rounded-lg transition-colors ${
                          isActive
                            ? 'bg-primary text-primary-foreground'
                            : 'text-foreground hover:bg-muted'
                        }`}
                      >
                        <Icon className="h-5 w-5 ml-3" />
                        <span className="font-medium">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Footer */}
            <div className="mt-auto pt-6 border-t border-border">
              <div className="flex flex-col space-y-4">
                <Link
                  href="/help"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  مرکز راهنما
                </Link>
                <Link
                  href="/contact"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  تماس با ما
                </Link>
                <Link
                  href="/logout"
                  className="text-sm text-destructive hover:text-destructive/80 transition-colors"
                >
                  خروج از حساب کاربری
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 