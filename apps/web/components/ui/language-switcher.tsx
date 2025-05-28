'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { locales, localeNames, AppLocale, useClientTranslation } from '@/i18n/config';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Check, Globe } from 'lucide-react';

interface LanguageSwitcherProps {
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  showText?: boolean;
  className?: string;
}

export function LanguageSwitcher({
  variant = 'outline',
  size = 'default',
  showText = true,
  className = '',
}: LanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [currentLocale, setCurrentLocale] = useState<AppLocale>('en');
  const { t, i18n } = useClientTranslation();
  
  // Get the current locale from HTML lang attribute when component mounts
  useEffect(() => {
    const htmlLang = document.documentElement.lang as AppLocale;
    if (locales.includes(htmlLang as AppLocale)) {
      setCurrentLocale(htmlLang as AppLocale);
    }
  }, []);
  
  // Switch language by navigating to the same path with a different locale
  const switchLanguage = (locale: AppLocale) => {
    if (locale === currentLocale) return;
    
    // Extract the current path without locale prefix
    const segments = pathname.split('/').filter(Boolean);
    const isCurrentPathLocalized = locales.includes(segments[0] as AppLocale);
    const pathWithoutLocale = isCurrentPathLocalized
      ? `/${segments.slice(1).join('/')}`
      : pathname;
    
    // Navigate to the same path with new locale
    const newPath = `/${locale}${pathWithoutLocale}`;
    router.push(newPath);
    
    // Update the HTML lang attribute and direction
    document.documentElement.lang = locale;
    
    // Also update i18n instance if available
    if (i18n && typeof i18n.changeLanguage === 'function') {
      i18n.changeLanguage(locale);
    }
    
    // Set cookie for server-side locale detection on future requests
    document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; SameSite=Lax`;
    
    setCurrentLocale(locale);
  };
  
  // Get a string representation of the change language text
  const changeLanguageText = typeof t === 'function' 
    ? (t('common.changeLanguage') as string) 
    : 'Change language';
    
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant={variant} 
          size={size}
          className={className}
          aria-label={changeLanguageText}
        >
          <Globe className="h-4 w-4 mr-1" />
          {showText && (
            <span>{localeNames[currentLocale]}</span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {locales.map((locale) => (
          <DropdownMenuItem
            key={locale}
            onClick={() => switchLanguage(locale)}
            className="flex items-center justify-between"
          >
            <span>{localeNames[locale]}</span>
            {locale === currentLocale && (
              <Check className="h-4 w-4 ml-2" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
} 