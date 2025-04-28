import { ImageLoaderProps } from 'next/image';

/**
 * Custom image loader for optimized image delivery
 * Can be used with CDNs or image optimization services
 */
export const customImageLoader = ({ src, width, quality }: ImageLoaderProps): string => {
  // For production, consider using a proper CDN like Cloudinary, Imgix, etc.
  // This is a placeholder implementation
  return `${src}?w=${width}&q=${quality || 75}`;
};

/**
 * Generate responsive image srcSet based on viewport sizes
 */
export const generateSrcSet = (src: string, sizes: number[] = [640, 750, 828, 1080, 1200]): string => {
  return sizes.map(size => `${src}?w=${size} ${size}w`).join(', ');
};

/**
 * Get appropriate image size based on device
 */
export const getImageSize = (
  deviceType: 'mobile' | 'tablet' | 'desktop' | 'unknown' = 'unknown'
): { width: number; height: number } => {
  switch (deviceType) {
    case 'mobile':
      return { width: 640, height: 750 };
    case 'tablet':
      return { width: 1080, height: 1200 };
    case 'desktop':
      return { width: 1920, height: 1080 };
    default:
      return { width: 1080, height: 750 };
  }
};

/**
 * Detect user device type based on user agent
 */
export const detectDevice = (userAgent: string | undefined): 'mobile' | 'tablet' | 'desktop' | 'unknown' => {
  if (!userAgent) return 'unknown';
  
  const mobileRegex = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;
  const tabletRegex = /iPad|Tablet|PlayBook/i;
  
  if (tabletRegex.test(userAgent)) return 'tablet';
  if (mobileRegex.test(userAgent)) return 'mobile';
  return 'desktop';
};

/**
 * Generate optimized image props for Next.js Image component
 */
export const getOptimizedImageProps = (
  src: string,
  alt: string,
  priority: boolean = false,
  deviceType: 'mobile' | 'tablet' | 'desktop' | 'unknown' = 'unknown'
) => {
  const { width, height } = getImageSize(deviceType);
  
  return {
    src,
    alt,
    width,
    height,
    loading: priority ? 'eager' : 'lazy',
    placeholder: 'blur',
    blurDataURL: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9IiNmMmYyZjIiLz48L3N2Zz4=', // Light gray SVG
    quality: 90,
  };
};

/**
 * Throttle function for performance optimization
 */
export function throttle<T extends (...args: any[]) => any>(func: T, wait: number): (...args: Parameters<T>) => void {
  let lastCall = 0;
  return function(...args: Parameters<T>) {
    const now = Date.now();
    if (now - lastCall >= wait) {
      lastCall = now;
      func(...args);
    }
  };
}

/**
 * Check if the browser supports WebP format
 */
export const supportsWebP = async (): Promise<boolean> => {
  if (typeof window === 'undefined') return false;
  
  const webpData = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
  
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = webpData;
  });
};

/**
 * Detect browser support for modern image formats
 */
export const getOptimalImageFormat = async (): Promise<'webp' | 'jpeg' | 'png'> => {
  const hasWebP = await supportsWebP();
  return hasWebP ? 'webp' : 'jpeg';
};

/**
 * Helper to transform image URL to optimal format
 */
export const transformToOptimalFormat = async (url: string): Promise<string> => {
  const format = await getOptimalImageFormat();
  
  // Remove existing extension if there's any
  const baseUrl = url.replace(/\.[^/.]+$/, '');
  
  return `${baseUrl}.${format}`;
}; 