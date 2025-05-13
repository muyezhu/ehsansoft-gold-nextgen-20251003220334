import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import resourcesToBackend from 'i18next-resources-to-backend';
import { format as formatDate, formatDistance, formatRelative } from 'date-fns';
import { enUS, faIR } from 'date-fns/locale';

// Define all supported locales
export const locales = ['en', 'fa', 'ar', 'tr', 'de', 'fr'] as const;
export type Locale = (typeof locales)[number];

// Map locale to date-fns locale object for date formatting
const dateLocales: Record<string, any> = {
  en: enUS,
  fa: faIR,
  // For other locales, use enUS as fallback until proper imports are added
  ar: enUS,
  tr: enUS,
  de: enUS,
  fr: enUS,
};

// RTL languages
export const rtlLocales: Locale[] = ['fa', 'ar'];
export const isRtl = (locale: Locale) => rtlLocales.includes(locale);

// Get locale display names
export const localeNames: Record<Locale, string> = {
  en: 'English',
  fa: 'فارسی',
  ar: 'العربية',
  tr: 'Türkçe',
  de: 'Deutsch',
  fr: 'Français',
};

// Get currency symbol and format based on locale
export const currencyFormats: Record<Locale, { symbol: string, format: string }> = {
  en: { symbol: '$', format: '${{amount}}' },
  fa: { symbol: 'تومان', format: '{{amount}} تومان' },
  ar: { symbol: 'د.إ', format: '{{amount}} د.إ' },
  tr: { symbol: '₺', format: '{{amount}}₺' },
  de: { symbol: '€', format: '{{amount}}€' },
  fr: { symbol: '€', format: '{{amount}}€' },
};

// Format dates based on the user's locale
export const formatDateLocalized = (date: Date | number, format: string, locale: Locale): string => {
  return formatDate(date, format, { locale: dateLocales[locale] });
};

// Format relative time based on the user's locale (e.g., '2 days ago')
export const formatRelativeLocalized = (date: Date | number, baseDate: Date | number, locale: Locale): string => {
  return formatRelative(date, baseDate, { locale: dateLocales[locale] });
};

// Format distance between dates based on the user's locale (e.g., 'about 2 hours')
export const formatDistanceLocalized = (date: Date | number, baseDate: Date | number, locale: Locale): string => {
  return formatDistance(date, baseDate, { locale: dateLocales[locale], addSuffix: true });
};

// Create i18n instance with enhanced configuration
const createI18nInstance = (locale: Locale, namespace: string) => {
  const i18nInstance = createInstance();
  
  i18nInstance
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
            const locale = lng as Locale || 'en';
            return new Intl.NumberFormat(locale, { 
              style: 'currency', 
              currency: locale === 'fa' ? 'IRR' : locale === 'tr' ? 'TRY' : 'USD'
            }).format(value);
          }
          if (format === 'date' && value instanceof Date) {
            const locale = lng as Locale || 'en';
            return formatDateLocalized(value, 'PP', locale);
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

export function useTranslation(locale: Locale, namespace: string = 'common') {
  const i18n = createI18nInstance(locale, namespace);
  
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
    dir: isRtl(locale) ? 'rtl' : 'ltr',
    formatDate: (date: Date, format: string = 'PP') => formatDateLocalized(date, format, locale),
    formatRelative: (date: Date, baseDate: Date = new Date()) => formatRelativeLocalized(date, baseDate, locale),
    formatDistance: (date: Date, baseDate: Date = new Date()) => formatDistanceLocalized(date, baseDate, locale),
    formatCurrency: (amount: number) => {
      const format = currencyFormats[locale]?.format || '{{amount}}';
      return format.replace('{{amount}}', amount.toLocaleString(locale));
    }
  };
}

// Hook for client components
export function useClientTranslation(namespace: string = 'common') {
  const locale = (document.documentElement.lang || 'en') as Locale;
  return useTranslation(locale, namespace);
}

// Get locale from path or context for server components
export function getLocaleFromPath(path: string): Locale {
  if (!path) return 'en';
  
  // Extract locale from the path (e.g., /en/dashboard, /fa/dashboard)
  const segments = path.split('/').filter(Boolean);
  const locale = segments[0] as Locale;
  
  // Check if the first segment is a valid locale
  if (locales.includes(locale)) {
    return locale;
  }
  
  return 'en';
} 