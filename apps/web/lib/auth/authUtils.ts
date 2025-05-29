/**
 * Unified Authentication Utilities
 * 
 * This file consolidates authentication logic using Auth0 SPA SDK + Next.js API routes.
 * It provides consistent functions for authentication, authorization, and user management.
 */

import type { NextRequest } from 'next/server';
import { cookies } from "next/headers";
import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { Auth0ProviderOptions } from "@auth0/auth0-react";
import * as jose from "jose";
import { getSession } from '@auth0/nextjs-auth0';
import { auth0 } from '../auth0-client';
import type { Session, User } from '@auth0/nextjs-auth0';

// Initialize Auth0 client for server components
const auth0Client = new Auth0Client({
  clientId: process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID || "",
  clientSecret: process.env.AUTH0_CLIENT_SECRET || "",
  domain: process.env.NEXT_PUBLIC_AUTH0_DOMAIN || "",
  appBaseUrl: process.env.AUTH0_BASE_URL || process.env.NEXT_PUBLIC_VERCEL_URL || "http://localhost:3000"
});

// User roles enum
export enum UserRole {
  USER = "user",
  ADMIN = "admin",
  MODERATOR = "moderator",
  SUPPORT = "support"
}

// User interface matching our shared types
export interface User {
  id: string;
  email: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  status: 'active' | 'pending' | 'suspended' | 'inactive';
  roles: UserRole[];
  emailVerified: boolean;
  phoneVerified: boolean;
  twoFactorEnabled: boolean;
}

// Auth0 configuration
export const auth0Config: Auth0ProviderOptions = {
  domain: process.env.NEXT_PUBLIC_AUTH0_DOMAIN || "",
  clientId: process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID || "",
  authorizationParams: {
    redirect_uri: typeof window !== "undefined" 
      ? window.location.origin + "/api/auth/callback"
      : process.env.AUTH0_REDIRECT_URI || "http://localhost:3000/api/auth/callback",
    audience: process.env.NEXT_PUBLIC_AUTH0_AUDIENCE,
    scope: "openid profile email read:orders write:orders read:wallet write:wallet"
  },
  useRefreshTokens: true,
  cacheLocation: "localstorage"
};

/**
 * Get the current user session using Auth0 SDK
 * Centralizing all auth requests through this utility
 */
export async function getAuthSession(req?: NextRequest): Promise<Session | null> {
  try {
    return await auth0.getSession(req);
  } catch (error) {
    console.error('Error getting session:', error);
    return null;
  }
}

/**
 * Check if a user is authenticated
 */
export async function isAuthenticated(req?: NextRequest): Promise<boolean> {
  const session = await getAuthSession(req);
  return !!session?.user;
}

/**
 * Check if a user has admin role
 */
export async function isAdmin(req?: NextRequest): Promise<boolean> {
  const session = await getAuthSession(req);
  
  if (!session?.user) return false;
  
  // Check for Auth0 namespaced claims (secure approach)
  const namespace = process.env.NEXT_PUBLIC_AUTH0_NAMESPACE || 'https://melligold.com';
  
  if (session.user[`${namespace}/roles`] && 
      Array.isArray(session.user[`${namespace}/roles`]) && 
      session.user[`${namespace}/roles`].includes('admin')) {
    return true;
  }
  
  // Check for permissions that imply admin access
  if (session.user[`${namespace}/permissions`] && Array.isArray(session.user[`${namespace}/permissions`])) {
    const adminPermissions = ['manage:users', 'read:admin-panel', 'manage:settings'];
    return adminPermissions.some(p => session.user[`${namespace}/permissions`].includes(p));
  }
  
  // Check regular roles claim (fallback)
  if (session.user.roles && Array.isArray(session.user.roles) && session.user.roles.includes('admin')) {
    return true;
  }
  
  return false;
}

/**
 * Get the current user ID
 */
export async function getUserId(req?: NextRequest): Promise<string | null> {
  const session = await getAuthSession(req);
  return session?.user?.sub || null;
}

/**
 * Validate that a user is authenticated, throwing an error if not
 */
export async function validateAuthentication(req?: NextRequest): Promise<void> {
  const authenticated = await isAuthenticated(req);
  
  if (!authenticated) {
    throw new Error('Unauthorized: Authentication required');
  }
}

/**
 * Validate that a user has admin role, throwing an error if not
 */
export async function validateAdmin(req?: NextRequest): Promise<void> {
  const hasAdminRole = await isAdmin(req);
  
  if (!hasAdminRole) {
    throw new Error('Forbidden: Admin privileges required');
  }
}

/**
 * Verify a JWT token from Auth0
 */
