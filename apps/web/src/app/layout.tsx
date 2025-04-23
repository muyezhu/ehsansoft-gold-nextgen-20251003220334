import type { Metadata } from "next";
import { Inter } from "next/font/google";
import localFont from 'next/font/local';
import "./globals.css";
import { Analytics } from "@vercel/analytics/react";
import { NotificationProvider } from "../components/Notification";

// Define the Yekan font
const yekan = localFont({
  src: [
    {
      path: '../public/fonts/Yekan.woff2',
      weight: '400',
      style: 'normal',
    },
    // Using the same font for bold since YekanBold is missing
    {
      path: '../public/fonts/Yekan.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-yekan',
});

// Define the Inter font as fallback
const inter = Inter({ subsets: ["latin"], variable: '--font-inter' });

export const metadata: Metadata = {
  title: "ملّی گلد | خرید و فروش آنلاین طلا",
  description: "سامانه قانونی و امن برای خرید و فروش طلا به صورت آنلاین و با تحویل فیزیکی",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className={`${yekan.variable} ${inter.variable}`}>
      <body className={`font-yekan`}>
        <NotificationProvider>
          {children}
        </NotificationProvider>
        <Analytics />
      </body>
    </html>
  );
} 