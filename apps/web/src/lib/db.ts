import { PrismaClient } from '@prisma/client';

/**
 * Global PrismaClient instance to avoid multiple connections during hot-reloading
 */

// Add prisma to the global type
declare global {
  var prisma: PrismaClient | undefined;
}

// Create a new PrismaClient instance, or reuse the existing one
export const prisma = global.prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' 
    ? ['query', 'error', 'warn'] 
    : ['error'],
});

// In development, attach the instance to the global object to prevent multiple instances
if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}

export const db = prisma;

export default prisma; 