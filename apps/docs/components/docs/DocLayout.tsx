'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import SearchBar from '../search/SearchBar';

type SidebarItem = {
  title: string;
  href: string;
  items?: SidebarItem[];
};

type SidebarProps = {
  title: string;
  items: SidebarItem[];
};

type VersionInfo = {
  current: string;
  available: string[];
};

type DocLayoutProps = {
  children: React.ReactNode;
  sidebar: SidebarProps;
  versions?: VersionInfo;
};

export default function DocLayout({ children, sidebar, versions }: DocLayoutProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Utility function to check if a link is active
  const isActive = (href: string) => {
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  // Render a sidebar item and its children recursively
  const renderSidebarItems = (items: SidebarItem[]) => {
    return items.map((item) => (
      <div key={item.href} className="mb-4">
        <Link
          href={item.href}
          className={`block text-sm font-medium ${
            isActive(item.href)
              ? 'text-primary-600 dark:text-primary-400'
              : 'text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400'
          }`}
        >
          {item.title}
        </Link>
        
        {item.items && item.items.length > 0 && (
          <ul className="mt-1 ml-4 space-y-1 border-l border-gray-200 dark:border-gray-700 pl-4">
            {item.items.map((subItem) => (
              <li key={subItem.href}>
                <Link
                  href={subItem.href}
                  className={`block text-sm ${
                    isActive(subItem.href)
                      ? 'text-primary-600 dark:text-primary-400 font-medium'
                      : 'text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400'
                  }`}
                >
                  {subItem.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    ));
  };

  // Render version selector
  const renderVersionSelector = () => {
    if (!versions) return null;

    return (
      <div className="mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center">
          <span className="text-sm text-gray-500 dark:text-gray-400 mr-2">Version:</span>
          <select
            className="text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md py-1 px-2"
            value={versions.current}
            onChange={(e) => {
              const version = e.target.value;
              if (version !== versions.current) {
                window.location.href = `/${version}`;
              }
            }}
          >
            {versions.available.map((version) => (
              <option key={version} value={version}>
                {version.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white dark:bg-gray-900 min-h-screen">
      {/* Header */}
      <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center">
              <Link href="/" className="flex items-center space-x-2">
                <span className="text-xl font-bold text-primary-600 dark:text-primary-400">MelliGold</span>
                <span className="text-sm font-semibold text-gray-600 dark:text-gray-400">Docs</span>
              </Link>
            </div>
            
            <div className="hidden md:block flex-1 max-w-md mx-auto px-4">
              <SearchBar placeholder="Search documentation..." className="w-full" />
            </div>
            
            <button
              type="button"
              className="md:hidden bg-white dark:bg-gray-800 p-2 rounded-md"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <span className="sr-only">Open menu</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6 text-gray-500 dark:text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
          </div>
          
          {/* Mobile search */}
          <div className="md:hidden pb-3">
            <SearchBar placeholder="Search documentation..." className="w-full" />
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-20 bg-black bg-opacity-50">
          <div className="fixed inset-y-0 left-0 w-3/4 max-w-sm bg-white dark:bg-gray-900 overflow-y-auto">
            <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <span className="font-medium">{sidebar.title}</span>
              <button
                type="button"
                className="text-gray-500 dark:text-gray-400"
                onClick={() => setMobileMenuOpen(false)}
              >
                <span className="sr-only">Close menu</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="px-4 py-6">
              {renderVersionSelector()}
              {renderSidebarItems(sidebar.items)}
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row">
          {/* Sidebar - desktop */}
          <div className="hidden md:block w-64 flex-shrink-0 pr-8">
            <div className="sticky top-20">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                {sidebar.title}
              </h3>
              {renderVersionSelector()}
              {renderSidebarItems(sidebar.items)}
            </div>
          </div>
          
          {/* Main content */}
          <div className="flex-1 min-w-0">
            <main>{children}</main>
          </div>
        </div>
      </div>
      
      {/* Footer */}
      <footer className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="mb-4 md:mb-0">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                &copy; {new Date().getFullYear()} MelliGold. All rights reserved.
              </p>
            </div>
            <div className="flex space-x-6">
              <Link href="/api" className="text-sm text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                API Reference
              </Link>
              <Link href="/guides" className="text-sm text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                Guides
              </Link>
              <Link href="/v1" className="text-sm text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                Versions
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
} 