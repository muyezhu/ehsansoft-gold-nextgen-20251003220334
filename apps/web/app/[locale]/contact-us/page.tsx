'use client';

import Link from 'next/link';

export default function ContactUsPage({ params }: { params: { locale: string } }) {
  const isFa = params.locale === 'fa';
  const title = isFa ? 'تماس با ما' : 'Contact Us';
  const message = isFa
    ? 'صفحه تماس با ما در حال حاضر در دست ساخت می باشد. به زودی اطلاعات تماس در این صفحه قرار خواهد گرفت.'
    : 'The Contact Us page is currently under construction. Contact information will be available here soon.';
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
