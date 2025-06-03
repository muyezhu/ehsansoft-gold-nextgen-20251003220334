"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Bell, ChevronDown, User, LogOut, Settings, HelpCircle, Search, X, Menu } from "lucide-react"; // Added Menu
import { useRouter, usePathname } from "next/navigation";
import { LanguageSwitcher } from "./ui/language-switcher";
import { useClientTranslation } from "@/i18n/config";

export default function Navbar() {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); // State for mobile menu
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useClientTranslation();

  const handleSearchClick = () => {
    if (showSearchInput && searchQuery.trim()) {
      // If search input is shown and has a query, redirect to search page
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      setShowSearchInput(false);
    } else {
      // Otherwise, toggle the search input visibility
      setShowSearchInput(!showSearchInput);
    }
  };

  const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      setShowSearchInput(false);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
  };

  return (
    <nav className="bg-white border-b border-gray-200 py-3 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between">
          {/* Logo & Brand & Mobile Menu Toggle */}
          <div className="flex items-center">
            {/* Mobile Menu Button */}
            <div className="md:hidden mr-2">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 text-gray-600 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 rounded-md"
                aria-label={isMobileMenuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
            <Link href="/" className="flex items-center focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 rounded-md"> {/* Added focus to Link wrapper */}
              <span className="text-primary font-bold text-2xl ml-2">{t('app.name')}</span>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-6 space-x-reverse">
            <Link href="/dashboard" className="text-gray-700 hover:text-primary">
              {t('nav.dashboard')}
            </Link>
            <Link href="/fast-buy" className="text-gray-700 hover:text-primary">
              {t('trading.buy')} {/* Assuming "Fast Buy" is a form of buying */}
            </Link>
            <Link href="/trading" className="text-gray-700 hover:text-primary">
              {t('nav.trading')}
            </Link>
            <Link href="/wallet/gold" className="text-gray-700 hover:text-primary">
              {t('nav.wallet')}
            </Link>
          </div>

          {/* User Section & Search (remains on the right) */}
          <div className="flex items-center space-x-4 space-x-reverse">
            {/* Language Switcher */}
            <LanguageSwitcher 
              variant="ghost" 
              size="sm"
              showText={false}
              className="mr-2"
            />
            
            {/* Search Section */}
            <div className="relative">
              {showSearchInput ? (
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={handleSearchKeyPress}
                    placeholder={t('common.search')}
                    className="w-60 py-2 pr-10 pl-10 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    autoFocus
                  />
                  <Search
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400"
                  />
                  {searchQuery && (
                    <button
                      onClick={handleClearSearch}
                      className="absolute left-8 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={handleSearchClick}
                    className="absolute left-2 top-1/2 transform -translate-y-1/2 text-primary focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => setShowSearchInput(true)}
                  className="p-2 text-gray-600 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 rounded-md"
                  aria-label={t('common.search')}
                >
                  <Search className="w-5 h-5" />
                </button>
              )}
            </div>
            
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-1 text-gray-600 hover:text-primary focus:outline-none relative focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 rounded-md"
                aria-label={t('common.notifications')}
              >
                <Bell className="w-5 h-5" />
                <span className="absolute top-0 right-0 block w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              
              {showNotifications && (
                <div className="absolute left-0 mt-2 w-80 bg-white rounded-lg shadow-lg py-2 z-10 border border-gray-200">
                  <div className="px-4 py-2 border-b border-gray-200">
                    <h3 className="text-sm font-medium">{t('common.notifications')}</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    <div className="px-4 py-3 hover:bg-gray-50 border-b border-gray-100">
                      <p className="text-sm font-medium">{t('notifications.transactionConfirmed')}</p>
                      <p className="text-xs text-gray-500">{t('notifications.transactionSuccess')}</p>
                      <p className="text-xs text-gray-400 mt-1">{t('notifications.minutesAgo', {minutes: 3})}</p>
                    </div>
                    <div className="px-4 py-3 hover:bg-gray-50 border-b border-gray-100">
                      <p className="text-sm font-medium">{t('notifications.priceUpdate')}</p>
                      <p className="text-xs text-gray-500">{t('notifications.priceChanged')}</p>
                      <p className="text-xs text-gray-400 mt-1">{t('notifications.hoursAgo', {hours: 2})}</p>
                    </div>
                  </div>
                  <div className="px-4 py-2 border-t border-gray-200">
                    <Link href="/notifications" className="text-xs text-primary hover:underline block text-center">
                      {t('notifications.viewAll')}
                    </Link>
                  </div>
                </div>
              )}
            </div>
            
            {/* User Profile */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-2 space-x-reverse focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 rounded-md p-1"
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="w-5 h-5 text-primary" />
                </div>
                <span className="text-sm font-medium hidden md:inline-block">{t('user.greeting')}</span>
                <ChevronDown className="w-4 h-4 text-gray-500" />
              </button>
              
              {showUserMenu && (
                <div className="absolute left-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 z-10 border border-gray-200">
                  <Link href="/profile" className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center">
                    <User className="w-4 h-4 ml-2" />
                    {t('nav.profile')}
                  </Link>
                  <Link href="/security" className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center">
                    <Settings className="w-4 h-4 ml-2" />
                    {t('nav.settings')}
                  </Link>
                  <Link href="/help" className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center">
                    <HelpCircle className="w-4 h-4 ml-2" />
                    {t('nav.help')}
                  </Link>
                  <hr className="my-1 border-gray-200" />
                  <button className="w-full text-right px-4 py-2 text-sm text-red-600 hover:bg-gray-100 flex items-center focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-red-500 rounded-md">
                    <LogOut className="w-4 h-4 ml-2" />
                    {t('nav.logout')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu Panel */}
      {isMobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 w-full bg-white shadow-lg py-2 z-20 border-t border-gray-200">
          <Link
            href="/dashboard"
            className="block px-4 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            {t('nav.dashboard')}
          </Link>
          <Link
            href="/fast-buy"
            className="block px-4 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            {t('trading.buy')}
          </Link>
          <Link
            href="/trading"
            className="block px-4 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            {t('nav.trading')}
          </Link>
          <Link
            href="/wallet/gold"
            className="block px-4 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            {t('nav.wallet')}
          </Link>
          {/* You can add more links here if needed, e.g., profile, settings from user menu */}
        </div>
      )}
    </nav>
  );
}