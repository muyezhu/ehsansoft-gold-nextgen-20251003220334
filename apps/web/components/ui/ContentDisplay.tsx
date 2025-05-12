import React from 'react';
import { format } from 'date-fns';
import Link from 'next/link';
import Image from 'next/image';

interface Author {
  id: string;
  name: string;
  image?: string;
}

interface ContentProps {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  type: string;
  status: string;
  author: Author;
  published_at?: string;
  created_at: string;
  updated_at: string;
  tags: string[];
  metadata?: {
    featured_image?: string;
    seo_title?: string;
    seo_description?: string;
    [key: string]: any;
  };
}

export const ContentDisplay: React.FC<{ content: ContentProps }> = ({ content }) => {
  if (!content) return null;

  const {
    title,
    slug,
    content: contentBody,
    excerpt,
    type,
    author,
    published_at,
    tags,
    metadata,
  } = content;

  const formattedDate = published_at
    ? format(new Date(published_at), 'MMMM dd, yyyy')
    : format(new Date(content.created_at), 'MMMM dd, yyyy');

  const featuredImage = metadata?.featured_image;

  return (
    <article className="content-display max-w-4xl mx-auto">
      {featuredImage && (
        <div className="content-featured-image mb-6">
          <Image
            src={featuredImage}
            alt={title}
            width={1200}
            height={630}
            className="rounded-lg w-full h-auto"
            priority
          />
        </div>
      )}

      <div className="content-header mb-8">
        <h1 className="text-3xl font-bold mb-4">{title}</h1>
        
        <div className="content-meta flex items-center text-sm text-gray-600 mb-4">
          {author && (
            <div className="author-info flex items-center mr-4">
              {author.image && (
                <Image
                  src={author.image}
                  alt={author.name}
                  width={32}
                  height={32}
                  className="rounded-full mr-2"
                />
              )}
              <span>By {author.name}</span>
            </div>
          )}
          
          <div className="content-date mx-4">
            Published on {formattedDate}
          </div>
          
          {type && (
            <div className="content-type mx-4">
              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs uppercase">
                {type.replace(/_/g, ' ')}
              </span>
            </div>
          )}
        </div>
        
        {excerpt && (
          <div className="content-excerpt text-lg text-gray-600 mb-6">
            {excerpt}
          </div>
        )}
      </div>
      
      <div className="content-body prose prose-lg max-w-none mb-8" 
           dangerouslySetInnerHTML={{ __html: contentBody }} />
      
      {tags && tags.length > 0 && (
        <div className="content-tags flex flex-wrap gap-2 mt-6 mb-4">
          {tags.map((tag) => (
            <Link 
              key={tag} 
              href={`/content?tag=${encodeURIComponent(tag)}`}
              className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-full text-sm text-gray-700 transition"
            >
              #{tag}
            </Link>
          ))}
        </div>
      )}
    </article>
  );
};

// ContentList component for displaying multiple content items
export const ContentList: React.FC<{ 
  items: ContentProps[]; 
  viewType?: 'grid' | 'list';
}> = ({ 
  items, 
  viewType = 'grid' 
}) => {
  if (!items || items.length === 0) {
    return <div className="text-center py-10">No content found</div>;
  }

  return (
    <div className={viewType === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'space-y-8'}>
      {items.map((item) => (
        <ContentCard key={item.id} content={item} />
      ))}
    </div>
  );
};

// ContentCard component for displaying a content preview
export const ContentCard: React.FC<{ content: ContentProps }> = ({ content }) => {
  const {
    id,
    title,
    slug,
    excerpt,
    type,
    author,
    published_at,
    tags,
    metadata,
  } = content;

  const formattedDate = published_at 
    ? format(new Date(published_at), 'MMM dd, yyyy')
    : format(new Date(content.created_at), 'MMM dd, yyyy');
    
  const featuredImage = metadata?.featured_image;

  return (
    <Link href={`/content/${slug}`} className="content-card block hover:shadow-md transition duration-300 rounded-lg overflow-hidden border border-gray-200">
      {featuredImage && (
        <div className="content-image-container h-48 relative overflow-hidden">
          <Image
            src={featuredImage}
            alt={title}
            fill
            className="object-cover"
          />
        </div>
      )}
      
      <div className="content-card-body p-4">
        <div className="content-type mb-1">
          <span className="text-xs font-medium text-blue-600 uppercase">
            {type.replace(/_/g, ' ')}
          </span>
        </div>
        
        <h3 className="text-xl font-bold mb-2 line-clamp-2">{title}</h3>
        
        {excerpt && (
          <div className="content-excerpt text-gray-600 mb-4 line-clamp-3">
            {excerpt}
          </div>
        )}
        
        <div className="content-meta flex items-center justify-between text-sm text-gray-500 mt-auto">
          <div className="flex items-center">
            {author?.name && (
              <span className="mr-2">{author.name}</span>
            )}
            <span>{formattedDate}</span>
          </div>
          
          {tags && tags.length > 0 && (
            <div className="text-gray-500">
              #{tags[0]}{tags.length > 1 ? ` +${tags.length - 1}` : ''}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}; 