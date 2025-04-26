# Secure Coding Practices for Melligold NextGen

This guide provides practical secure coding practices and examples specific to the technologies used in the Melligold NextGen platform.

## JavaScript/TypeScript Security Best Practices

### 1. Prevent XSS (Cross-Site Scripting)

**DO NOT:**
```typescript
// Directly inserting HTML from user input
const userComment = getUserComment();
element.innerHTML = userComment;
```

**DO:**
```typescript
// Use React's built-in XSS protection
const userComment = getUserComment();
return <div>{userComment}</div>;

// For dangerouslySetInnerHTML, sanitize first
import DOMPurify from 'dompurify';
const sanitizedContent = DOMPurify.sanitize(userContent);
return <div dangerouslySetInnerHTML={{ __html: sanitizedContent }} />;
```

### 2. Secure State Management

**DO NOT:**
```typescript
// Storing sensitive data in localStorage
localStorage.setItem('token', userToken);
```

**DO:**
```typescript
// Use HttpOnly cookies for sensitive data
// On server side (Next.js API route)
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  // Set secure, httpOnly cookie
  cookies().set({
    name: 'session',
    value: sessionToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 60 * 24 // 1 day
  });
  
  return Response.json({ success: true });
}
```

### 3. Prevent Prototype Pollution

**DO NOT:**
```typescript
// Merging objects without sanitization
const merged = {...userProvidedObject, ...configuration};
```

**DO:**
```typescript
// Use a library like lodash with _.merge and sanitize inputs
import _ from 'lodash';
const sanitizedUserObject = sanitizeObject(userProvidedObject);
const merged = _.merge({}, configuration, sanitizedUserObject);

// Or even better, validate against a schema
import { z } from 'zod';

const ConfigSchema = z.object({
  theme: z.string(),
  fontSize: z.number(),
  // other valid properties
});

function mergeConfig(userConfig) {
  const validatedConfig = ConfigSchema.parse(userConfig);
  return {...defaultConfig, ...validatedConfig};
}
```

## React Security Best Practices

### 1. Preventing Insecure Redirects

**DO NOT:**
```typescript
// Taking redirect URLs directly from query parameters
const { redirect } = router.query;
router.push(redirect as string);
```

**DO:**
```typescript
// Validate redirect URLs
import { isValidRedirectUrl } from '@/lib/security';

const { redirect } = router.query;
if (typeof redirect === 'string' && isValidRedirectUrl(redirect)) {
  router.push(redirect);
} else {
  router.push('/dashboard');
}
```

### 2. Managing Sensitive Data in Forms

**DO NOT:**
```typescript
// Logging form data with sensitive information
console.log('Form submission:', formData);
```

**DO:**
```typescript
// Redact sensitive information
const logSafeData = {...formData};
delete logSafeData.password;
delete logSafeData.creditCard;
console.log('Form submission:', logSafeData);
```

## Next.js API Route Security

### 1. Implementing API Rate Limiting

```typescript
// apps/web/src/app/api/middleware.ts
import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.REDIS_URL,
  token: process.env.REDIS_TOKEN,
});

// Rate limit configuration
const RATE_LIMIT_MAX = 100; // Max requests per time window
const RATE_LIMIT_WINDOW = 60 * 60; // Time window in seconds (1 hour)

export async function middleware(request: NextRequest) {
  // Get token to identify the user
  const token = await getToken({ req: request });
  const userId = token?.sub || request.ip || 'anonymous';
  
  // Create a unique key based on the user and endpoint
  const path = request.nextUrl.pathname;
  const key = `rate-limit:${userId}:${path}`;
  
  // Get current count and increment
  const count = await redis.incr(key);
  
  // Set expiry if this is the first request in the window
  if (count === 1) {
    await redis.expire(key, RATE_LIMIT_WINDOW);
  }
  
  // Add rate limit headers
  const response = NextResponse.next();
  response.headers.set('X-RateLimit-Limit', RATE_LIMIT_MAX.toString());
  response.headers.set('X-RateLimit-Remaining', Math.max(0, RATE_LIMIT_MAX - count).toString());
  
  // If over limit, return error response
  if (count > RATE_LIMIT_MAX) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: response.headers }
    );
  }
  
  return response;
}

export const config = {
  matcher: '/api/:path*',
};
```

