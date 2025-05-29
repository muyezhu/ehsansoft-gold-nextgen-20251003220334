import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { allFAQs } from 'contentlayer/generated';
import { MDXContent } from '../MDXContent';

interface FAQPageParams {
  params: {
    slug: string;
  };
}

// Enable Incremental Static Regeneration with a 1 hour revalidation period
export const revalidate = 3600;

export async function generateStaticParams() {
  return allFAQs.map((faq) => ({
    slug: faq.slug,
  }));
}

export async function generateMetadata({ params }: FAQPageParams) {
  const faq = allFAQs.find((faq) => faq.slug === params.slug);

  if (!faq) {
    return {
      title: 'FAQ سوال یافت نشد',
      description: 'صفحه مورد نظر یافت نشد.',
    };
  }

  return {
    title: `${faq.title} | سوالات متداول ملی‌گلد`,
    description: faq.excerpt,
    openGraph: {
      title: `${faq.title} | سوالات متداول ملی‌گلد`,
      description: faq.excerpt,
    },
  };
}

export default function FAQPage({ params }: FAQPageParams) {
  const faq = allFAQs.find((faq) => faq.slug === params.slug);

  if (!faq) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <Link href="/faq" className="inline-flex items-center text-primary hover:underline">
          <ChevronLeft className="h-4 w-4 ml-1" />
          <span>بازگشت به سوالات متداول</span>
        </Link>
      </div>

      <article className="bg-white rounded-xl shadow-sm p-6 md:p-8">
        {/* Category Badge */}
        <div className="mb-6">
          <span className="inline-block bg-primary/10 text-primary text-sm px-3 py-1 rounded-full">
            {faq.category}
          </span>
        </div>

        {/* Title */}
        <h1 className="text-3xl font-bold text-gray-900 mb-6">{faq.title}</h1>

        {/* Tags */}
        {faq.tags && faq.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {faq.tags.map((tag) => (
              <span key={tag} className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Last updated info */}
        {faq.updatedAt && (
          <p className="text-sm text-gray-500 mb-8">
            آخرین بروزرسانی: {new Date(faq.updatedAt).toLocaleDateString('fa-IR')}
          </p>
        )}

        {/* MDX Content */}
        <div className="prose prose-lg max-w-none">
          <MDXContent code={faq.body.code} />
        </div>
      </article>

      {/* Schema.org structured data for FAQ */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: faq.title,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: faq.excerpt,
                },
              },
            ],
          }),
        }}
      />
    </div>
  );
} 