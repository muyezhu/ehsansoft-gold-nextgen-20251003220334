import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import {
  HomeIcon,
  WalletIcon,
  ShoppingBagIcon,
  TruckIcon,
  GiftIcon,
  UserIcon,
  QuestionMarkCircleIcon,
  BellIcon,
  UserGroupIcon,
  ArrowsRightLeftIcon,
  ClipboardDocumentListIcon,
  AcademicCapIcon,
  UserPlusIcon,
  ChatBubbleLeftRightIcon,
  ChevronDownIcon
} from '@heroicons/react/24/outline';

// Navigation items
const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
  {
    name: 'Wallet',
    href: '/wallet',
    icon: WalletIcon,
    children: [
      { name: 'Overview', href: '/wallet' },
      { name: 'IRT Wallet', href: '/wallet/irt' },
      { name: 'USDT Wallet', href: '/wallet/usdt' },
      { name: 'Convert', href: '/wallet/convert' },
      { name: 'Transactions', href: '/wallet/transactions' },
    ],
  },
  { name: 'Exchange', href: '/exchange', icon: ArrowsRightLeftIcon },
  { name: 'Orders', href: '/orders', icon: ClipboardDocumentListIcon },
  { name: 'Academy', href: '/academy', icon: AcademicCapIcon },
  { name: 'Referrals', href: '/referrals', icon: UserPlusIcon },
  { name: 'Support', href: '/support', icon: ChatBubbleLeftRightIcon },
];

type NavigationItem = {
  name: string;
  href: string;
  icon: React.ElementType;
  children?: { name: string; href: string }[];
};

type SidebarProps = {
  isSidebarOpen: boolean;
  closeSidebar: () => void;
};

const Sidebar = ({ isSidebarOpen, closeSidebar }: SidebarProps) => {
  const router = useRouter();
  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);

  // Toggle submenu expansion
  const toggleSubmenu = (name: string) => {
    if (expandedMenus.includes(name)) {
      setExpandedMenus(expandedMenus.filter(item => item !== name));
    } else {
      setExpandedMenus([...expandedMenus, name]);
    }
  };

  // Check if a nav item or any of its children is currently active
  const isNavItemActive = (item: NavigationItem) => {
    const currentPath = router.pathname;
    
    if (currentPath === item.href) return true;

    // Check if any child route is active
    if (item.children) {
      // Check if current path starts with the parent path (for nested routes)
      if (item.href !== '/wallet' && currentPath.startsWith(item.href)) return true;
      
      // Check exact matches for children
      return item.children.some(child => child.href === currentPath);
    }
    
    return false;
  };

  return (
    <div className={`fixed inset-y-0 left-0 z-30 w-64 bg-white shadow-md transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 ease-in-out lg:translate-x-0`}>
      {/* Logo */}
      <div className="flex items-center justify-center h-16 border-b border-gray-200">
        <Link href="/" className="flex items-center">
          <Image 
            src="/logo.svg" 
            alt="Melligold" 
            width={32} 
            height={32} 
            className="h-8 w-auto"
          />
          <span className="ml-2 text-xl font-semibold">Melligold</span>
        </Link>
      </div>
      
      {/* Nav Items */}
      <nav className="mt-6 px-4">
        <ul className="space-y-1">
          {navigation.map((item) => (
            <li key={item.name}>
              {item.children ? (
                <div>
                  <button
                    className={`flex items-center w-full px-4 py-2 rounded-md text-sm ${
                      isNavItemActive(item)
                        ? 'bg-indigo-50 text-indigo-600'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                    onClick={() => toggleSubmenu(item.name)}
                  >
                    <item.icon className="h-5 w-5 mr-3" />
                    <span className="flex-1">{item.name}</span>
                    <ChevronDownIcon 
                      className={`h-4 w-4 transition-transform ${
                        expandedMenus.includes(item.name) ? 'rotate-180' : ''
                      }`} 
                    />
                  </button>
                  
                  {/* Submenu */}
                  {expandedMenus.includes(item.name) && (
                    <ul className="pl-10 mt-1 space-y-1">
                      {item.children.map((child) => (
                        <li key={child.name}>
                          <Link
                            href={child.href}
                            className={`block px-4 py-2 rounded-md text-sm ${
                              router.pathname === child.href
                                ? 'text-indigo-600 bg-indigo-50'
                                : 'text-gray-600 hover:bg-gray-50'
                            }`}
                            onClick={() => {
                              if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                                closeSidebar();
                              }
                            }}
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
                  className={`flex items-center px-4 py-2 rounded-md text-sm ${
                    router.pathname === item.href
                      ? 'bg-indigo-50 text-indigo-600'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                  onClick={() => {
                    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                      closeSidebar();
                    }
                  }}
                >
                  <item.icon className="h-5 w-5 mr-3" />
                  <span>{item.name}</span>
                </Link>
              )}
            </li>
          ))}
        </ul>
      </nav>
      
      {/* User Section */}
      <div className="absolute bottom-0 w-full border-t border-gray-200 p-4">
        <Link href="/account" className="flex items-center">
          <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-medium">
            AR
          </div>
          <div className="ml-3">
            <p className="text-sm font-medium">Ahmad Rezaei</p>
            <p className="text-xs text-gray-500">View Profile</p>
          </div>
        </Link>
      </div>
    </div>
  );
};

export default Sidebar; 