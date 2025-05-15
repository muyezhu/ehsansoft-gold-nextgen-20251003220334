import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { format } from 'date-fns';
import prisma from '@/lib/prisma';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { getInitials } from '@/lib/utils';

// MDX components
import { Callout } from '@/components/content/Callout';
import { CodeBlock } from '@/components/content/CodeBlock';

// Metadata for SEO
export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const content = await getContentBySlug(params.slug);
  
  if (!content) {
    return {
      title: 'Blog Post Not Found',
      description: 'The requested blog post could not be found.',
    };
  }
  
  return {
    title: content.title,
    description: content.excerpt || `Read about ${content.title} on MelliGold`,
    openGraph: {
      title: content.title,
      description: content.excerpt || `Read about ${content.title} on MelliGold`,
      images: content.featuredImage ? [content.featuredImage] : [],
      type: 'article',
    },
  };
}

// Get content by slug
async function getContentBySlug(slug: string) {
  try {
    const content = await prisma.content.findUnique({
      where: { 
        slug,
        status: 'PUBLISHED',
        publishedAt: {
          lte: new Date(),
        },
        type: 'BLOG',
      },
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
    
    if (!content) {
      return null;
    }
    
    // Increment view count if needed
    // This could be done with analytics middleware instead
    try {
      const analytics = await prisma.contentAnalytics.findUnique({
        where: { contentId: content.id },
      });
      
      if (analytics) {
        await prisma.contentAnalytics.update({
          where: { contentId: content.id },
          data: { views: { increment: 1 } },
        });
      } else {
        await prisma.contentAnalytics.create({
          data: {
            contentId: content.id,
            views: 1,
            uniqueVisitors: 1,
          },
        });
      }
    } catch (error) {
      console.error('Error updating analytics:', error);
    }
    
    return content;
  } catch (error) {
    console.error('Error fetching content:', error);
    return null;
  }
}

// Custom MDX components
const components = {
  Callout,
  CodeBlock,
  // Add more custom components as needed
};

export default async function BlogPostPage({ params }: { params: { slug: string } }) {
  const content = await getContentBySlug(params.slug);
  
  if (!content) {
    notFound();
  }
  
  const publicationDate = content.publishedAt 
    ? format(new Date(content.publishedAt), 'MMMM d, yyyy')
    : null;
  
  return (
    <main className="container max-w-4xl px-4 py-8 mx-auto">
      {/* Featured Image */}
      {content.featuredImage && (
        <div className="mb-8 rounded-lg overflow-hidden aspect-video relative">
          <Image
            src={content.featuredImage}
            alt={content.title}
            className="object-cover"
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 70vw, 1000px"
            priority
          />
        </div>
      )}
      
      {/* Title and Meta */}
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold mb-4">{content.title}</h1>
        
        {content.excerpt && (
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-4">
            {content.excerpt}
          </p>
        )}
        
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center">
            <Avatar className="h-10 w-10 mr-3">
              <AvatarImage src={content.author?.image || ''} alt={content.author?.name || 'Author'} />
              <AvatarFallback>{getInitials(content.author?.name || 'Unknown Author')}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium">{content.author?.name || 'Unknown Author'}</p>
              {publicationDate && (
                <p className="text-xs text-gray-500">{publicationDate}</p>
              )}
            </div>
          </div>
          
          <div className="flex gap-2 flex-wrap">
            {content.tags?.map((tag: string) => (
              <Badge key={tag} variant="outline" className="capitalize">
                {tag}
              </Badge>
            ))}
          </div>
        </div>
      </div>
      
      {/* Content */}
      <Card className="border border-gray-200 dark:border-gray-800 rounded-lg shadow-sm overflow-hidden">
        <CardContent className="pt-6 pb-8 px-6 md:px-8 prose dark:prose-invert max-w-none">
          <MDXRemote source={content.content} components={components} />
        </CardContent>
      </Card>
    </main>
  );
} 