import { cacheGet, cacheSet, cacheInvalidate } from './index';
import { prisma } from '../prisma';

// Cache TTLs in seconds
const USER_CACHE_TTL = 60 * 15; // 15 minutes
const USER_PREFERENCES_TTL = 60 * 60; // 1 hour
const USER_WALLET_TTL = 60 * 1; // 1 minute (more frequent updates)

// Cache key builders
export const USER_DETAILS_KEY = (userId: string) => `user:${userId}:details`;
export const USER_PREFERENCES_KEY = (userId: string) => `user:${userId}:preferences`;
export const USER_WALLET_KEY = (userId: string) => `user:${userId}:wallet`;
export const USER_NOTIFICATIONS_KEY = (userId: string) => `user:${userId}:notifications`;

/**
 * Get cached user details or fetch from database
 */
export async function getUserDetails(userId: string) {
  const cacheKey = USER_DETAILS_KEY(userId);
  
  // Try cache first
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;
  
  // If not in cache, fetch from database
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      image: true,
      createdAt: true
    }
  });
  
  if (user) {
    // Cache the result
    await cacheSet(cacheKey, user, USER_CACHE_TTL);
  }
  
  return user;
}

/**
 * Get cached user preferences or fetch from database
 */
export async function getUserPreferences(userId: string) {
  const cacheKey = USER_PREFERENCES_KEY(userId);
  
  // Try cache first
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;
  
  // If not in cache, fetch from database
  const preferences = await prisma.userPreference.findUnique({
    where: { userId }
  });
  
  if (preferences) {
    // Cache the result
    await cacheSet(cacheKey, preferences, USER_PREFERENCES_TTL);
  }
  
  return preferences;
}

/**
 * Get cached user wallet or fetch from database
 */
export async function getUserWallet(userId: string) {
  const cacheKey = USER_WALLET_KEY(userId);
  
  // Try cache first
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;
  
  // If not in cache, fetch from database
  const wallet = await prisma.wallet.findUnique({
    where: { userId }
  });
  
  if (wallet) {
    // Cache the result with shorter TTL (wallet data changes frequently)
    await cacheSet(cacheKey, wallet, USER_WALLET_TTL);
  }
  
  return wallet;
}

/**
 * Invalidate all user-related caches
 */
export async function invalidateUserCache(userId: string) {
  await Promise.all([
    cacheInvalidate(USER_DETAILS_KEY(userId)),
    cacheInvalidate(USER_PREFERENCES_KEY(userId)),
    cacheInvalidate(USER_WALLET_KEY(userId)),
    cacheInvalidate(USER_NOTIFICATIONS_KEY(userId))
  ]);
}

/**
 * Update cached user wallet (often used when processing transactions)
 */
export async function updateCachedWallet(userId: string, wallet: any) {
  await cacheSet(USER_WALLET_KEY(userId), wallet, USER_WALLET_TTL);
}

/**
 * Update cached user details
 */
export async function updateCachedUserDetails(userId: string, details: any) {
  await cacheSet(USER_DETAILS_KEY(userId), details, USER_CACHE_TTL);
}

/**
 * Update cached user preferences
 */
export async function updateCachedPreferences(userId: string, preferences: any) {
  await cacheSet(USER_PREFERENCES_KEY(userId), preferences, USER_PREFERENCES_TTL);
} 