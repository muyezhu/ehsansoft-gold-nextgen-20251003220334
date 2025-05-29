'use client';

import { useState, useEffect } from 'react';
import { useInView } from 'react-intersection-observer';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// Dynamically import the Image component to reduce the initial bundle size
const OptimizedImage = dynamic(() => import('next/image'), {
  loading: () => <Skeleton className="h-full w-full rounded-md" />,
  ssr: false,
});

interface DynamicImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  fill?: boolean;
  sizes?: string;
  priority?: boolean;
  quality?: number;
  className?: string;
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  placeholder?: 'blur' | 'empty';
  blurDataURL?: string;
  onClick?: () => void;
}

/**
 * DynamicImage is an optimized image component that:
 * - Lazy loads images when they come into view
 * - Supports modern image formats (WebP, AVIF)
 * - Shows a loading skeleton
 * - Handles errors with fallbacks
 * - Optimizes for performance using next/dynamic
 */
export function DynamicImage({
  src,
  alt,
  width,
  height,
  fill = false,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  priority = false,
  quality = 80,
  className,
  objectFit = 'cover',
  placeholder = 'empty',
  blurDataURL,
  onClick,
}: DynamicImageProps) {
  const [imageSrc, setImageSrc] = useState<string>(src);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [hasError, setHasError] = useState<boolean>(false);
  const { ref, inView } = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  // Reset state when src changes
  useEffect(() => {
    setImageSrc(src);
    setIsLoaded(false);
    setHasError(false);
  }, [src]);

  // Handle image loading error
  const handleError = () => {
    setHasError(true);
    setImageSrc('/images/fallback-image.jpg');
  };

  // Object fit classes for Tailwind
  const objectFitClass = {
    cover: 'object-cover',
    contain: 'object-contain',
    fill: 'object-fill',
    none: 'object-none',
    'scale-down': 'object-scale-down',
  }[objectFit];

  return (
    <div
      ref={ref}
      className={cn(
        'relative overflow-hidden', 
        !isLoaded && !priority && 'animate-pulse bg-muted/30',
        className
      )}
      onClick={onClick}
    >
      {(inView || priority) && !hasError && (
        <OptimizedImage
          src={imageSrc}
          alt={alt}
          width={fill ? undefined : width}
          height={fill ? undefined : height}
          fill={fill}
          sizes={sizes}
          priority={priority}
          quality={quality}
          loading={priority ? 'eager' : 'lazy'}
          placeholder={placeholder}
          blurDataURL={blurDataURL}
          className={cn(
            'transition-opacity duration-300',
            !isLoaded && 'opacity-0',
            isLoaded && 'opacity-100',
            objectFitClass
          )}
          onLoadingComplete={() => setIsLoaded(true)}
          onError={handleError}
        />
      )}

      {hasError && (
        <div className="flex h-full w-full items-center justify-center bg-muted/20">
          <span className="text-xs text-muted-foreground">Failed to load image</span>
        </div>
      )}
    </div>
  );
} 