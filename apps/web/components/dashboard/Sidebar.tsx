import { Home, Wallet, Clock, Gift, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { name: "داشبورد", href: "/dashboard", icon: Home },
  { name: "کیف پول", href: "/dashboard/wallet", icon: Wallet },
  { name: "تراکنش‌ها", href: "/dashboard/transactions", icon: Clock },
  { name: "جوایز", href: "/dashboard/rewards", icon: Gift },
  { name: "تنظیمات", href: "/dashboard/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="h-full bg-white border-l border-gray-200">
      <div className="flex flex-col h-full">
        <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto">
          <nav
            className="mt-5 flex-1 px-2 space-y-1"
            role="navigation"
            aria-label="Dashboard sidebar"
          >
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md ${
                    isActive
                      ? "bg-gray-100 text-gray-900"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon
                    className={`ml-3 flex-shrink-0 h-6 w-6 ${
                      isActive ? "text-gray-500" : "text-gray-400 group-hover:text-gray-500"
                    }`}
                  />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
} 