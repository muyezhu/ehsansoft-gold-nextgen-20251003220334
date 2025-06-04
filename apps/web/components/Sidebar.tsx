"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { 
  LayoutDashboard, 
  ShoppingCart, 
  CreditCard, 
  TrendingUp, 
  Package, 
  Activity, 
  Clock, 
  Users, 
  Gift, 
  HelpCircle,
  Wallet,
  ArrowRightLeft
} from "lucide-react";
import { useClientTranslation } from "@/i18n/config";

export default function Sidebar() {
  const pathname = usePathname();
  const { t } = useClientTranslation();

  const menuItems = [
    {
      title: t('nav.dashboard'),
      href: "/dashboard",
      icon: <LayoutDashboard className="w-5 h-5" />
    },
    {
      title: t('trading.buy'),
      href: "/fast-buy",
      icon: <ShoppingCart className="w-5 h-5" />
    },
    {
      title: t('nav.trading'),
      href: "/trading",
      icon: <ArrowRightLeft className="w-5 h-5" />
    },
    {
      title: t('nav.wallet'),
      href: "/wallet/gold",
      icon: <Wallet className="w-5 h-5" />
    },
    {
      title: t('wallet.deposit'),
      href: "/funds/increase",
      icon: <CreditCard className="w-5 h-5" />
    },
    {
      title: t('sidebar.tradingReport'),
      href: "/activity",
      icon: <Activity className="w-5 h-5" />
    },
    {
      title: t('sidebar.goldDelivery'),
      href: "/delivery",
      icon: <Package className="w-5 h-5" />
    },
    {
      title: t('sidebar.automaticTrading'),
      href: "/automatic-buysell",
      icon: <Clock className="w-5 h-5" />
    },
    {
      title: t('sidebar.referFriends'),
      href: "/referral",
      icon: <Users className="w-5 h-5" />
    },
    {
      title: t('sidebar.giftCard'),
      href: "/gift",
      icon: <Gift className="w-5 h-5" />
    }
  ];

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside
      className="w-[280px] h-screen bg-white border-l border-gray-200 fixed right-0 top-0 pt-16 overflow-y-auto"
      aria-label="Sidebar navigation"
    >
      <div className="p-4">
        <ul className="space-y-1">
          {menuItems.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`flex items-center px-4 py-3 rounded-lg text-sm ${
                  isActive(item.href)
                    ? "bg-primary/10 text-primary"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                <div className="ml-3" aria-hidden="true">{item.icon}</div>
                {item.title}
              </Link>
            </li>
          ))}
        </ul>

        {/* Support Section */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <Link
            href="/support"
            className="flex items-center px-4 py-3 rounded-lg text-sm text-gray-600 hover:bg-gray-100"
          >
            <div className="ml-3" aria-hidden="true">
              <HelpCircle className="w-5 h-5" />
            </div>
            {t('nav.help')}
          </Link>
        </div>

        {/* Gold Price Card */}
        <div
          role="region"
          aria-label={t('sidebar.goldPriceRegion')}
          className="mt-6 bg-gray-50 rounded-xl p-4 border border-gray-100"
        >
          <div className="text-sm text-gray-500 mb-2">{t('sidebar.liveGoldPrice')}</div>
          <div className="flex items-center justify-between">
            <div className="text-lg font-bold text-dark-500">۲۵,۸۳۰,۰۰۰</div>
            <div className="text-xs text-success flex items-center">
              <span>۱.۲۴٪</span>
            </div>
          </div>
          <div className="text-xs text-gray-500 mt-1">{t('sidebar.lastUpdate')}: {t('sidebar.justNow')}</div>
        </div>
      </div>
    </aside>
  );
} 