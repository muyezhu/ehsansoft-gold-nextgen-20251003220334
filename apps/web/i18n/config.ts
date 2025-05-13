import { use } from 'react';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import resourcesToBackend from 'i18next-resources-to-backend';

export const locales = ['en', 'fa'] as const;
export type Locale = (typeof locales)[number];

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
      interpolation: {
        escapeValue: false,
      },
      react: {
        useSuspense: false,
      },
    });
  
  return i18nInstance;
};

export function useTranslation(locale: Locale, namespace: string = 'common') {
  const i18n = createI18nInstance(locale, namespace);
  const t = (key: string, options?: Record<string, any>) => i18n.t(key, options);
  
  return { t };
}

// Hook for client components
export function useClientTranslation(namespace: string = 'common') {
  const locale = document.documentElement.lang as Locale || 'en';
  return useTranslation(locale, namespace);
} 