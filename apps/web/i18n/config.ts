import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import resourcesToBackend from 'i18next-resources-to-backend';
import { cookies } from 'next/headers';
import path from 'path';
import fs from 'fs';
import { LANGUAGE_COOKIE } from '@/middleware/i18n';
import { format as formatDate, formatDistance, formatRelative } from 'date-fns';
import { enUS, faIR } from 'date-fns/locale';
import i18n from 'i18next';
import { useEffect, useState } from 'react';

// Define all supported locales
export const locales = ['en', 'fa', 'ar', 'tr', 'de', 'fr'] as const;
export type AppLocale = typeof locales[number];

// Map locale to date-fns locale object for date formatting
export const dateLocales: Record<AppLocale, any> = {
  en: enUS,
  fa: faIR,
  ar: enUS, // Fallback to enUS for now
  tr: enUS, // Fallback to enUS for now
  de: enUS, // Fallback to enUS for now
  fr: enUS, // Fallback to enUS for now
};

// RTL languages
export const rtlLocales: AppLocale[] = ['fa', 'ar'];
export function isRtlLocale(locale: AppLocale): boolean {
  return rtlLocales.includes(locale);
}

// Get locale display names
export const localeNames: Record<AppLocale, string> = {
  en: 'English',
  fa: 'فارسی',
  ar: 'العربية',
  tr: 'Türkçe',
  de: 'Deutsch',
  fr: 'Français'
};

// Get currency symbol and format based on locale
export const currencyFormats: Record<AppLocale, { symbol: string, format: string }> = {
  en: { symbol: '$', format: '${{amount}}' },
  fa: { symbol: 'تومان', format: '{{amount}} تومان' },
  ar: { symbol: 'د.إ', format: '{{amount}} د.إ' },
  tr: { symbol: '₺', format: '{{amount}}₺' },
  de: { symbol: '€', format: '{{amount}}€' },
  fr: { symbol: '€', format: '{{amount}}€' },
};

// Function to format a date according to the locale
export function formatDateByLocale(
  date: Date | number,
  locale: AppLocale,
  formatStr: string = 'PP'
): string {
  return formatDate(date, formatStr, { locale: dateLocales[locale] });
}

// Function to format a relative time according to the locale
export function formatRelativeTime(
  date: Date | number,
  baseDate: Date | number,
  locale: AppLocale
): string {
  return formatRelative(date, baseDate, { locale: dateLocales[locale] });
}

// Function to format a distance between dates according to the locale
export function formatDistanceTime(
  date: Date | number,
  baseDate: Date | number,
  locale: AppLocale
): string {
  return formatDistance(date, baseDate, {
    locale: dateLocales[locale],
    addSuffix: true,
  });
}

// Create i18n instance with enhanced configuration
const createI18nInstance = async (locale: AppLocale, namespace: string) => {
  const i18nInstance = createInstance();

  await i18nInstance
    .use(initReactI18next)
    .use(
      resourcesToBackend(
        (language: string, ns: string) =>
          import(`../public/locales/${language}/${ns}.json`)
      )
    )
    .init({
      lng: locale,
      fallbackLng: 'en',
      defaultNS: 'common',
      ns: [namespace],
      load: 'languageOnly', // Strip region code (e.g., en-US -> en)
      interpolation: {
        escapeValue: false,
        // Custom format function for currency, dates, etc.
        format: (value, format, lng) => {
          if (format === 'currency' && typeof value === 'number') {
            const locale = lng as AppLocale || 'en';
            return new Intl.NumberFormat(locale, { 
              style: 'currency', 
              currency: locale === 'fa' ? 'IRR' : locale === 'tr' ? 'TRY' : 'USD'
            }).format(value);
          }
          if (format === 'date' && value instanceof Date) {
            const locale = lng as AppLocale || 'en';
            return formatDateByLocale(value, locale);
          }
          return value;
        },
      },
      react: {
        useSuspense: false,
      }
    });

  return i18nInstance;
};

export async function useTranslation(locale: AppLocale, namespace: string = 'common') {
  const i18n = await createI18nInstance(locale, namespace);
  
  // Enhanced translation function with formatting support
  const t = (key: string, options?: Record<string, any>) => {
    return i18n.t(key, {
      ...options,
      // Add default interpolation for common formats
      defaultValue: '',
    });
  };
  
  return { 
    t,
    i18n,
    locale,
    dir: isRtlLocale(locale) ? 'rtl' : 'ltr',
    formatDate: (date: Date, format: string = 'PP') => formatDateByLocale(date, locale, format),
    formatRelative: (date: Date, baseDate: Date = new Date()) => formatRelativeTime(date, baseDate, locale),
    formatDistance: (date: Date, baseDate: Date = new Date()) => formatDistanceTime(date, baseDate, locale),
    formatCurrency: (amount: number) => {
      const format = currencyFormats[locale]?.format || '{{amount}}';
      return format.replace('{{amount}}', amount.toLocaleString(locale));
    }
  };
}

// Hook for client components
export function useClientTranslation() {
  const [isClient, setIsClient] = useState(false);
  
  useEffect(() => {
    setIsClient(true);
    
    // Initialize i18n if not already initialized
    if (!i18n.isInitialized) {
      i18n
        .use(initReactI18next)
        .init({
          resources: {
            en: {
              translation: require('../public/locales/en/common.json')
            },
            fa: {
              translation: require('../public/locales/fa/common.json')
            }
          },
          lng: document.documentElement.lang || 'en',
          fallbackLng: 'en',
          interpolation: {
            escapeValue: false
          }
        });
    }
  }, []);
  
  // When invoked on the server, initialize i18next with filesystem backend
  if (!isClient) {
    const cookieStore = cookies();
    const cookieLocale = cookieStore.get(LANGUAGE_COOKIE)?.value as AppLocale | undefined;
    const locale = cookieLocale && locales.includes(cookieLocale) ? cookieLocale : 'en';

    const translationPath = path.join(process.cwd(), 'public', 'locales', locale, 'common.json');
    const resources = {
      [locale]: { translation: JSON.parse(fs.readFileSync(translationPath, 'utf8')) }
    } as any;

    const serverI18n = createInstance();
    serverI18n.use(initReactI18next).init({
      resources,
      lng: locale,
      fallbackLng: 'en',
      interpolation: { escapeValue: false },
    });

    return {
      t: (key: string, options?: any) => serverI18n.t(key, options),
      i18n: serverI18n,
    };
  }
  
  // For client-side, return the actual translation function
  return {
    t: (key: string, options?: any) => i18n.t(key, options),
    i18n
  };
}

// Helper for server components to load translations
export async function getServerTranslation(locale?: AppLocale, namespace: string = 'common') {
  const cookieLocale = cookies().get(LANGUAGE_COOKIE)?.value as AppLocale | undefined;
  const resolvedLocale = locale || (cookieLocale && locales.includes(cookieLocale) ? cookieLocale : 'en');
  return useTranslation(resolvedLocale, namespace);
}

// Get locale from path or context for server components
export function getLocaleFromPath(path: string): AppLocale {
  if (!path) return 'en';
  
  // Extract locale from the path (e.g., /en/dashboard, /fa/dashboard)
  const segments = path.split('/').filter(Boolean);
  const locale = segments[0] as AppLocale;
  
  // Check if the first segment is a valid locale
  if (locales.includes(locale)) {
    return locale;
  }
  
  return 'en';
} 