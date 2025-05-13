import React, { useEffect } from 'react';
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import localFont from 'next/font/local';
import "./globals.css";
import { NotificationProvider } from "../components/Notification";
import { locales, isRtl } from '../i18n/config'; 
import { initSentry } from '../lib/sentry';

// Initialize Sentry for error monitoring
if (typeof window !== 'undefined') {
  initSentry();
}

// Define the Inter font as fallback
const inter = Inter({ subsets: ["latin"], variable: '--font-inter' });

export const metadata: Metadata = {
  title: {
    default: "MelliGold | Online Gold Trading Platform",
    template: "%s | MelliGold"
  },
  description: "A secure and regulated platform for online gold trading with physical delivery options",
  keywords: ["gold trading", "investment", "gold", "online trading", "digital gold"],
  authors: [{ name: "MelliGold Team" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://melligold.com",
    siteName: "MelliGold",
    title: "MelliGold - Online Gold Trading Platform",
    description: "A secure and regulated platform for online gold trading with physical delivery options",
    images: [
      {
        url: "/images/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "MelliGold Trading Platform"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "MelliGold - Online Gold Trading Platform",
    description: "A secure and regulated platform for online gold trading with physical delivery options",
    images: ["/images/twitter-image.jpg"]
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon-16x16.png",
    apple: "/apple-touch-icon.png"
  },
  manifest: "/site.webmanifest",
  metadataBase: new URL("https://melligold.com"),
  viewport: "width=device-width, initial-scale=1",
  themeColor: "#FFB000",
  colorScheme: "light dark"
};

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params?: { locale?: string };
}>) {
  // Default to Farsi if no locale is specified
  const locale = params?.locale || 'fa';
  const direction = isRtl(locale as any) ? 'rtl' : 'ltr';
  
  return (
    <html lang={locale} dir={direction} className={`${inter.variable}`}>
      <body className={`font-sans`}>
        <NotificationProvider>
          {children}
        </NotificationProvider>
      </body>
    </html>
  );
} 