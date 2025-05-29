"use client";

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
  Home, 
  Wallet, 
  TrendingUp, 
  Bell, 
  User, 
  Settings, 
  HelpCircle, 
  ChevronRight, 
  ChevronLeft 
} from 'lucide-react';
import { ThemeToggle } from '../ui/ThemeToggle';

interface SidebarProps {
  className?: string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({ 
  className = '', 
  collapsed = false, 
  onToggleCollapse 
}: SidebarProps) {
  const pathname = usePathname();

  const navItems = [
    { href: '/dashboard', label: 'داشبورد', icon: Home },
    { href: '/wallet', label: 'کیف پول', icon: Wallet },
    { href: '/trading', label: 'معاملات', icon: TrendingUp },
    { href: '/notifications', label: 'اعلان‌ها', icon: Bell },
    { href: '/profile', label: 'پروفایل', icon: User },
    { href: '/security', label: 'تنظیمات امنیتی', icon: Settings },
    { href: '/help', label: 'راهنما', icon: HelpCircle },
  ];

  return (
    <aside className={`bg-background border-l border-border transition-all duration-300 flex flex-col ${collapsed ? 'w-16' : 'w-64'} ${className}`}>
      {/* Sidebar header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        {!collapsed && (
          <Link href="/" className="text-xl font-bold text-primary">
            ملی گلد
          </Link>
        )}
        <button
          onClick={onToggleCollapse}
          className="p-1.5 rounded-lg hover:bg-muted transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronLeft className="h-5 w-5" />
          ) : (
            <ChevronRight className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6">
        <ul className="space-y-1 px-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center py-2 px-3 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-foreground hover:bg-muted'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${collapsed ? '' : 'ml-3'}`} />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="p-4 mt-auto border-t border-border">
        <div className="flex items-center justify-center">
          <ThemeToggle variant={collapsed ? 'icon' : 'button'} />
        </div>
      </div>
    </aside>
  );
} 