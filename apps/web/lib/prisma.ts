import { PrismaClient } from '@prisma/client';

// PrismaClient is attached to the `global` object in development to prevent
// exhausting database connections during hot-reload/development
// This is best practice according to the Prisma docs

// Define a type for the global object with prisma property
declare global {
  var prisma: PrismaClient | undefined;
}

// Initialize PrismaClient with extended settings
const createPrismaClient = () => {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' 
      ? ['query', 'error', 'warn'] 
      : ['error'],
    errorFormat: process.env.NODE_ENV === 'development' 
      ? 'pretty' 
      : 'minimal',
  });
};

// Use global prisma instance in development to avoid connection issues with hot reloading
export const prisma = global.prisma || createPrismaClient();

// Assign prisma to global object in non-production environments to prevent multiple instances
if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}

// Export the prisma instance for use throughout the application
export default prisma; 