### 2. Validating API Inputs

```typescript
// apps/web/src/app/api/user/profile/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

// Define validation schema
const ProfileUpdateSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  bio: z.string().max(500).optional(),
  preferences: z.object({
    theme: z.enum(['light', 'dark', 'system']),
    notifications: z.boolean()
  })
});

export async function PUT(request: NextRequest) {
  try {
    // Parse and validate request body
    const body = await request.json();
    const validatedData = ProfileUpdateSchema.parse(body);
    
    // Now we can safely use the data
    // ...update profile logic...
    
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ errors: error.errors }, { status: 400 });
    }
    
    console.error('Profile update error:', error);
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}
```

## Database Security (Prisma)

### 1. Preventing SQL Injection

Prisma ORM protects against SQL injection by default, but when using `$queryRaw` be careful:

**DO NOT:**
```typescript
// Direct string interpolation in raw queries
const userId = req.query.userId;
const user = await prisma.$queryRaw`SELECT * FROM User WHERE id = ${userId}`;
```

**DO:**
```typescript
// Use Prisma's parameterized queries
import { Prisma } from '@prisma/client';

const userId = req.query.userId;
const user = await prisma.$queryRaw(
  Prisma.sql`SELECT * FROM "User" WHERE id = ${userId}`
);

// Even better, use Prisma's standard query methods
const user = await prisma.user.findUnique({
  where: { id: userId }
});
```

### 2. Implementing Row-Level Security

```typescript
// Check if user can access a record
async function canAccessRecord(userId: string, recordId: string) {
  const record = await prisma.record.findUnique({
    where: { id: recordId },
    select: { userId: true, isPublic: true }
  });
  
  return record?.isPublic || record?.userId === userId;
}

// In API route
export async function GET(request: NextRequest) {
  const session = await getSession();
  const userId = session?.user?.id;
  const recordId = request.nextUrl.searchParams.get('id');
  
  if (!userId || !recordId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  if (!(await canAccessRecord(userId, recordId))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  
  const record = await prisma.record.findUnique({
    where: { id: recordId }
  });
  
  return NextResponse.json(record);
}
```

## Cryptography Best Practices

### 1. Secure Password Hashing

```typescript
// apps/web/src/lib/auth/password.ts
import { hash, compare } from 'bcrypt';

// Hash a password
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return hash(password, saltRounds);
}

// Verify a password
export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return compare(password, hashedPassword);
}
```

### 2. Secure Random Token Generation

```typescript
// apps/web/src/lib/auth/tokens.ts
import { randomBytes } from 'crypto';

// Generate a secure random token
export function generateToken(bytes: number = 32): string {
  return randomBytes(bytes).toString('hex');
}

// Generate a time-limited token with a purpose
export function generatePurposeToken(
  purpose: string,
  userId: string,
  expiresInHours: number = 24
): string {
  const expiry = Date.now() + expiresInHours * 60 * 60 * 1000;
  const data = `${purpose}:${userId}:${expiry}`;
  const signature = generateHMAC(data);
  
  return Buffer.from(`${data}:${signature}`).toString('base64');
}

// Verify a purpose token
export function verifyPurposeToken(token: string, purpose: string): string | null {
  try {
    const decoded = Buffer.from(token, 'base64').toString();
    const [tokenPurpose, userId, expiry, signature] = decoded.split(':');
    
    // Check if token matches expected purpose
    if (tokenPurpose !== purpose) return null;
    
    // Check if token is expired
    if (parseInt(expiry) < Date.now()) return null;
    
    // Verify signature
    const data = `${tokenPurpose}:${userId}:${expiry}`;
    const expectedSignature = generateHMAC(data);
    
    if (signature !== expectedSignature) return null;
    
    return userId;
  } catch (error) {
    return null;
  }
}

// Generate HMAC using server secret
function generateHMAC(data: string): string {
  const crypto = require('crypto');
  return crypto
    .createHmac('sha256', process.env.TOKEN_SECRET!)
    .update(data)
    .digest('hex');
}
```

## File Upload Security

### 1. Secure File Validation

