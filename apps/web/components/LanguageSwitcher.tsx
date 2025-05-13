'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useState } from 'react';
import { Button } from './ui/button';
import { locales, localeNames, Locale } from '../i18n/config';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from './ui/dropdown-menu';

interface LanguageSwitcherProps {
  className?: string;
}

export function LanguageSwitcher({ className = '' }: LanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  
  // Get current locale from pathname
  const getCurrentLocale = (): Locale => {
    const pathSegments = pathname.split('/').filter(Boolean);
    if (pathSegments.length > 0 && locales.includes(pathSegments[0] as Locale)) {
      return pathSegments[0] as Locale;
    }
    return 'fa'; // Default to Persian
  };
  
  const currentLocale = getCurrentLocale();
  const [open, setOpen] = useState(false);
  
  const switchLanguage = (locale: Locale) => {
    if (locale === currentLocale) return;
    
    // Extract the path without the locale prefix
    const pathSegments = pathname.split('/').filter(Boolean);
    let newPath;
    
    if (locales.includes(pathSegments[0] as Locale)) {
      // Replace current locale with new one
      newPath = `/${locale}/${pathSegments.slice(1).join('/')}`;
    } else {
      // No locale in path, add the new one
      newPath = `/${locale}${pathname}`;
    }
    
    router.push(newPath);
    setOpen(false);
  };
  
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className={`px-2 ${className}`}
          aria-label="Switch language"
        >
          <span className="font-medium text-sm">{localeNames[currentLocale]}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {locales.map((locale) => (
          <DropdownMenuItem 
            key={locale}
            className={locale === currentLocale ? 'bg-accent text-accent-foreground' : ''}
            onClick={() => switchLanguage(locale)}
          >
            {localeNames[locale]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
} 