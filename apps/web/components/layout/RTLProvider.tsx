'use client';

import React, { useEffect } from 'react';
import { rtlLocales, Locale } from '@/i18n/config';

interface RTLProviderProps {
  children: React.ReactNode;
  locale: Locale;
  /**
   * Force a specific direction regardless of locale
   */
  forceDirection?: 'ltr' | 'rtl';
}

/**
 * A component that sets the correct text direction (RTL/LTR) based on locale
 * 
 * Usage:
 * ```tsx
 * <RTLProvider locale={locale}>
 *   <YourContent />
 * </RTLProvider>
 * ```
 */
export function RTLProvider({
  children,
  locale,
  forceDirection,
}: RTLProviderProps) {
  const isRtl = forceDirection === 'rtl' || (!forceDirection && rtlLocales.includes(locale));
  const direction = isRtl ? 'rtl' : 'ltr';
  
  // Set direction on the html element
  useEffect(() => {
    if (typeof window !== 'undefined') {
      document.documentElement.dir = direction;
      document.documentElement.lang = locale;
      
      if (isRtl) {
        document.documentElement.classList.add('rtl');
      } else {
        document.documentElement.classList.remove('rtl');
      }
    }
    
    return () => {
      // Cleanup function not strictly necessary but good practice
      // Only reset if this is the top-level RTLProvider
      if (document.querySelectorAll('[data-rtl-provider]').length <= 1) {
        document.documentElement.dir = 'ltr';
        document.documentElement.classList.remove('rtl');
      }
    };
  }, [direction, locale, isRtl]);
  
  return (
    <div dir={direction} lang={locale} data-rtl-provider>
      {children}
    </div>
  );
}

export default RTLProvider; 