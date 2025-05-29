/**
 * Environment secrets validator
 * 
 * This utility checks that no default/example secrets are being used in production.
 * It helps prevent security issues caused by deploying with example keys.
 */

// List of environment variables that should be checked
const REQUIRED_ENV_VARS = [
  'NEXT_PUBLIC_AUTH0_DOMAIN',
  'NEXT_PUBLIC_AUTH0_CLIENT_ID',
  'NEXT_PUBLIC_AUTH0_AUDIENCE',
  'AUTH0_SECRET',
  'AUTH0_BASE_URL',
  'AUTH0_ISSUER_BASE_URL',
  'API_URL',
  'NEXT_PUBLIC_WEBSOCKET_URL',
];

// Default/example values that should not be used in production
const FORBIDDEN_VALUES = [
  'your-auth0-domain.auth0.com',
  'your-client-id',
  'your-audience',
  'your-auth0-secret',
  'http://localhost',
  'https://your-auth0-domain.auth0.com',
  'your-api-url',
  'wss://example.com/ws',
];

/**
 * Check if an environment variable is set and not using a default value
 * @param name The environment variable name
 * @returns true if the variable is valid, false otherwise
 */
function checkEnvVar(name: string): boolean {
  const value = process.env[name];
  
  // Check if the variable is set
  if (!value) {
    console.error(`Environment variable ${name} is not set`);
    return false;
  }
  
  // Check if the variable is using a forbidden value
  if (FORBIDDEN_VALUES.some(forbidden => value.includes(forbidden))) {
    console.error(`Environment variable ${name} is using a default/example value`);
    return false;
  }
  
  return true;
}

/**
 * Check if we're in a production environment
 * @returns true if in production, false otherwise
 */
function isProduction(): boolean {
  const nodeEnv = process.env.NODE_ENV;
  const vercelEnv = process.env.VERCEL_ENV;
  
  return (
    nodeEnv === 'production' ||
    vercelEnv === 'production'
  );
}

/**
 * Verify that all required environment variables are set and not using default values
 * @param throwInProduction Whether to throw an error in production if validation fails
 * @returns Object containing validation results
 */
export function verifySecrets(throwInProduction = true): {
  valid: boolean;
  missingVars: string[];
  defaultVars: string[];
} {
  const missingVars: string[] = [];
  const defaultVars: string[] = [];
  
  // Check each required environment variable
  REQUIRED_ENV_VARS.forEach(name => {
    const value = process.env[name];
    
    // Check if the variable is set
    if (!value) {
      missingVars.push(name);
      return;
    }
    
    // Check if the variable is using a forbidden value
    if (FORBIDDEN_VALUES.some(forbidden => value.includes(forbidden))) {
      defaultVars.push(name);
    }
  });
  
  const valid = missingVars.length === 0 && defaultVars.length === 0;
  
  // If we're in production and validation failed, throw an error
  if (isProduction() && !valid && throwInProduction) {
    let errorMessage = 'Application is running in production with insecure configuration:\n';
    
    if (missingVars.length > 0) {
      errorMessage += `- Missing environment variables: ${missingVars.join(', ')}\n`;
    }
    
    if (defaultVars.length > 0) {
      errorMessage += `- Default values detected: ${defaultVars.join(', ')}\n`;
    }
    
    errorMessage += 'Please set proper values for these environment variables before deploying.';
    
    throw new Error(errorMessage);
  }
  
  return { valid, missingVars, defaultVars };
}

/**
 * Check environment variables and log warnings
 * This is a friendlier version that doesn't throw errors
 */
export function checkEnvironment(): void {
  const { valid, missingVars, defaultVars } = verifySecrets(false);
  
  if (!valid) {
    console.warn('⚠️ Environment configuration issues detected:');
    
    if (missingVars.length > 0) {
      console.warn(`Missing environment variables: ${missingVars.join(', ')}`);
    }
    
    if (defaultVars.length > 0) {
      console.warn(`Default values detected: ${defaultVars.join(', ')}`);
    }
    
    if (isProduction()) {
      console.error('⛔ These issues should be fixed before deploying to production!');
    }
  }
}

// Run checks immediately in server context
if (typeof window === 'undefined') {
  verifySecrets();
} 