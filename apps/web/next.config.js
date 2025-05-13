/** @type {import('next').NextConfig} */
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

// In production with Sentry, apply Sentry config
let configToExport = nextConfig;

// Process for applying Sentry in production would be here
// Since we can't use require in ESM, we'll skip Sentry integration for now

export default configToExport; 