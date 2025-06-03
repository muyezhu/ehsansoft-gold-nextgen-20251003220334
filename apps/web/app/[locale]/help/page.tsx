'use client';

import Link from 'next/link';

export default function HelpPage({ params }: { params: { locale: string } }) {
  const isFa = params.locale === 'fa';
  const title = isFa ? 'راهنما / سوالات متداول' : 'Help / FAQ';
  const message = isFa
    ? 'بخش راهنما و سوالات متداول در حال حاضر در دست ساخت می باشد. لطفاً بعداً دوباره مراجعه کنید.'
    : 'Our Help and FAQ section is currently under construction. Please check back soon for updates.';
  const back_to_dashboard_text = isFa ? 'بازگشت به داشبورد' : 'Back to Dashboard';
  const dashboard_link_href = `/${params.locale}/dashboard`;

  return (
    <div className="container mx-auto flex flex-col items-center justify-center min-h-[calc(100vh-200px)] py-12 px-4 text-center" dir={isFa ? 'rtl' : 'ltr'}>
      <div className="bg-card p-8 sm:p-12 rounded-xl shadow-lg max-w-lg w-full border">
        <h1 className="text-3xl sm:text-4xl font-bold mb-6 text-primary">{title}</h1>
        <p className="text-lg sm:text-xl text-card-foreground mb-8">
          {message}
        </p>
        <Link href={dashboard_link_href} legacyBehavior={false}>
          <a className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-colors duration-150">
            {back_to_dashboard_text}
          </a>
        </Link>
      </div>
    </div>
  );
}
