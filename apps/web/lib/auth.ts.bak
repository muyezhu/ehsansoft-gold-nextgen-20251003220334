import { getSession as getAuth0Session } from '@auth0/nextjs-auth0';
import { getSession as getEdgeSession } from '@auth0/nextjs-auth0/edge';
import { NextRequest } from 'next/server';

// For use in API routes
export async function getSession() {
  return await getAuth0Session();
}

// For use in Edge API routes
export async function getEdgeSession(req: NextRequest) {
  return await getEdgeSession();
}

// Extract userId from Auth0 subject
export function extractUserId(sub: string): string {
  // Auth0 subject format is typically 'auth0|1234567890'
  return sub.split('|')[1];
}

// Check if user has a specific role
export function hasRole(user: any, role: string): boolean {
  if (!user || !user[`${process.env.AUTH0_AUDIENCE}/roles`]) {
    return false;
  }
  
  const roles = user[`${process.env.AUTH0_AUDIENCE}/roles`];
  return Array.isArray(roles) && roles.includes(role);
}

// Utility to check if user is an admin
export function isAdmin(user: any): boolean {
  return hasRole(user, 'admin');
} 