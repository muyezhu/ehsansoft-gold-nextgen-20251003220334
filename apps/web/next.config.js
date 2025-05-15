/** @type {import('next').NextConfig} */

// Define PWA cache configuration
const withPWA = () => {
  return function withPWA(config) {
    return {
      ...config,
      pwa: {
        dest: 'public',
        disable: process.env.NODE_ENV === 'development',
        register: true,
        scope: '/',
        sw: 'service-worker.js',
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(?:gstatic|googleapis)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: {
                maxEntries: 4,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
              },
            },
          },
          {
            urlPattern: /\.(?:eot|otf|ttc|ttf|woff|woff2|font.css)$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'static-font-assets',
              expiration: {
                maxEntries: 4,
                maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days
              },
            },
          },
          {
            urlPattern: /\.(?:jpg|jpeg|gif|png|svg|ico|webp)$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'static-image-assets',
              expiration: {
                maxEntries: 64,
                maxAgeSeconds: 24 * 60 * 60, // 24 hours
              },
            },
          },
          {
            urlPattern: /\/_next\/static.+\.js$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'next-static-js-assets',
              expiration: {
                maxEntries: 32,
                maxAgeSeconds: 24 * 60 * 60, // 24 hours
              },
            },
          },
          {
            urlPattern: /\/api\/price\/?$/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'price-api-cache',
              expiration: {
                maxEntries: 16,
                maxAgeSeconds: 60, // 60 seconds
              },
              networkTimeoutSeconds: 3, // Timeout after 3 seconds
            },
          },
          {
            urlPattern: /\/api\/.+/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'apis-cache',
              expiration: {
                maxEntries: 32,
                maxAgeSeconds: 5 * 60, // 5 minutes
              },
              networkTimeoutSeconds: 5,
            },
          },
          {
            urlPattern: /.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'others',
              expiration: {
                maxEntries: 32,
                maxAgeSeconds: 15 * 60, // 15 minutes
              },
              networkTimeoutSeconds: 5,
            },
          },
        ],
      },
    };
  };
};

const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  poweredByHeader: false,
  compress: true,
  experimental: {
    optimizeCss: true,
    optimizePackageImports: ['react-icons', '@heroicons/react'],
    scrollRestoration: true,
  },
  i18n: {
    locales: ['en', 'fa', 'ar', 'tr', 'de', 'fr'],
    defaultLocale: 'en',
    localeDetection: true,
  },
  images: {
    domains: [
      'localhost',
      'melligold.ir',
      'assets.melligold.ir',
      'melligold-storage.s3.eu-central-1.amazonaws.com',
    ],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  async redirects() {
    return [
      {
        source: '/dashboard',
        destination: '/wallet/gold',
        permanent: true,
      }
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
        ],
      },
      {
        source: '/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

// Apply PWA configuration
const withPWAConfig = withPWA();
export default withPWAConfig(nextConfig); 