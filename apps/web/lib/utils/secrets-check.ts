/**
 * Utility to check for default or insecure secrets on application startup
 * Will log warnings in development and throw errors in production
 */

interface SecretCheck {
  name: string;
  value: string | undefined;
  defaultPattern?: RegExp;
  required: boolean;
  minimumLength?: number;
}

/**
 * List of secrets to verify
 */
const SECRETS_TO_CHECK: SecretCheck[] = [
  {
    name: 'NEXT_PUBLIC_AUTH0_DOMAIN',
    value: process.env.NEXT_PUBLIC_AUTH0_DOMAIN,
    defaultPattern: /your-domain\.auth0\.com/,
    required: true,
  },
  {
    name: 'NEXT_PUBLIC_AUTH0_CLIENT_ID',
    value: process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID,
    defaultPattern: /your-client-id/,
    required: true,
  },
  {
    name: 'NEXT_PUBLIC_AUTH0_AUDIENCE',
    value: process.env.NEXT_PUBLIC_AUTH0_AUDIENCE,
    defaultPattern: /https:\/\/example\.com\/api/,
    required: false,
  },
  {
    name: 'NEXT_PUBLIC_API_URL',
    value: process.env.NEXT_PUBLIC_API_URL,
    required: true,
  },
  {
    name: 'NEXTAUTH_SECRET',
    value: process.env.NEXTAUTH_SECRET,
    required: true,
    minimumLength: 32,
  },
  {
    name: 'NEXT_PUBLIC_ENCRYPTION_KEY',
    value: process.env.NEXT_PUBLIC_ENCRYPTION_KEY,
    defaultPattern: /default-key|change-me/,
    required: true,
    minimumLength: 32,
  },
];

/**
 * Check if a secret value matches a default pattern or is too short
 */
function isSecretInvalid(secret: SecretCheck): boolean {
  if (!secret.value || secret.value.trim() === '') {
    return secret.required;
  }

  if (secret.defaultPattern && secret.defaultPattern.test(secret.value)) {
    return true;
  }

  if (secret.minimumLength && secret.value.length < secret.minimumLength) {
    return true;
  }

  return false;
}

/**
 * Verify all secrets are properly set
 * In production, will throw an error if any required secret is missing or invalid
 * In development, will only log warnings
 */
export function verifySecrets(): void {
  const isProduction = process.env.NODE_ENV === 'production';
  const invalidSecrets: string[] = [];
  
  for (const secret of SECRETS_TO_CHECK) {
    if (isSecretInvalid(secret)) {
      const issue = !secret.value 
        ? 'missing'
        : (secret.defaultPattern && secret.defaultPattern.test(secret.value))
          ? 'using default value' 
          : 'too short';
          
      const message = `Secret ${secret.name} is ${issue}`;
      
      if (isProduction && secret.required) {
        invalidSecrets.push(message);
      } else {
        console.warn(`[Warning] ${message}`);
      }
    }
  }
  
  if (isProduction && invalidSecrets.length > 0) {
    const errorMessage = 'Application startup failed due to insecure configuration:\n' + 
      invalidSecrets.map(msg => `- ${msg}`).join('\n');
    
    // Log to console for server logs
    console.error('\x1b[31m%s\x1b[0m', errorMessage);
    
    // In a server environment, throw to prevent startup
    if (typeof window === 'undefined') {
      throw new Error(errorMessage);
    } else {
      // In browser, we can't block startup but should display an error
      setTimeout(() => {
        document.body.innerHTML = `
          <div style="font-family: system-ui; padding: 2rem; max-width: 800px; margin: 0 auto;">
            <h1 style="color: #e11d48;">Critical Security Configuration Error</h1>
            <p>The application has detected insecure configuration settings in production.</p>
            <p>Please contact the system administrator.</p>
            <pre style="background: #f1f5f9; padding: 1rem; border-radius: 0.5rem; overflow: auto; margin-top: 1rem;">${errorMessage}</pre>
          </div>
        `;
      }, 100);
    }
  }
}

// Run checks immediately in server context
if (typeof window === 'undefined') {
  verifySecrets();
} 