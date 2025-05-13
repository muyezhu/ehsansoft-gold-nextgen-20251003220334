import { MetadataRoute } from 'next';
import { locales } from '../i18n/config';

export default function sitemap(): MetadataRoute.Sitemap {
  // Base URL for the site
  const baseUrl = 'https://melligold.com';
  
  // Static pages common across all locales
  const pages = [
    '',
    '/about',
    '/faq',
    '/contact',
    '/academy',
    '/terms',
    '/privacy',
    '/legal',
    '/blog',
  ];
  
  const staticPages = pages.flatMap(page => {
    return locales.map(locale => ({
      url: `${baseUrl}/${locale}${page}`,
      lastModified: new Date(),
      changeFrequency: page === '' ? 'daily' : 'weekly' as const,
      priority: page === '' ? 1.0 : 0.8,
    }));
  });
  
  // Here you would also dynamically generate URLs for blog posts, academy articles, etc.
  // Example for blog posts (would need to fetch from your CMS or database)
  // const blogPosts = await fetchBlogPosts();
  // const blogSitemapEntries = blogPosts.flatMap(post => {
  //   return locales.map(locale => ({
  //     url: `${baseUrl}/${locale}/blog/${post.slug}`,
  //     lastModified: new Date(post.updatedAt),
  //     changeFrequency: 'monthly' as const,
  //     priority: 0.6,
  //   }));
  // });
  
  return [
    ...staticPages,
    // ...blogSitemapEntries, // Uncomment when implemented
  ];
} 