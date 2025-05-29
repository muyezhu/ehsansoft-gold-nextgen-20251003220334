/**
 * Font loading utilities
 * 
 * This module provides utilities for optimizing font loading
 * by preloading critical fonts and lazy-loading non-critical fonts.
 */

/**
 * Configuration for font preloading
 */
export interface FontPreloadConfig {
  /**
   * Font family name
   */
  family: string;
  
  /**
   * Font URL
   */
  url: string;
  
  /**
   * Font format (woff2, woff, etc.)
   */
  format?: 'woff2' | 'woff' | 'truetype' | 'opentype' | 'embedded-opentype' | 'svg';
  
  /**
   * Font weight
   */
  weight?: string | number;
  
  /**
   * Font style
   */
  style?: 'normal' | 'italic' | 'oblique';
  
  /**
   * Font display strategy
   */
  display?: 'auto' | 'block' | 'swap' | 'fallback' | 'optional';
  
  /**
   * Whether this is a variable font
   */
  variable?: boolean;
}

/**
 * Creates an HTML link element for preloading a font
 */
export function createFontPreloadLink(config: FontPreloadConfig): HTMLLinkElement {
  const link = document.createElement('link');
  link.rel = 'preload';
  link.href = config.url;
  link.as = 'font';
  
  if (config.format) {
    link.type = `font/${config.format}`;
  }
  
  // Set crossorigin attribute for CORS
  link.crossOrigin = 'anonymous';
  
  return link;
}

/**
 * Creates a font face definition for a font
 */
export function createFontFaceDefinition(config: FontPreloadConfig): string {
  return `
    @font-face {
      font-family: '${config.family}';
      src: url('${config.url}') format('${config.format || 'woff2'}');
      font-weight: ${config.weight || 'normal'};
      font-style: ${config.style || 'normal'};
      font-display: ${config.display || 'swap'};
      ${config.variable ? 'font-variation-settings: normal;' : ''}
    }
  `;
}

// List of critical fonts to preload (used in headers, key UI elements)
export const CRITICAL_FONTS: FontPreloadConfig[] = [
  {
    family: 'Inter',
    url: '/fonts/inter-var.woff2',
    format: 'woff2',
    variable: true,
    display: 'swap'
  },
  {
    family: 'Vazirmatn',
    url: '/fonts/vazirmatn-regular.woff2',
    format: 'woff2',
    weight: 400,
    display: 'swap'
  }
];

// Additional fonts that can be lazy-loaded
export const ADDITIONAL_FONTS: FontPreloadConfig[] = [
  {
    family: 'Vazirmatn',
    url: '/fonts/vazirmatn-bold.woff2',
    format: 'woff2',
    weight: 700,
    display: 'swap'
  },
  {
    family: 'Inter',
    url: '/fonts/inter-bold.woff2',
    format: 'woff2',
    weight: 700,
    display: 'swap'
  }
];

/**
 * Preload critical fonts for better performance
 * Call this function at app initialization
 */
export function preloadCriticalFonts(): void {
  if (typeof document === 'undefined') {
    return;
  }
  
  // Add preload links to head
  CRITICAL_FONTS.forEach(fontConfig => {
    const link = createFontPreloadLink(fontConfig);
    document.head.appendChild(link);
  });
}

/**
 * Lazy load additional fonts
 * Call this function after the page has loaded
 */
export function lazyLoadAdditionalFonts(): void {
  if (typeof document === 'undefined') {
    return;
  }
  
  // Create a stylesheet for font-face definitions
  const style = document.createElement('style');
  
  // Add font-face definitions for additional fonts
  ADDITIONAL_FONTS.forEach(fontConfig => {
    style.textContent += createFontFaceDefinition(fontConfig);
  });
  
  // Append stylesheet to head
  document.head.appendChild(style);
  
  // Optionally preload these fonts too, but with low priority
  const lazyLoadFonts = () => {
    ADDITIONAL_FONTS.forEach(fontConfig => {
      const link = createFontPreloadLink(fontConfig);
      link.setAttribute('data-priority', 'low');
      document.head.appendChild(link);
    });
  };
  
  // Use requestIdleCallback or setTimeout to load fonts when the browser is idle
  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(lazyLoadFonts);
  } else {
    setTimeout(lazyLoadFonts, 1000);
  }
} 