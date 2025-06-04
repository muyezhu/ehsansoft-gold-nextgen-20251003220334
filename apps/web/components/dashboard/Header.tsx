import { Bell, User, ChevronDown } from "lucide-react";
import Link from "next/link";

export function DashboardHeader() {
  return (
    <header className="bg-white shadow-sm">
      <div className="mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 justify-between items-center">
          {/* Left side - Search (can be added later) */}
          <div className="flex-1"></div>

          {/* Right side - User menu & notifications */}
          <div className="flex items-center gap-4">
            {/* Notifications */}
            <button
              className="p-2 text-gray-600 hover:text-gray-900 relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 rounded-md"
              aria-label="View notifications"
            >
              <Bell className="h-6 w-6" aria-hidden="true" />
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" aria-hidden="true"></span>
            </button>

            {/* User Menu */}
            <div className="relative">
              <button
                className="flex items-center gap-2 text-gray-700 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 rounded-md"
                aria-label="User menu"
                aria-haspopup="true"
              >
                <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center" aria-hidden="true">
                  <User className="h-5 w-5" />
                </div>
                <span className="hidden sm:block">کاربر گرامی</span>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </button>

              {/* Dropdown menu - can be implemented with state management */}
              <div className="hidden absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5">
                <div className="py-1">
                  <Link 
                    href="/dashboard/profile" 
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    پروفایل
                  </Link>
                  <Link 
                    href="/dashboard/settings" 
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    تنظیمات
                  </Link>
                  <button 
                    className="block w-full text-right px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    خروج
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
} 