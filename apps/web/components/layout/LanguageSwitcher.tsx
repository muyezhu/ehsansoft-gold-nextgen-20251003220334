'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Globe } from 'lucide-react';
import { locales, AppLocale } from '@/i18n/config';
import { LANGUAGE_COOKIE } from '@/middleware/i18n';
import Cookies from 'js-cookie';

/**
 * LanguageSwitcher component
 * 
 * This component provides a dropdown menu to switch between available languages.
 * It updates the URL and sets a cookie to persist the language preference.
 */
export function LanguageSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  
  // Get current locale from pathname
  const getCurrentLocale = useCallback((): AppLocale => {
    const segments = pathname.split('/');
    const firstSegment = segments[1];
    
    if (locales.includes(firstSegment as AppLocale)) {
      return firstSegment as AppLocale;
    }
    
    return 'en' as AppLocale;
  }, [pathname]);
  
  const currentLocale = getCurrentLocale();
  
  // Switch language handler
  const switchLanguage = useCallback((locale: AppLocale) => {
    if (locale === currentLocale) return;
    
    // Set cookie
    Cookies.set(LANGUAGE_COOKIE, locale, {
      path: '/',
      expires: 30, // 30 days
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    });
    
    // Get new path with updated locale
    const segments = pathname.split('/');
    segments[1] = locale;
    const newPath = segments.join('/');
    
    // Navigate to new path
    router.push(newPath);
    
    // Force a page refresh to ensure all components update their language
    // This is optional but ensures everything renders correctly
    // window.location.href = newPath;
  }, [currentLocale, pathname, router]);
  
  // Get language display name
  const getLanguageDisplay = (locale: AppLocale): { name: string, nativeName: string } => {
    switch (locale) {
      case 'en':
        return { name: 'English', nativeName: 'English' };
      case 'fa':
        return { name: 'Persian', nativeName: 'فارسی' };
      default:
        return { name: 'Unknown', nativeName: 'Unknown' };
    }
  };
  
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Switch language">
          <Globe className="h-5 w-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {locales.map((locale) => {
          const { name, nativeName } = getLanguageDisplay(locale);
          return (
            <DropdownMenuItem
              key={locale}
              onClick={() => switchLanguage(locale)}
              className={locale === currentLocale ? 'bg-muted font-medium' : ''}
            >
              <span className="mr-2">{nativeName}</span>
              <span className="text-xs text-muted-foreground">({name})</span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default LanguageSwitcher; 