import React from 'react';
import Link from 'next/link';
import { 
  Bars3Icon, 
  BellIcon, 
  MagnifyingGlassIcon,
  ArrowDownCircleIcon,
  ArrowUpCircleIcon,
  ArrowsRightLeftIcon
} from '@heroicons/react/24/outline';

type HeaderProps = {
  toggleSidebar: () => void;
};

const Header = ({ toggleSidebar }: HeaderProps) => {
  return (
    <header className="sticky top-0 z-10 bg-white border-b border-gray-200">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <button
              type="button"
              className="p-2 -ml-2 text-gray-500 rounded-md lg:hidden hover:text-gray-900 focus:outline-none"
              onClick={toggleSidebar}
            >
              <Bars3Icon className="h-6 w-6" />
            </button>
          </div>
          
          {/* Quick Actions */}
          <div className="hidden md:flex items-center space-x-2">
            <Link 
              href="/wallet/irt/deposit" 
              className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
            >
              <ArrowDownCircleIcon className="h-4 w-4 mr-1" />
              Deposit
            </Link>
            <Link 
              href="/wallet/irt/withdraw" 
              className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
            >
              <ArrowUpCircleIcon className="h-4 w-4 mr-1" />
              Withdraw
            </Link>
            <Link 
              href="/wallet/convert" 
              className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700"
            >
              <ArrowsRightLeftIcon className="h-4 w-4 mr-1" />
              Convert
            </Link>
          </div>
          
          {/* Search and User Nav */}
          <div className="flex items-center space-x-4">
            <div className="relative flex-shrink-0">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search..."
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-gray-50 placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:bg-white focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
            </div>
            
            <button
              type="button"
              className="p-1 text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              <span className="sr-only">View notifications</span>
              <BellIcon className="h-6 w-6" />
            </button>
            
            <div className="border-l border-gray-200 h-6 mx-2" />
            
            <button className="flex items-center space-x-2">
              <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white">
                AR
              </div>
              <span className="hidden lg:inline-block text-sm font-medium text-gray-700">
                Ahmad
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header; 