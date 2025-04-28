import React from 'react';
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import localFont from 'next/font/local';
import "./globals.css";
import { NotificationProvider } from "../components/Notification";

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
    <html lang="fa" dir="rtl" className={`${inter.variable}`}>
      <body className={`font-sans`}>
        <NotificationProvider>
          {children}
        </NotificationProvider>
      </body>
    </html>
  );
} 