'use client';

import { useState } from 'react';
import Link from 'next/link';

const UserMenu = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="relative">
      {/* User menu button */}
      <button
        className="flex items-center text-sm font-medium text-gray-500 hover:text-gray-700"
        onClick={() => setIsMenuOpen(!isMenuOpen)}
      >
        {/* User icon */}
        <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center">
          <span className="text-sm font-medium text-gray-600">A</span>
        </div>
      </button>

      {isMenuOpen && (
        <div className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-200 ring-1 ring-black ring-opacity-5 focus:outline-none">
          <div className="py-1 bg-white rounded-md">
            <Link
              href="/security/mfa"
              className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              onClick={() => setIsMenuOpen(false)}
            >
              احراز هویت دو مرحله‌ای
            </Link>
            <Link
              href="/security/identity-verification"
              className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              onClick={() => setIsMenuOpen(false)}
            >
              احراز هویت و کی‌وای‌سی
            </Link>
            {/* Other menu items... */}
          </div>
        </div>
      )}
    </div>
  );
};

export default UserMenu; 