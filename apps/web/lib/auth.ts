// Auth0 configuration for NextAuth.js
import { NextAuthOptions } from "next-auth";
import Auth0Provider from "next-auth/providers/auth0";
import { JWT } from "next-auth/jwt";
import { Session } from "next-auth";
import { cookies } from 'next/headers';
import { prisma } from "~/server/db";

// Define user roles
export enum UserRole {
  USER = "user",
  ADMIN = "admin",
  MODERATOR = "moderator",
}

/**
 * NextAuth.js configuration options
 */
export const authOptions: NextAuthOptions = {
  providers: [
    Auth0Provider({
      clientId: process.env.AUTH0_CLIENT_ID || "",
      clientSecret: process.env.AUTH0_CLIENT_SECRET || "",
      issuer: process.env.AUTH0_ISSUER_BASE_URL,
      authorization: {
        params: {
          scope: "openid email profile offline_access",
        },
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/auth/signin",
    signOut: "/auth/signout",
    error: "/auth/error",
  },
  callbacks: {
    // JWT callback - Add user role and other data to the JWT token
    async jwt({ token, user, account, trigger }) {
      // Check for 2FA completion
      if (trigger === 'update' && token.otpVerified) {
        // OTP has been verified, clear flag and proceed with normal login
        token.otpVerified = undefined;
        token.requiresTwoFactor = false;
      } else if (user) {
        // On initial sign in
        token.sub = user.id;
        token.email = user.email;
        token.name = user.name;
        token.picture = user.image;

        // Check if user has 2FA enabled
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { twoFactorEnabled: true }
        });

        if (dbUser?.twoFactorEnabled) {
          token.requiresTwoFactor = true;
          // Don't set other session data yet until 2FA is completed
          return token;
        }
        
        // Extract role from Auth0 token
        if (account?.id_token) {
          try {
            // Get user roles and permissions from Auth0 namespace claims
            const namespace = process.env.AUTH0_NAMESPACE || "https://melligold.com";
            const auth0Roles = (user as any)[`${namespace}/roles`] || [];
            const auth0Permissions = (user as any)[`${namespace}/permissions`] || [];

            // Map Auth0 roles to application roles
            if (auth0Roles.includes("admin")) {
              token.role = UserRole.ADMIN;
            } else if (auth0Roles.includes("moderator")) {
              token.role = UserRole.MODERATOR;
            } else {
              token.role = UserRole.USER;
            }

            // Store original Auth0 claims
            token.auth0Roles = auth0Roles;
            token.auth0Permissions = auth0Permissions;
          } catch (error) {
            console.error("Error extracting role from Auth0 token:", error);
            token.role = UserRole.USER; // Default to user role
          }
        }
      }

      return token;
    },
    
    // Session callback - Add user info to the session from the JWT token
    async session({ session, token }: { session: Session; token: JWT }) {
      // If 2FA is required but not verified, only return minimal session info
      if (token.requiresTwoFactor) {
        return {
          ...session,
          user: {
            id: token.sub as string,
            requiresTwoFactor: true
          }
        };
      }

      if (token && session.user) {
        session.user.id = token.sub as string;
        session.user.role = token.role as UserRole;
        session.user.auth0Roles = token.auth0Roles as string[];
        session.user.permissions = token.auth0Permissions as string[];

        // Add access token for API calls if needed
        if (token.accessToken) {
          session.accessToken = token.accessToken as string;
        }
      }
      
      return session;
    },
    
    // Redirect callback - Customize redirect behavior
    async redirect({ url, baseUrl }) {
      // Redirect to OTP page if 2FA is required
      if (url.includes('/auth/callback') && cookies().get('requiresTwoFactor')?.value === 'true') {
        return `${baseUrl}/auth/otp`;
      }
      
      // Allow redirects to relative URLs
      if (url.startsWith("/")) {
        return `${baseUrl}${url}`;
      }
      // Only allow redirects to the same host for security
      else if (new URL(url).origin === baseUrl) {
        return url;
      }
      return baseUrl;
    },
  },
  events: {
    async signIn({ user, account, isNewUser }) {
      // Check if user has 2FA enabled
      if (user?.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { twoFactorEnabled: true }
        });

        if (dbUser?.twoFactorEnabled) {
          // Set a cookie to indicate 2FA is required
          cookies().set('requiresTwoFactor', 'true', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 60 * 10, // 10 minutes
            path: '/'
          });
          
          // Store user ID in a cookie for the OTP verification step
          cookies().set('userIdPending2FA', user.id, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 60 * 10, // 10 minutes
            path: '/'
          });
        }
      }
    }
  }
};

// Type augmentation for next-auth
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role?: UserRole;
      auth0Roles?: string[];
      permissions?: string[];
      requiresTwoFactor?: boolean;
    };
    accessToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: UserRole;
    auth0Roles?: string[];
    auth0Permissions?: string[];
    accessToken?: string;
    requiresTwoFactor?: boolean;
    otpVerified?: boolean;
  }
}

// Helper to check if user has a specific role
export function hasRole(user: Session['user'] | null | undefined, role: UserRole): boolean {
  if (!user) return false;
  if (role === UserRole.USER) return true; // Everyone has at least USER role
  if (role === UserRole.MODERATOR) return user.role === UserRole.MODERATOR || user.role === UserRole.ADMIN;
  if (role === UserRole.ADMIN) return user.role === UserRole.ADMIN;
  return false;
}

// Helper to check if user has admin role
export function isAdmin(user: Session['user'] | null | undefined): boolean {
  return hasRole(user, UserRole.ADMIN);
}

// Helper to check if user has a specific permission
export function hasPermission(
  user: Session['user'] | null | undefined,
  permission: string
): boolean {
  if (!user) return false;

  return Array.isArray(user.permissions)
    ? user.permissions.includes(permission)
    : false;
}

// Helper to get user's name or email for display
export function getUserDisplayName(user: Session['user'] | null | undefined): string {
  if (!user) return 'Guest';
  return user.name || user.email || 'User';
}

// Helper to get server-side session
export async function getServerSession() {
  const { auth } = await import("~/server/auth");
  return auth();
}

/**
 * Get the user access token from cookies
 */
export async function getAccessToken(): Promise<string | null> {
  const cookieStore = cookies();
  const token = cookieStore.get('access_token');
  return token?.value || null;
}

/**
 * Get the admin access token from cookies
 */
export async function getAdminAccessToken(): Promise<string | null> {
  const cookieStore = cookies();
  const token = cookieStore.get('admin_access_token');
  return token?.value || null;
}

/**
 * Mark 2FA as completed for a user
 */
export async function completeTwoFactorAuthentication(userId: string) {
  const { update } = await import("~/server/auth");
  
  // Clear the 2FA cookies
  cookies().delete('requiresTwoFactor');
  cookies().delete('userIdPending2FA');
  
  // Update the session to mark OTP as verified
  await update({
    otpVerified: true
  });
} 