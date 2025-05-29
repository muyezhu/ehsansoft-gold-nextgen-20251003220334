/**
 * Environment validation utility
 * 
 * This module checks for insecure or default environment variables
 * before allowing the application to start. This prevents using
 * development or default credentials in production.
 */

// Default/insecure values that should not be used in production
const INSECURE_VALUES = [
  'your-secret-key',
  'change-me',
  'default-secret',
  'your-api-key',
  'your-client-id',
  'your-client-secret',
  'example.auth0.com',
  'your-domain.auth0.com',
  'localhost',
  'password',
  '123456',
  'admin',
  'secret',
  'test',
  'demo',
];

// Environment variables that must be set in production
const REQUIRED_ENV_VARS = [
  'AUTH0_SECRET',
  'AUTH0_CLIENT_ID',
  'AUTH0_CLIENT_SECRET',
  'AUTH0_DOMAIN',
  'NEXT_PUBLIC_API_URL',
  'NEXT_PUBLIC_AUTH0_DOMAIN',
  'NEXT_PUBLIC_AUTH0_CLIENT_ID',
  'NEXT_PUBLIC_AUTH0_AUDIENCE',
];

// Environment variables that should be checked for insecure values
const SENSITIVE_ENV_VARS = [
  'AUTH0_SECRET',
  'AUTH0_CLIENT_SECRET',
  'DATABASE_URL',
  'REDIS_URL',
  'JWT_SECRET',
  'ENCRYPTION_KEY',
];

/**
 * Check if an environment variable contains an insecure value
 */
function hasInsecureValue(value: string | undefined): boolean {
  if (!value) return false;
  
  // Check for known insecure values
  return INSECURE_VALUES.some(insecureValue => 
    value.toLowerCase().includes(insecureValue.toLowerCase())
  );
}

/**
 * Check if all required environment variables are set
 */
export function checkRequiredEnvVars(): string[] {
  const missingVars: string[] = [];
  
  for (const envVar of REQUIRED_ENV_VARS) {
    if (!process.env[envVar]) {
      missingVars.push(envVar);
    }
  }
  
  return missingVars;
}

/**
 * Check for insecure values in sensitive environment variables
 */
export function checkInsecureEnvVars(): string[] {
  const insecureVars: string[] = [];
  
  for (const envVar of SENSITIVE_ENV_VARS) {
    if (hasInsecureValue(process.env[envVar])) {
      insecureVars.push(envVar);
    }
  }
  
  return insecureVars;
}

/**
 * Check if we're in a production environment
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * Validate all environment variables for security
 * This is intended to be called during application startup
 */
