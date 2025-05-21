"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import Link from "next/link";
import { Wallet, CreditCard, Bitcoin } from "lucide-react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  
  const isActive = (path: string) => {
    return pathname === path || pathname.startsWith(`${path}/`);
  };
  
  return (
    <>
      <Navbar />
      <div className="flex">
        <Sidebar />
        <div className="flex-1 mr-[280px]">
          {/* Wallet Navigation */}
          <div className="border-b border-gray-200 p-4 bg-white">
            <div className="max-w-6xl mx-auto">
              <div className="flex gap-2">
                <Link
                  href="/wallet/gold"
                  className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium ${
                    isActive('/wallet/gold')
                      ? 'bg-primary/10 text-primary'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Wallet className="w-4 h-4 ml-2" />
                  کیف پول طلا
                </Link>
                <Link
                  href="/wallet/cash"
                  className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium ${
                    isActive('/wallet/cash')
                      ? 'bg-primary/10 text-primary'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <CreditCard className="w-4 h-4 ml-2" />
                  کیف پول ریالی
                </Link>
                <Link
                  href="/wallet/crypto"
                  className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium ${
                    isActive('/wallet/crypto')
                      ? 'bg-primary/10 text-primary'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Bitcoin className="w-4 h-4 ml-2" />
                  کیف پول ارز دیجیتال
                </Link>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            {children}
          </div>
        </div>
      </div>
    </>
  );
} 