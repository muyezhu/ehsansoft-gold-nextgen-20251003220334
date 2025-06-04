import { Bell, User } from "lucide-react";
import Link from "next/link";
import Image from 'next/image'; // Added import

export function Navbar() {
  return (
    <nav
      className="bg-white border-b border-gray-200"
      role="navigation"
      aria-label="Dashboard navigation"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <Link
              href="/dashboard"
              aria-label="Dashboard home"
              className="flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 rounded-md"
            >
              {/* TODO: Verify actual dimensions of logo.png. Using 96x32 as placeholder based on h-8. */}
              <Image
                className="h-8 w-auto" // w-auto should respect aspect ratio with next/image
                src="/logo.png"
                alt="MelliGold Logo" // Improved alt text
                width={96}
                height={32}
                priority // Preload logo as it's likely LCP
              />
            </Link>
          </div>
          <div className="flex items-center space-x-4">
            <button
              aria-label="Notifications"
              className="p-2 text-gray-600 hover:text-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 rounded-md"
            >
              <Bell className="h-6 w-6" aria-hidden="true" />
              <span className="sr-only">Notifications</span>
            </button>
            <div className="relative">
              <button
                aria-label="User menu"
                className="flex items-center space-x-3 p-2 text-gray-700 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 rounded-md"
              >
                <User className="h-6 w-6 text-gray-600" aria-hidden="true" />
                <span className="text-sm font-medium">کاربر عزیز</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
} 