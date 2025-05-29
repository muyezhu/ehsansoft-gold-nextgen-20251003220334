"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Home, Wallet, TrendingUp, Bell, User, Settings } from 'lucide-react';
import { ThemeToggle } from '../ui/ThemeToggle';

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

  return (
    <div className={`block lg:hidden ${className}`}>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        aria-expanded={isOpen}
        aria-label="Toggle menu"
      >
        <Menu className="h-6 w-6" />
      </button>

      {/* Mobile menu overlay */}
      {isOpen && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50">
          <div className="fixed inset-y-0 right-0 w-full max-w-sm bg-background shadow-lg p-6 flex flex-col h-full">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <Link
                href="/"
                className="text-2xl font-bold text-primary"
                onClick={() => setIsOpen(false)}
              >
                ملی گلد
              </Link>
              <div className="flex items-center gap-4">
                <ThemeToggle variant="icon" />
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  aria-label="Close menu"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            {/* Navigation links */}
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