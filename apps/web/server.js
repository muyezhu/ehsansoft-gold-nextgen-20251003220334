/**
 * Custom Next.js server with environment validation and security features
 */

const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const path = require('path');
const fs = require('fs');

// Get environment variables
const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOST || 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

// Initialize Next.js app
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Import environment validation
let validateEnvironment;
try {
  // We need to handle both ESM and CommonJS imports
  const envModule = dev
    ? require('./lib/env-check')
    : require('./.next/server/chunks/env-check');
  
  validateEnvironment = envModule.validateEnvironment;
} catch (error) {
  console.warn('Environment validation module not found, skipping validation');
  validateEnvironment = () => ({ valid: true, errors: [] });
}

// Security headers for all responses
const securityHeaders = {
  // Content Security Policy
  'Content-Security-Policy':
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.auth0.com https://js.stripe.com; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; " +
    "img-src 'self' data: https://*.auth0.com https://*.gravatar.com; " +
    "connect-src 'self' https://*.auth0.com https://api.melligold.com; " +
    "frame-src 'self' https://*.auth0.com https://js.stripe.com;",

  // Prevent MIME type sniffing
  'X-Content-Type-Options': 'nosniff',

  // Prevent XSS attacks
  'X-XSS-Protection': '1; mode=block',

  // Control iframe embedding
  'X-Frame-Options': 'SAMEORIGIN',

  // Referrer policy
  'Referrer-Policy': 'strict-origin-when-cross-origin',

  // Permissions policy
  'Permissions-Policy':
    'camera=(), microphone=(), geolocation=(self), interest-cohort=()',
};

// Only add HSTS in production
if (!dev) {
  securityHeaders['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains; preload';
}

// Validate environment before starting server
async function startServer() {
  try {
    // Prepare Next.js
    await app.prepare();

    // Validate environment in production
    if (!dev) {
      const { valid, errors } = validateEnvironment();
      if (!valid) {
        console.error('\x1b[31m%s\x1b[0m', '⚠️ SECURITY ISSUE: Insecure environment detected ⚠️');
        errors.forEach(error => console.error('\x1b[31m%s\x1b[0m', `- ${error}`));
        console.error('\x1b[31m%s\x1b[0m', 'Server startup aborted due to security concerns');
        process.exit(1);
      }
    }

    // Create HTTP server
    const server = createServer(async (req, res) => {
      try {
        // Parse request URL
        const parsedUrl = parse(req.url, true);
        const { pathname, query } = parsedUrl;

        // Add security headers to all responses
        Object.entries(securityHeaders).forEach(([key, value]) => {
          res.setHeader(key, value);
        });

        // Let Next.js handle the request
        await handle(req, res, parsedUrl);
      } catch (err) {
        console.error('Error occurred handling request:', err);
        res.statusCode = 500;
        res.end('Internal Server Error');
      }
    });

    // Start server
    server.listen(port, (err) => {
      if (err) throw err;
      console.log(`> Ready on http://${hostname}:${port}`);
    });
  } catch (err) {
    console.error('An error occurred starting the server:', err);
    process.exit(1);
  }
}

// Start the server
startServer(); 