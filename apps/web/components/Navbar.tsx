"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Bell, ChevronDown, User, LogOut, Settings, HelpCircle, Search, X } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { LanguageSwitcher } from "./ui/language-switcher";
import { useClientTranslation } from "@/i18n/config";
import { isActivationKey, createFocusTrap, enhanceKeyboardNavigation } from "../lib/a11y-utils"; // Assuming path

export default function Navbar() {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useClientTranslation();

  const notificationButtonRef = useRef<HTMLButtonElement>(null);
  const notificationPanelRef = useRef<HTMLDivElement>(null);
  const userMenuButtonRef = useRef<HTMLButtonElement>(null);
  const userMenuPanelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleSearchClick = () => {
    if (showSearchInput && searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      setShowSearchInput(false);
    } else {
      setShowSearchInput(!showSearchInput);
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  };

  const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      setShowSearchInput(false);
    } else if (e.key === 'Escape') {
      setShowSearchInput(false);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    searchInputRef.current?.focus();
  };

  // Close notification panel with Escape key
  useEffect(() => {
    if (!showNotifications) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowNotifications(false);
        notificationButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleEscape);
    if (notificationPanelRef.current) {
        const firstFocusable = notificationPanelRef.current.querySelector('a, button') as HTMLElement;
        firstFocusable?.focus();
    }
    return () => document.removeEventListener('keydown', handleEscape);
  }, [showNotifications]);

  // Close user menu panel with Escape key and handle arrow key navigation
  useEffect(() => {
    if (!showUserMenu) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowUserMenu(false);
        userMenuButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleEscape);

    const menuItems = Array.from(
      userMenuPanelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []
    );
    if (menuItems.length > 0) {
        menuItems[0].focus();
        enhanceKeyboardNavigation(userMenuPanelRef.current!, {
            arrowKeys: true,
            homeEnd: true,
            enterSpace: false, // Links and buttons handle this
            callback: (key, event) => {
                const currentFocusedIndex = menuItems.findIndex(item => item === document.activeElement);
                let nextIndex = currentFocusedIndex;
                if (key === 'ArrowDown') {
                    nextIndex = (currentFocusedIndex + 1) % menuItems.length;
                    event.preventDefault();
                } else if (key === 'ArrowUp') {
                    nextIndex = (currentFocusedIndex - 1 + menuItems.length) % menuItems.length;
                    event.preventDefault();
                } else if (key === 'Home') {
                    nextIndex = 0;
                    event.preventDefault();
                } else if (key === 'End') {
                    nextIndex = menuItems.length - 1;
                    event.preventDefault();
                }
                menuItems[nextIndex]?.focus();
                return true; // Prevent default for handled keys
            }
        });
    }

    const handleTabKey = (event: KeyboardEvent) => {
        if (event.key === 'Tab' && userMenuPanelRef.current && !userMenuPanelRef.current.contains(document.activeElement)) {
            setShowUserMenu(false);
        }
    };
    document.addEventListener('keydown', handleTabKey);

    return () => {
        document.removeEventListener('keydown', handleEscape);
        document.removeEventListener('keydown', handleTabKey);
    }
  }, [showUserMenu]);


  return (
    <nav className="bg-white border-b border-gray-200 py-3 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center">
              <span className="text-primary font-bold text-2xl ml-2">{t('app.name')}</span>
            </Link>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-6 space-x-reverse">
            <Link href="/dashboard" className="text-gray-700 hover:text-primary">
              {t('nav.dashboard')}
            </Link>
            <Link href="/fast-buy" className="text-gray-700 hover:text-primary">
              {t('trading.buy')}
            </Link>
            <Link href="/trading" className="text-gray-700 hover:text-primary">
              {t('nav.trading')}
            </Link>
            <Link href="/wallet/gold" className="text-gray-700 hover:text-primary">
              {t('nav.wallet')}
            </Link>
          </div>

          {/* User Section */}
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
                    id="navbar-search-input"
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleSearchKeyPress} // Changed from onKeyPress for Escape key
                    placeholder={t('common.search')}
                    aria-label={t('common.search')}
                    className="w-60 py-2 pr-10 pl-10 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    autoFocus
                  />
                  <Search
                    aria-hidden="true"
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400"
                  />
                  {searchQuery && (
                    <button
                      onClick={handleClearSearch}
                      aria-label={t('common.clearSearch')}
                      className="absolute left-8 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    onClick={handleSearchClick}
                    aria-label={t('common.submitSearch')}
                    className="absolute left-2 top-1/2 transform -translate-y-1/2 text-primary"
                  >
                    <Search className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleSearchClick}
                  className="p-2 text-gray-600 hover:text-primary focus:outline-none"
                  aria-label={t('common.search')}
                >
                  <Search className="w-5 h-5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                ref={notificationButtonRef}
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-1 text-gray-600 hover:text-primary focus:outline-none relative"
                aria-label={t('common.notifications')}
                aria-expanded={showNotifications}
                aria-controls="notifications-panel"
              >
                <Bell className="w-5 h-5" aria-hidden="true" />
                <span className="absolute top-0 right-0 block w-2 h-2 bg-red-500 rounded-full" aria-hidden="true"></span>
              </button>

              {showNotifications && (
                <div
                  id="notifications-panel"
                  ref={notificationPanelRef}
                  role="region"
                  aria-labelledby="notifications-title"
                  className="absolute left-0 mt-2 w-80 bg-white rounded-lg shadow-lg py-2 z-10 border border-gray-200"
                >
                  <div className="px-4 py-2 border-b border-gray-200">
                    <h3 id="notifications-title" className="text-sm font-medium">{t('common.notifications')}</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {/* TODO: Make these items focusable and keyboard operable if they become interactive */}
                    <div tabIndex={-1} className="px-4 py-3 hover:bg-gray-50 border-b border-gray-100">
                      <p className="text-sm font-medium">{t('notifications.transactionConfirmed')}</p>
                      <p className="text-xs text-gray-500">{t('notifications.transactionSuccess')}</p>
                      <p className="text-xs text-gray-400 mt-1">{t('notifications.minutesAgo', { minutes: 3 })}</p>
                    </div>
                    <div tabIndex={-1} className="px-4 py-3 hover:bg-gray-50 border-b border-gray-100">
                      <p className="text-sm font-medium">{t('notifications.priceUpdate')}</p>
                      <p className="text-xs text-gray-500">{t('notifications.priceChanged')}</p>
                      <p className="text-xs text-gray-400 mt-1">{t('notifications.hoursAgo', { hours: 2 })}</p>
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
                ref={userMenuButtonRef}
                id="user-menu-button"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-2 space-x-reverse focus:outline-none"
                aria-label={t('user.userMenu')}
                aria-expanded={showUserMenu}
                aria-controls="user-menu-panel"
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center" aria-hidden="true">
                  <User className="w-5 h-5 text-primary" />
                </div>
                <span className="text-sm font-medium hidden md:inline-block" aria-hidden="true">{t('user.greeting')}</span>
                <ChevronDown className="w-4 h-4 text-gray-500" aria-hidden="true" />
              </button>

              {showUserMenu && (
                <div
                  id="user-menu-panel"
                  ref={userMenuPanelRef}
                  role="menu"
                  aria-labelledby="user-menu-button"
                  className="absolute left-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 z-10 border border-gray-200"
                >
                  <Link href="/profile" role="menuitem" className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center">
                    <User className="w-4 h-4 ml-2" aria-hidden="true" />
                    {t('nav.profile')}
                  </Link>
                  <Link href="/security" role="menuitem" className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center">
                    <Settings className="w-4 h-4 ml-2" aria-hidden="true" />
                    {t('nav.settings')}
                  </Link>
                  <Link href="/help" role="menuitem" className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center">
                    <HelpCircle className="w-4 h-4 ml-2" aria-hidden="true" />
                    {t('nav.help')}
                  </Link>
                  <hr className="my-1 border-gray-200" />
                  <button role="menuitem" className="w-full text-right px-4 py-2 text-sm text-red-600 hover:bg-gray-100 flex items-center">
                    <LogOut className="w-4 h-4 ml-2" aria-hidden="true" />
                    {t('nav.logout')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}