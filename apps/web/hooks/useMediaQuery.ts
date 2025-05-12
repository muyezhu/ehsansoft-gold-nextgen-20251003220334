import { useState, useEffect } from 'react';

/**
 * A hook that returns true if the media query matches.
 * This can be used to conditionally render components based on screen size
 * or other media features.
 * 
 * @example
 * // Check if the screen is small (mobile)
 * const isMobile = useMediaQuery('(max-width: 768px)');
 * 
 * // Check if the user prefers dark mode
 * const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)');
 * 
 * @param query The media query to check
 * @returns Boolean indicating if the media query matches
 */
export function useMediaQuery(query: string): boolean {
  // Initialize with null and update after mount to avoid hydration issues
  const [matches, setMatches] = useState<boolean>(false);
  const [isClient, setIsClient] = useState<boolean>(false);

  useEffect(() => {
    setIsClient(true);
    
    // Check if window is available (client-side)
    if (typeof window !== 'undefined') {
      const media = window.matchMedia(query);
      
      // Set initial value
      setMatches(media.matches);
      
      // Define listener
      const listener = (event: MediaQueryListEvent) => {
        setMatches(event.matches);
      };
      
      // Add listener
      media.addEventListener('change', listener);
      
      // Cleanup
      return () => {
        media.removeEventListener('change', listener);
      };
    }
  }, [query]);

  // Only return true matches on the client to avoid hydration issues
  return isClient ? matches : false;
}

/**
 * Predefined breakpoints for ease of use
 */
export const breakpoints = {
  sm: '(min-width: 640px)',
  md: '(min-width: 768px)',
  lg: '(min-width: 1024px)',
  xl: '(min-width: 1280px)',
  '2xl': '(min-width: 1536px)',
  
  // Mobile-first variants (useful for mobile-first design)
  mobile: '(max-width: 639px)',
  tablet: '(min-width: 640px) and (max-width: 1023px)',
  desktop: '(min-width: 1024px)',
  
  // Feature detection
  dark: '(prefers-color-scheme: dark)',
  light: '(prefers-color-scheme: light)',
  reducedMotion: '(prefers-reduced-motion: reduce)',
} as const;

/**
 * A hook that returns an object with boolean values for each breakpoint.
 * 
 * @example
 * const { isMobile, isTablet, isDesktop } = useBreakpoints();
 * 
 * @returns Object with boolean values for common breakpoints
 */
export function useBreakpoints() {
  const isSm = useMediaQuery(breakpoints.sm);
  const isMd = useMediaQuery(breakpoints.md);
  const isLg = useMediaQuery(breakpoints.lg);
  const isXl = useMediaQuery(breakpoints.xl);
  const is2Xl = useMediaQuery(breakpoints['2xl']);
  
  const isMobile = useMediaQuery(breakpoints.mobile);
  const isTablet = useMediaQuery(breakpoints.tablet);
  const isDesktop = useMediaQuery(breakpoints.desktop);
  
  const prefersDark = useMediaQuery(breakpoints.dark);
  const prefersLight = useMediaQuery(breakpoints.light);
  const prefersReducedMotion = useMediaQuery(breakpoints.reducedMotion);
  
  return {
    isSm,
    isMd,
    isLg,
    isXl,
    is2Xl,
    isMobile,
    isTablet,
    isDesktop,
    prefersDark,
    prefersLight,
    prefersReducedMotion,
  };
}

export default useMediaQuery; 