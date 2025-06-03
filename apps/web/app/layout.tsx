import './globals.css';
import { Inter, Poppins } from 'next/font/google';
import type { Metadata } from 'next';
import { Providers } from './providers';
import { AuthButtons } from '@/components/ui/AuthButtons';
import { Toaster } from "@/components/ui/toaster";
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { LiveAnnouncer } from '@/components/a11y/live-announcer';
import { KeyboardNavigation } from '@/components/a11y/keyboard-navigation';
import { verifySecrets } from '@/lib/utils/secrets-check';
import { locales, isRtlLocale, AppLocale } from '@/i18n/config';
import { getLocaleFromPath } from '@/i18n/config';
import { usePageMonitoring, ErrorBoundary } from '@/hooks/useMonitoring';
import { DevMonitorWrapper } from '@/components/ui/dev-monitor';
import { SkipToContent } from '@/components/a11y/skip-to-content';

// Verify that no default secrets are being used in production
if (typeof window !== 'undefined') {
  // Client-side secrets check
  verifySecrets();
}

// Font optimization
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const poppins = Poppins({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-poppins',
});

// Import Vazirmatn font for Farsi/Arabic script
import localFont from 'next/font/local';

// Load Vazirmatn font with variable settings
const vazirmatn = localFont({
  src: [
    {
      path: '../public/fonts/vazirmatn-regular.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../public/fonts/vazirmatn-bold.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  display: 'swap',
  variable: '--font-vazirmatn',
});

export const metadata: Metadata = {
  title: {
    default: 'MelliGold | Secure Gold Trading Platform',
    template: '%s | MelliGold',
  },
  description: 'Buy and sell gold securely with real-time pricing and secure transactions.',
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-icon.png',
  },
  // Set up viewport
  viewport: {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
  },
  // Additional metadata
  keywords: 'gold, trading, investment, secure, melligold',
  authors: [{ name: 'MelliGold Team' }],
  category: 'Finance',
  // Open Graph
  openGraph: {
    type: 'website',
    siteName: 'MelliGold',
    title: 'MelliGold | Secure Gold Trading Platform',
    description: 'Buy and sell gold securely with real-time pricing and secure transactions.',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'MelliGold - Secure Gold Trading Platform',
      },
    ],
  },
  // Twitter Card
  twitter: {
    card: 'summary_large_image',
    title: 'MelliGold | Secure Gold Trading Platform',
    description: 'Buy and sell gold securely with real-time pricing and secure transactions.',
    images: ['/twitter-image.jpg'],
  },
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

interface RootLayoutProps {
  children: React.ReactNode;
  params: {
    locale: AppLocale;
  };
}

// Fallback UI for when an error occurs
function ErrorFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="bg-card p-8 rounded-lg shadow-lg max-w-md w-full">
        <h2 className="text-xl font-bold text-destructive mb-4">Something went wrong</h2>
        <p className="text-muted-foreground mb-6">
          We're sorry, but there was an error loading this page. Our team has been notified.
        </p>
        <div className="flex space-x-4">
          <a 
            href="/"
            className="flex-1 py-2 px-4 bg-primary text-primary-foreground rounded-md text-center hover:bg-primary/90 transition-colors"
          >
            Go to homepage
          </a>
          <button 
            onClick={() => window.location.reload()}
            className="flex-1 py-2 px-4 bg-secondary text-secondary-foreground rounded-md text-center hover:bg-secondary/90 transition-colors"
          >
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}

function RootLayoutContent({ children, locale, isRtl }: { 
  children: React.ReactNode;
  locale: string;
  isRtl: boolean;
}) {
  // Initialize page monitoring
  usePageMonitoring();
  
  return (
    <DevMonitorWrapper>
      <Providers>
        <KeyboardNavigation>
          <LiveAnnouncer>
            <SkipToContent contentId="main-content" />
            <header className="bg-card shadow-sm border-b border-border">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16">
                  <div className="flex">
                    <div className="flex-shrink-0 flex items-center">
                      {/* Site branding. For optimal accessibility and SEO, ensure each page also has a unique H1 heading describing its main content. If a page-specific H1 exists, this element might be better as a div or p styled as a heading. */}
                      <h1 className="text-2xl font-bold text-primary">MelliGold</h1>
                    </div>
                    <nav className="hidden sm:ml-6 sm:flex sm:space-x-8">
                      <a href="/" className="border-primary text-foreground inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                        Home
                      </a>
                      <a href="/dashboard" className="border-transparent text-muted-foreground hover:border-muted hover:text-foreground inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                        Dashboard
                      </a>
                      <a href="/wallet/gold" className="border-transparent text-muted-foreground hover:border-muted hover:text-foreground inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                        Gold Wallet
                      </a>
                      <a href="/wallet/irt" className="border-transparent text-muted-foreground hover:border-muted hover:text-foreground inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                        Rial Wallet
                      </a>
                    </nav>
                  </div>
                  <div className="hidden sm:ml-6 sm:flex sm:items-center space-x-4">
                    <button type="button" className="bg-background p-1 rounded-full text-muted-foreground hover:text-foreground focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                      <span className="sr-only">View notifications</span>
                      <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                      </svg>
                    </button>

                    <ThemeToggle />
                    <LanguageSwitcher />

                    <div className="relative">
                      <AuthButtons />
                    </div>
                  </div>
                </div>
              </div>
            </header>
            <main id="main-content" tabIndex={-1} className="min-h-screen">
              <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                {children}
              </div>
            </main>
            <footer className="bg-card border-t border-border">
              <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 md:flex md:items-center md:justify-between lg:px-8">
                <div className="flex justify-center space-x-6 md:order-2">
                  <a href="#" className="text-muted-foreground hover:text-foreground">
                    <span className="sr-only">Twitter</span>
                    <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84" />
                    </svg>
                  </a>
                  <a href="#" className="text-muted-foreground hover:text-foreground">
                    <span className="sr-only">GitHub</span>
                    <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
                    </svg>
                  </a>
                </div>
                <div className="mt-8 md:mt-0 md:order-1">
                  <p className="text-center text-base text-muted-foreground">
                    &copy; 2025 MelliGold. All rights reserved.
                  </p>
                </div>
              </div>
            </footer>
          </LiveAnnouncer>
        </KeyboardNavigation>
      </Providers>
      <Toaster />
    </DevMonitorWrapper>
  );
}

export default function RootLayout({ children, params }: RootLayoutProps) {
  // Get the locale from the params
  const locale = params.locale || 'en';
  
  // Check if the locale is RTL
  const isRtl = isRtlLocale(locale);
  
  return (
    <html 
      lang={locale} 
      dir={isRtl ? 'rtl' : 'ltr'} 
      className={`${inter.variable} ${poppins.variable} ${vazirmatn.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        {/* Preconnect to key domains */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        
        {/* Preload critical assets */}
        <link rel="preload" href="/images/logo.svg" as="image" type="image/svg+xml" />
      </head>
      <body className={`min-h-screen bg-background font-sans ${isRtl ? 'font-vazirmatn' : 'font-inter'}`}>
        <ErrorBoundary fallback={<ErrorFallback />}>
          <RootLayoutContent locale={locale} isRtl={isRtl}>
            {children}
          </RootLayoutContent>
        </ErrorBoundary>
      </body>
    </html>
  );
} 