export function validateEnvironment(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // Skip validation in development mode
  if (!isProduction()) {
    return { valid: true, errors: [] };
  }
  
  // Check for missing required environment variables
  const missingVars = checkRequiredEnvVars();
  if (missingVars.length > 0) {
    errors.push(`Missing required environment variables: ${missingVars.join(', ')}`);
  }
  
  // Check for insecure values in sensitive environment variables
  const insecureVars = checkInsecureEnvVars();
  if (insecureVars.length > 0) {
    errors.push(`Insecure values detected in environment variables: ${insecureVars.join(', ')}`);
  }
  
  // Check specific security requirements
  if (!process.env.AUTH0_SECRET || process.env.AUTH0_SECRET.length < 32) {
    errors.push('AUTH0_SECRET is too short. It should be at least 32 characters.');
  }
  
  // Auth0 Domain should be a real domain in production
  if (process.env.AUTH0_DOMAIN && (
    process.env.AUTH0_DOMAIN.includes('example') || 
    process.env.AUTH0_DOMAIN.includes('your-domain')
  )) {
    errors.push('AUTH0_DOMAIN appears to be a placeholder value');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate environment and throw an error if invalid
 * This function will throw an error in production if env vars are insecure
 */
export function enforceSecureEnvironment(): void {
  const { valid, errors } = validateEnvironment();
  
  if (!valid) {
    const errorMessage = [
      '⚠️ SECURITY ISSUE: Insecure environment detected ⚠️',
      '',
      ...errors,
      '',
      'Fix these issues before deploying to production.',
      'If you are running in development mode, set NODE_ENV=development.',
    ].join('\n');
    
    console.error(errorMessage);
    throw new Error('Application startup prevented due to security concerns');
  }
}

/**
 * Environment Variable Validation Utility
 * 
 * This utility ensures critical environment variables are set and not using default values
 * when running in production mode. It helps prevent security issues caused by
 * forgotten or default configuration.
 */

// List of required environment variables in production
const REQUIRED_ENV_VARS_OLD = [
  'AUTH0_SECRET',
  'AUTH0_BASE_URL',
  'AUTH0_ISSUER_BASE_URL',
  'AUTH0_CLIENT_ID',
  'AUTH0_CLIENT_SECRET',
  'NEXT_PUBLIC_AUTH0_DOMAIN',
  'NEXT_PUBLIC_AUTH0_CLIENT_ID',
];

// Suspicious default values that should never be used in production
const SUSPICIOUS_VALUES = [
  'your-auth0-secret',
  'your-auth0-client-id',
  'your-auth0-client-secret',
  'your-tenant.auth0.com',
  'changeme',
  'change-me',
  'default',
  'development',
  'test-',
  'sample',
  'example',
  '123456',
];

/**
 * Validate environment variables to ensure they're properly set
 * @returns true if all checks pass, throws an error otherwise
 */
export function validateEnvironmentVariables(): boolean {
  // Only perform strict checks in production
  const isProduction = process.env.NODE_ENV === 'production';
  
  if (isProduction) {
    const errors: string[] = [];
    
    // Check for missing required variables
    REQUIRED_ENV_VARS_OLD.forEach(envVar => {
      if (!process.env[envVar]) {
        errors.push(`Missing required environment variable: ${envVar}`);
      }
    });
    
    // Check for suspicious default values
    Object.entries(process.env).forEach(([key, value]) => {
      if (value && REQUIRED_ENV_VARS_OLD.includes(key)) {
        // Check if the value contains any suspicious strings
        if (SUSPICIOUS_VALUES.some(suspicious => 
          value.toLowerCase().includes(suspicious.toLowerCase()))) {
          errors.push(`Environment variable ${key} appears to contain a default/sample value`);
        }
        
        // Check for very short values that might be invalid
        if (key.includes('SECRET') && value.length < 16) {
          errors.push(`Environment variable ${key} appears to be too short for a secure secret`);
        }
      }
    });
    
    // If any errors were found
    if (errors.length > 0) {
      const errorMessage = `
========== SECURITY CONFIGURATION ERROR ==========
Application startup refused due to insecure configuration:
${errors.map(e => `- ${e}`).join('\n')}

Please set proper values for these environment variables 
before deploying to production.
================================================
      `;
      
      console.error(errorMessage);
      throw new Error('Security configuration error');
    }
  } else {
    // In development, just log warnings
    const warnings: string[] = [];
    
    REQUIRED_ENV_VARS_OLD.forEach(envVar => {
      if (!process.env[envVar]) {
        warnings.push(`Missing environment variable: ${envVar}`);
      }
    });
    
    if (warnings.length > 0) {
      console.warn(`
========== DEVELOPMENT WARNING ==========
Some environment variables are missing:
${warnings.map(w => `- ${w}`).join('\n')}

These will be required in production.
=======================================
      `);
    }
  }
  
  return true;
}

/**
 * Check for strong rate limiting configuration
 * @returns true if rate limiting is properly configured
 */
export function validateRateLimitingConfig(): boolean {
  const isProduction = process.env.NODE_ENV === 'production';
  
  if (isProduction) {
    // In production, we should have Redis configured for rate limiting
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
      console.warn(`
========== RATE LIMITING WARNING ==========
Redis-based rate limiting is not configured properly.
The application will fall back to in-memory rate limiting,
which is not suitable for production deployments with multiple instances.

Please set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.
===========================================
      `);
      return false;
    }
  }
  
  return true;
}

/**
 * Ensure all cookies are secure in production
 */
export function validateCookieConfig(): boolean {
  const isProduction = process.env.NODE_ENV === 'production';
  
  if (isProduction && process.env.SECURE_COOKIES !== 'true') {
    console.warn(`
========== COOKIE SECURITY WARNING ==========
SECURE_COOKIES is not set to 'true' in production.
All cookies should be secure in production environments.

Please set SECURE_COOKIES=true in your environment.
=============================================
    `);
    return false;
  }
  
  return true;
}

/**
 * Run all environment validation checks
 * @param exitOnFailure Whether to exit the process on validation failure
 */
export function validateEnvironment(exitOnFailure = true): boolean {
  try {
    const envValid = validateEnvironmentVariables();
    const rateLimitValid = validateRateLimitingConfig();
    const cookieValid = validateCookieConfig();
    
    const allValid = envValid && rateLimitValid && cookieValid;
    
    if (!allValid && exitOnFailure && process.env.NODE_ENV === 'production') {
      console.error('Environment validation failed. Exiting process for security reasons.');
      process.exit(1);
    }
    
    return allValid;
  } catch (error) {
    if (exitOnFailure && process.env.NODE_ENV === 'production') {
      console.error('Fatal configuration error:', error);
      process.exit(1);
    }
    return false;
  }
} 