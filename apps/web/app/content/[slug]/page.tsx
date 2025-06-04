import React from "react";
import type { Metadata } from "next";
import { ContentDisplay } from "@/components/ui/ContentDisplay";
import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";

// Generate metadata for the page
export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const { slug } = params;

  // Fetch the content
  const content = await prisma.content.findUnique({
    where: { slug },
    include: {
      author: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!content || content.status !== "PUBLISHED") {
    return {
      title: "Content Not Found | MelliGold",
      description: "The requested content could not be found.",
    };
  }

  // Use SEO metadata if available, otherwise use content title and excerpt
  const seoTitle = content.metadata?.seo_title || content.title;
  const seoDescription =
    content.metadata?.seo_description ||
    content.excerpt ||
    `${content.title} - MelliGold`;

  return {
    title: `${seoTitle} | MelliGold`,
    description: seoDescription,
    openGraph: {
      title: seoTitle,
      description: seoDescription,
      images: content.metadata?.featured_image
        ? [content.metadata.featured_image]
        : [],
      type: "article",
      publishedTime: content.published_at?.toISOString(),
      authors: [content.author.name || "MelliGold"],
      tags: content.tags,
    },
  };
}

// Generate static paths for popular content
export async function generateStaticParams() {
  const contents = await prisma.content.findMany({
    where: {
      status: "PUBLISHED",
    },
    orderBy: {
      published_at: "desc",
    },
    take: 10, // Pre-generate the 10 most recent published contents
    select: {
      slug: true,
    },
  });

  return contents.map((content) => ({
    slug: content.slug,
  }));
}

export default async function ContentPage({
  params,
}: {
  params: { slug: string };
}) {
  const { slug } = params;

  // Fetch the content with author and analytics
  const content = await prisma.content.findUnique({
    where: { slug },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
      analytics: true,
    },
  });

  // If content doesn't exist or is not published, return 404
  if (!content || content.status !== "PUBLISHED") {
    notFound();
  }

  // Increment view count and fetch related content in parallel
  const analyticsPromise = content.analytics
    ? prisma.contentAnalytics.update({
        where: { content_id: content.id },
        data: {
          views: { increment: 1 },
          unique_visitors: { increment: 1 }, // Ideally check for unique visitors
        },
      })
    : Promise.resolve();

  const relatedContentPromise = prisma.content.findMany({
    where: {
      type: content.type,
      status: "PUBLISHED",
      id: { not: content.id }, // Exclude current content
      tags: {
        hasSome: content.tags, // Find content that shares at least one tag
      },
    },
    orderBy: {
      published_at: "desc",
    },
    take: 3, // Limit to 3 related items
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
    },
  });

  const [_, relatedContent] = await Promise.all([
    analyticsPromise,
    relatedContentPromise,
  ]);

  return (
    <div className="container mx-auto px-4 py-8">
      <ContentDisplay content={content} />

      {/* Related content section */}
      {relatedContent.length > 0 && (
        <div className="related-content mt-12">
          <h2 className="text-2xl font-bold mb-6">Related Articles</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedContent.map((item) => (
              <div
                key={item.id}
                className="related-content-card border rounded-lg overflow-hidden"
              >
                <a
                  href={`/content/${item.slug}`}
                  className="block hover:opacity-90 transition"
                >
                  {item.metadata?.featured_image && (
                    <div
                      className="h-40 bg-center bg-cover"
                      style={{
                        backgroundImage: `url(${item.metadata.featured_image})`,
                      }}
                    />
                  )}
                  <div className="p-4">
                    <h3 className="font-bold text-lg mb-2">{item.title}</h3>
                    {item.excerpt && (
                      <p className="text-gray-600 text-sm line-clamp-2 mb-2">
                        {item.excerpt}
                      </p>
                    )}
                    <span className="text-blue-600 text-sm">Read more</span>
                  </div>
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
