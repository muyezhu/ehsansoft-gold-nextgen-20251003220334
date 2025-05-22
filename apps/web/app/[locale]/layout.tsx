import { Locale, locales, rtlLocales } from '@/i18n/config';
import '@/styles/globals.css';
import { GeistSans } from 'geist/font/sans';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Providers } from '@/components/providers/Providers';

export const metadata: Metadata = {
  title: 'MelliGold - Premium Gold Investment Platform',
  description: 'Buy, sell, and manage your gold assets with ease.',
};

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default function LocaleLayout({
  children,
  params: { locale },
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  // Check if the locale is supported
  if (!locales.includes(locale as Locale)) {
    notFound();
  }

  // Determine the direction based on the locale
  const isRtl = rtlLocales.includes(locale as Locale);
  const dir = isRtl ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={dir} className={`${GeistSans.variable} font-sans ${isRtl ? 'rtl' : ''}`}>
      <body className="min-h-screen bg-background">
        <Providers locale={locale as Locale}>
          {children}
        </Providers>
      </body>
    </html>
  );
} 