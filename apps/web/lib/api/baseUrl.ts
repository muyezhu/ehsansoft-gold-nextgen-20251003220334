/**
 * Utility function to get the FastAPI backend base URL
 * This allows us to configure the API URL differently in development and production
 */
export function getBaseUrl(): string {
  // Use environment variable or default to localhost for development
  const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
  return apiUrl;
} 