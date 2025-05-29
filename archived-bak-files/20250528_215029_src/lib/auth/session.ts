import { encrypt, decrypt } from './encryption';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '~/lib/db';
import { cookies } from 'next/headers';

// Session cookie name
export const SESSION_COOKIE_NAME = 'melligold_session';

// Session data type
export interface SessionData {
  userId: string;
  expires: Date;
  data?: any;
}

/**
 * Create a new session for a user
 * @param data Session data including userId and expiration
 * @returns The created session
 */
export async function createSession(data: {
  userId: string;
  expires: Date;
  data?: any;
}): Promise<{ sessionToken: string; expires: Date }> {
  // Generate a unique session token
  const sessionToken = uuidv4();
  
  // Create encrypted session token
  const encryptedToken = encrypt(sessionToken);
  
  // Create session in database
  await prisma.session.create({
    data: {
      sessionToken: encryptedToken,
      userId: data.userId,
      expires: data.expires,
      data: data.data ? JSON.stringify(data.data) : null,
    },
  });
  
  return {
    sessionToken,
    expires: data.expires,
  };
}

/**
 * Get session by token
 * @param token Session token
 * @returns Session data if valid, null otherwise
 */
export async function getSessionByToken(token: string): Promise<SessionData | null> {
  if (!token) return null;
  
  // Encrypt the token to match database format
  const encryptedToken = encrypt(token);
  
  // Find session in database
  const session = await prisma.session.findUnique({
    where: {
      sessionToken: encryptedToken,
    },
  });
  
  // Check if session exists and is not expired
  if (!session || session.expires < new Date()) {
    return null;
  }
  
  return {
    userId: session.userId,
    expires: session.expires,
    data: session.data ? JSON.parse(session.data as string) : undefined,
  };
}

/**
 * Get current session from request cookies
 * @returns Session data if valid, null otherwise
 */
export async function getSessionFromCookies(): Promise<SessionData | null> {
  const cookieStore = cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  
  if (!sessionToken) return null;
  
  return getSessionByToken(sessionToken);
}

/**
 * Delete session by token
 * @param token Session token
 */
export async function deleteSession(token: string): Promise<void> {
  if (!token) return;
  
  const encryptedToken = encrypt(token);
  
  await prisma.session.delete({
    where: {
      sessionToken: encryptedToken,
    },
  }).catch(() => {
    // Ignore errors if session doesn't exist
  });
}

/**
 * Update session data
 * @param token Session token
 * @param data New session data
 */
export async function updateSession(token: string, data: any): Promise<void> {
  if (!token) return;
  
  const encryptedToken = encrypt(token);
  
  await prisma.session.update({
    where: {
      sessionToken: encryptedToken,
    },
    data: {
      data: JSON.stringify(data),
    },
  });
}

/**
 * Get session token from cookies
 * @returns Session token if exists, null otherwise
 */
export function getSessionToken(): string | null {
  const cookieStore = cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value || null;
}