export async function verifyToken(token: string): Promise<any> {
  try {
    const secret = new TextEncoder().encode(process.env.AUTH0_CLIENT_SECRET);
    const { payload } = await jose.jwtVerify(token, secret, {
      issuer: `https://${process.env.NEXT_PUBLIC_AUTH0_DOMAIN}/`,
      audience: process.env.NEXT_PUBLIC_AUTH0_AUDIENCE || process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID
    });
    
    return payload;
  } catch (error) {
    console.error("Error verifying token:", error);
    return null;
  }
}

/**
 * Get user roles from Auth0 user
 */
export function getUserRoles(user: any): UserRole[] {
  if (!user) return [UserRole.USER];
  
  const roles: UserRole[] = [UserRole.USER]; // Everyone has the base USER role
  
  // Check for roles from Auth0 namespace
  const namespace = process.env.NEXT_PUBLIC_AUTH0_NAMESPACE || "https://melligold.com";
  const auth0Roles = user[`${namespace}/roles`] || [];
  
  // Also check the conventional roles array
  const conventionalRoles = user.roles || [];
  
  // Combine roles from different sources
  const allRoles = [...auth0Roles, ...conventionalRoles];
  
  // Map to our internal role enum
  if (allRoles.includes("admin")) {
    roles.push(UserRole.ADMIN);
  }
  
  if (allRoles.includes("moderator")) {
    roles.push(UserRole.MODERATOR);
  }
  
  if (allRoles.includes("support")) {
    roles.push(UserRole.SUPPORT);
  }
  
  // Remove duplicates and return
  return Array.from(new Set(roles));
}

/**
 * Get API permissions from Auth0 user
 */
export function getUserPermissions(user: any): string[] {
  if (!user) return [];
  
  // Check for permissions from Auth0 namespace
  const namespace = process.env.NEXT_PUBLIC_AUTH0_NAMESPACE || "https://melligold.com";
  const auth0Permissions = user[`${namespace}/permissions`] || [];
  
  // Also check conventional permissions array
  const conventionalPermissions = user.permissions || [];
  
  // Combine and deduplicate
  return Array.from(new Set([...auth0Permissions, ...conventionalPermissions]));
}

/**
 * Normalize user data from Auth0 to match our User interface
 */
export function normalizeUser(auth0User: any): User | null {
  if (!auth0User) return null;
  
  // Get roles from Auth0 user object
  const roles = getUserRoles(auth0User);
  
  return {
    id: auth0User.sub,
    email: auth0User.email || "",
    username: auth0User.nickname || undefined,
    firstName: auth0User.given_name || undefined,
    lastName: auth0User.family_name || undefined,
    status: auth0User.blocked ? "suspended" : "active",
    roles,
    emailVerified: auth0User.email_verified || false,
    phoneVerified: Boolean(auth0User.phone_number_verified),
    twoFactorEnabled: Boolean(auth0User.multifactor?.enabled)
  };
}

/**
 * Check if a user has a specific role
 */
export function hasRole(user: User | any | null | undefined, role: UserRole): boolean {
  if (!user) return false;
  
  // If user is our normalized User type
  if (Array.isArray(user.roles)) {
    return user.roles.includes(role);
  }
  
  // If user is from Auth0 directly
  const roles = getUserRoles(user);
  return roles.includes(role);
}

/**
 * Check if a user has moderator role or higher
 */
export function isModerator(user: User | any | null | undefined): boolean {
  return hasRole(user, UserRole.MODERATOR) || isAdmin(user);
}

/**
 * Check if user has a specific permission
 */
export function hasPermission(user: any, permission: string): boolean {
  if (!user) return false;
  
  const permissions = getUserPermissions(user);
  return permissions.includes(permission);
}

/**
 * Get user's access token from cookies
 */
export function getAccessToken(): string | undefined {
  const cookieStore = cookies();
  return cookieStore.get("access_token")?.value;
}

/**
 * Get user's display name (for UI)
 */
export function getUserDisplayName(user: User | any | null | undefined): string {
  if (!user) return "Guest";
  
  if (user.firstName && user.lastName) {
    return `${user.firstName} ${user.lastName}`;
  }
  
  if (user.name) return user.name;
  if (user.username) return user.username;
  if (user.email) return user.email;
  
  return "User";
}

/**
 * Check if a user is verified (email verified)
 */
export function isVerified(user: User | any | null | undefined): boolean {
  if (!user) return false;
  
  // For our User type
  if (typeof user.emailVerified === "boolean") {
    return user.emailVerified;
  }
  
  // For Auth0 user
  return Boolean(user.email_verified);
} 