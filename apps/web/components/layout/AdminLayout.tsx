'use client';

import React, { useState } from 'react';
import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth0 } from '../../hooks/useAuth0';
import { AdminGuard } from '../admin/AdminGuard';
import UserMenu from './UserMenu';
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Settings,
  ShoppingBag,
  Bell,
  CreditCard,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface AdminLayoutProps {
  children: ReactNode;
}

interface SidebarItem {
  name: string;
  href: string;
  icon: React.ReactNode;
  children?: {
    name: string;
    href: string;
  }[];
}

const sidebarItems: SidebarItem[] = [
  {
    name: 'Dashboard',
    href: '/admin',
    icon: <LayoutDashboard className="h-5 w-5" />,
  },
  {
    name: 'Users',
    href: '/admin/users',
    icon: <Users className="h-5 w-5" />,
    children: [
      { name: 'All Users', href: '/admin/users' },
      { name: 'KYC Verification', href: '/admin/users/kyc' },
    ],
  },
  {
    name: 'Orders',
    href: '/admin/orders',
    icon: <ShoppingBag className="h-5 w-5" />,
    children: [
      { name: 'All Orders', href: '/admin/orders' },
      { name: 'Pending', href: '/admin/orders?status=pending' },
      { name: 'Completed', href: '/admin/orders?status=completed' },
      { name: 'Rejected', href: '/admin/orders?status=rejected' },
    ],
  },
  {
    name: 'Payments',
    href: '/admin/payments',
    icon: <CreditCard className="h-5 w-5" />,
  },
  {
    name: 'Analytics',
    href: '/admin/analytics',
    icon: <BarChart3 className="h-5 w-5" />,
  },
  {
    name: 'Settings',
    href: '/admin/settings',
    icon: <Settings className="h-5 w-5" />,
  },
];

export default function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const toggleExpand = (name: string) => {
    setExpandedItems((prev) =>
      prev.includes(name)
        ? prev.filter((item) => item !== name)
        : [...prev, name]
    );
  };

  return (
    <AdminGuard requiredPermissions={['admin:access']}>
      <div className="flex h-screen bg-gray-100">
        {/* Mobile sidebar backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 lg:hidden"
            onClick={toggleSidebar}
          />
        )}

        {/* Sidebar */}
        <div
          className={cn(
            "fixed inset-y-0 left-0 z-50 w-64 transform bg-white transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="flex h-16 items-center justify-between border-b px-4">
            <Link href="/admin" className="flex items-center">
              <span className="text-xl font-bold text-blue-600">
                MelliGold Admin
              </span>
            </Link>
            <button
              className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-900 lg:hidden"
              onClick={toggleSidebar}
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <nav className="mt-5 h-[calc(100vh-4rem)] overflow-y-auto px-2">
            <ul className="space-y-1">
              {sidebarItems.map((item) => (
                <li key={item.name}>
                  {item.children ? (
                    <div>
                      <button
                        onClick={() => toggleExpand(item.name)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium",
                          pathname.startsWith(item.href)
                            ? "bg-blue-50 text-blue-600"
                            : "text-gray-700 hover:bg-gray-100"
                        )}
                      >
                        <div className="flex items-center">
                          {item.icon}
                          <span className="ml-3">{item.name}</span>
                        </div>
                        {expandedItems.includes(item.name) ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </button>
                      {expandedItems.includes(item.name) && (
                        <ul className="mt-1 space-y-1 pl-10">
                          {item.children.map((child) => (
                            <li key={child.name}>
                              <Link
                                href={child.href}
                                className={cn(
                                  "block rounded-md px-3 py-2 text-sm font-medium",
                                  pathname === child.href
                                    ? "bg-blue-50 text-blue-600"
                                    : "text-gray-700 hover:bg-gray-100"
                                )}
                              >
                                {child.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : (
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center rounded-md px-3 py-2 text-sm font-medium",
                        pathname === item.href
                          ? "bg-blue-50 text-blue-600"
                          : "text-gray-700 hover:bg-gray-100"
                      )}
                    >
                      {item.icon}
                      <span className="ml-3">{item.name}</span>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Main content */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Header */}
          <header className="bg-white shadow-sm">
            <div className="flex h-16 items-center justify-between px-4">
              <button
                className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-900 lg:hidden"
                onClick={toggleSidebar}
              >
                <Menu className="h-6 w-6" />
              </button>

              <div className="flex items-center space-x-4">
                <button className="relative p-1 text-gray-500 hover:text-gray-900">
                  <Bell className="h-6 w-6" />
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500"></span>
                </button>
                <UserMenu />
              </div>
            </div>
          </header>

          {/* Main content area */}
          <main className="flex-1 overflow-auto bg-gray-100 p-4">
            <div className="container mx-auto py-4">
              {children}
            </div>
          </main>
        </div>
      </div>
    </AdminGuard>
  );
} 