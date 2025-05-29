/** @type {import('next').NextConfig} */
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
  openAnalyzer: process.env.OPEN_ANALYZER === 'true',
});

// Configure webpack to optimize memory usage
const nextConfig = {
  webpack: (config, { isServer }) => {
    // Optimize webpack memory usage
    config.optimization = {
      ...config.optimization,
      moduleIds: 'deterministic',
      chunkIds: 'deterministic',
      // Reduce memory consumption with smaller chunks
      splitChunks: {
        chunks: 'all',
        maxInitialRequests: 25,
        maxAsyncRequests: 25,
        minSize: 20000,
        maxSize: 200000,
      },
    };
    
    // Reduce the number of parallel operations to decrease memory pressure
    config.parallelism = 1;
    
    // Keep source maps but use a less memory-intensive option
    if (!isServer) {
      config.devtool = 'eval-source-map';
    }
    
    return config;
  },
  // Reduce memory usage by using swap memory
  onDemandEntries: {
    // period (in ms) where the server will keep pages in the buffer
    maxInactiveAge: 15 * 1000,
    // number of pages that should be kept simultaneously without being disposed
    pagesBufferLength: 2,
  },
  reactStrictMode: true,
  swcMinify: true,
  poweredByHeader: false,
  compress: true,
  experimental: {
    // Temporarily disable memory-intensive features
    optimizeCss: false,
    optimizePackageImports: ['react-icons', '@heroicons/react'],
    scrollRestoration: true,
  },
  i18n: {
    locales: ['en', 'fa', 'ar', 'tr', 'de', 'fr'],
    defaultLocale: 'en',
    localeDetection: false,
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
        // Apply these headers to all routes
        source: '/(.*)',
        headers: [
          // Security headers
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(self), interest-cohort=()',
          },
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' https://*.auth0.com; connect-src 'self' https://*.auth0.com https://*.melligold.ir wss://*.melligold.ir; img-src 'self' data: https://*.melligold.ir https://*.auth0.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-src 'self' https://*.auth0.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
          },
        ],
      },
      {
        // Apply cache headers to static assets
        source: '/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // Set proper cache headers for images
        source: '/images/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=31536000',
          },
        ],
      },
      {
        // Cache Next.js static assets for better performance
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
  // PWA configuration will be added later with a proper PWA plugin
};

module.exports = withBundleAnalyzer(nextConfig);