```typescript
// apps/web/src/lib/upload/validators.ts
import { parse } from 'path';

// Define allowed file types
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_DOCUMENT_TYPES = ['application/pdf'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024; // 10MB

// Validate image uploads
export function validateImageUpload(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return `Invalid file type. Please upload a valid image (${ALLOWED_IMAGE_TYPES.join(', ')})`;
  }
  
  if (file.size > MAX_IMAGE_SIZE) {
    return `File too large. Maximum size is ${MAX_IMAGE_SIZE / 1024 / 1024}MB`;
  }
  
  return null; // Valid file
}

// Validate filename to prevent directory traversal
export function sanitizeFilename(filename: string): string {
  const { name, ext } = parse(filename);
  // Remove any path components and replace invalid characters
  const sanitizedName = name
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\.\./g, '_');
  
  return `${sanitizedName}${ext}`;
}
```

### 2. Secure File Storage

```typescript
// apps/web/src/lib/upload/s3.ts
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';

const s3Client = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

// Generate a secure, unique filename for S3
export function generateSecureFilename(originalName: string, userId: string): string {
  const { ext } = parse(originalName);
  const timestamp = Date.now();
  const uuid = randomUUID();
  
  return `uploads/${userId}/${timestamp}-${uuid}${ext}`;
}

// Generate a pre-signed URL for direct upload
export async function generatePresignedUploadUrl(
  key: string,
  contentType: string,
  expiresIn: number = 60 // Seconds
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET!,
    Key: key,
    ContentType: contentType,
  });
  
  return getSignedUrl(s3Client, command, { expiresIn });
}
```

## Security Testing

### 1. Writing Security-Focused Tests

```typescript
// apps/web/src/__tests__/security/auth.test.ts
import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from '@/lib/auth/password';

describe('Password Security', () => {
  it('should hash passwords securely', async () => {
    const password = 'SuperSecure123!';
    const hashedPassword = await hashPassword(password);
    
    // Hash should be different from the original password
    expect(hashedPassword).not.toEqual(password);
    
    // Hash should be properly formatted bcrypt hash
    expect(hashedPassword).toMatch(/^\$2[aby]\$\d+\$/);
    
    // Should be able to verify the password
    const isValid = await verifyPassword(password, hashedPassword);
    expect(isValid).toBe(true);
    
    // Should reject incorrect password
    const isInvalid = await verifyPassword('WrongPassword', hashedPassword);
    expect(isInvalid).toBe(false);
  });
  
  it('should generate different hashes for the same password', async () => {
    const password = 'SuperSecure123!';
    const hash1 = await hashPassword(password);
    const hash2 = await hashPassword(password);
    
    // Two hashes of the same password should be different
    expect(hash1).not.toEqual(hash2);
  });
});
```

### 2. Security Headers Test

```typescript
// apps/web/src/__tests__/security/headers.test.ts
import { describe, it, expect } from 'vitest';
import { headers } from 'next/headers';
import { createMocksHeader } from 'node-mocks-http';

describe('Security Headers', () => {
  it('should set secure headers', async () => {
    // Mock fetch to your own site
    const res = await fetch('http://localhost:3000');
    
    // Check Content-Security-Policy
    expect(res.headers.get('Content-Security-Policy')).toBeTruthy();
    
    // Check X-Content-Type-Options
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    
    // Check X-Frame-Options
    expect(res.headers.get('X-Frame-Options')).toBe('DENY');
    
    // Check X-XSS-Protection
    expect(res.headers.get('X-XSS-Protection')).toBe('1; mode=block');
    
    // Check Referrer-Policy
    expect(res.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    
    // Check Strict-Transport-Security
    expect(res.headers.get('Strict-Transport-Security'))
      .toMatch(/max-age=\d+; includeSubDomains/);
  });
});
```

## Resources

- [OWASP CheatSheets](https://cheatsheetseries.owasp.org/)
- [Next.js Security Documentation](https://nextjs.org/docs/advanced-features/security-headers)
- [TypeScript Security Best Practices](https://www.typescriptlang.org/docs/handbook/declaration-files/do-s-and-don-ts.html)
- [Web Security Academy](https://portswigger.net/web-security)
- [MDN Web Security](https://developer.mozilla.org/en-US/docs/Web/Security)

For questions or guidance, contact the security team at security@melligold.com. 