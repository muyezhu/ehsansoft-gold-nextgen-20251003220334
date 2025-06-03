'use client';

// Opting for client component for simplicity with params.locale for now.
// If a proper i18n setup (like react-i18next with server-side language detection)
// is in place, this could be a server component using that.

import React from 'react';
import Link from 'next/link'; // For linking back

// Assuming a generic PageHeader or similar component might not exist or be complex to import
// For now, direct styling.

export default function FastBuyPage({ params }: { params: { locale: string } }) {
  const isFarsi = params.locale === 'fa';

  const title = isFarsi ? 'خرید سریع' : 'Fast Buy';
  const message = isFarsi
    ? 'این ویژگی در حال توسعه است و به زودی در دسترس شما قرار خواهد گرفت.'
    : 'This feature is currently under development and will be available soon!';
  const back_to_dashboard = isFarsi ? 'بازگشت به داشبورد' : 'Back to Dashboard';
  const dashboard_link = `/${params.locale}/dashboard`;


  return (
    <div className="container mx-auto flex flex-col items-center justify-center min-h-[calc(100vh-200px)] py-12 px-4 text-center">
      {/* Placeholder for a potential site-wide header/navbar */}
      {/* <SiteHeader /> */}

      <div className="bg-card p-8 rounded-lg shadow-lg max-w-md w-full">
        <h1 className="text-3xl font-bold mb-6 text-primary">
          {title}
        </h1>
        <p className="text-lg text-muted-foreground mb-8">
          {message}
        </p>
        <Link href={dashboard_link} legacyBehavior>
          <a className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
            {back_to_dashboard}
          </a>
        </Link>
      </div>

      {/* Placeholder for a potential site-wide footer */}
      {/* <SiteFooter /> */}
    </div>
  );
}
