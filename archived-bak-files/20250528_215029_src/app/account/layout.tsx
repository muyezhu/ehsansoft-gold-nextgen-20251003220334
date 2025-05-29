'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
  UserCircle, 
  Shield, 
  Bell, 
  Settings, 
  CreditCard, 
  FileCheck,
  LogOut
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAuth0 } from '@/hooks/useAuth0';

interface NavItemProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  active?: boolean;
}

function NavItem({ href, icon, label, active }: NavItemProps) {
  return (
    <Link 
      href={href} 
      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all hover:bg-accent ${
        active ? 'bg-accent font-medium text-accent-foreground' : 'text-muted-foreground'
      }`}
    >
      {icon}
      {label}
    </Link>
  );
}

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { logout } = useAuth0();
  
  const navItems = [
    {
      href: '/account/profile',
      icon: <UserCircle className="h-4 w-4" />,
      label: 'Profile',
    },
    {
      href: '/account/security',
      icon: <Shield className="h-4 w-4" />,
      label: 'Security',
    },
    {
      href: '/account/notifications',
      icon: <Bell className="h-4 w-4" />,
      label: 'Notifications',
    },
    {
      href: '/account/settings',
      icon: <Settings className="h-4 w-4" />,
      label: 'Settings',
    },
    {
      href: '/account/payment',
      icon: <CreditCard className="h-4 w-4" />,
      label: 'Payment',
    },
    {
      href: '/account/kyc',
      icon: <FileCheck className="h-4 w-4" />,
      label: 'KYC',
    },
  ];

  const handleLogout = () => {
    logout({ returnTo: window.location.origin });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <div className="container flex-1 items-start md:grid md:grid-cols-[220px_1fr] md:gap-6 lg:grid-cols-[240px_1fr] lg:gap-10 pt-6">
        <aside className="fixed top-14 z-30 -ml-2 hidden h-[calc(100vh-3.5rem)] w-full shrink-0 md:sticky md:block">
          <div className="h-full py-6 pr-6 lg:py-8">
            <div className="flex flex-col h-full justify-between">
              <div className="space-y-4">
                <div className="px-3 py-2">
                  <h2 className="mb-2 px-4 text-lg font-semibold tracking-tight">
                    Account
                  </h2>
                  <div className="space-y-1">
                    {navItems.map((item) => (
                      <NavItem
                        key={item.href}
                        href={item.href}
                        icon={item.icon}
                        label={item.label}
                        active={pathname === item.href}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="px-3 py-2">
                <Separator className="my-4" />
                <Button 
                  variant="ghost" 
                  className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50"
                  onClick={handleLogout}
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Log Out
                </Button>
              </div>
            </div>
          </div>
        </aside>
        <main className="flex w-full flex-col overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  );
} 