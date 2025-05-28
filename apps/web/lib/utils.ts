/**
 * Utility functions for the MelliGold application
 */

import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Utility function for merging class names with Tailwind CSS
 * Combines clsx and tailwind-merge
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a number with the provided options
 */
export function formatNumber(
  number: number,
  options: {
    decimals?: number;
    style?: 'currency' | 'decimal' | 'percent';
    notation?: 'compact' | 'standard';
    currency?: string;
  } = {}
) {
  const {
    decimals = 0,
    style = 'decimal',
    notation = 'standard',
    currency = 'USD',
  } = options;

  return new Intl.NumberFormat('en-US', {
    style,
    notation,
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(number);
}

/**
 * Format a date with the provided options
 */
export function formatDate(
  date: Date | string | number,
  options: {
    format?: 'short' | 'medium' | 'long';
    includeTime?: boolean;
  } = {}
) {
  const { format = 'medium', includeTime = false } = options;
  const dateObj = date instanceof Date ? date : new Date(date);
  
  const formatOptions: Record<string, Intl.DateTimeFormatOptions> = {
    short: { month: 'numeric', day: 'numeric', year: '2-digit' },
    medium: { month: 'short', day: 'numeric', year: 'numeric' },
    long: { month: 'long', day: 'numeric', year: 'numeric' },
  };
  
  const dateFormatOptions = formatOptions[format];
  
  if (includeTime) {
    return new Intl.DateTimeFormat('en-US', {
      ...dateFormatOptions,
      hour: 'numeric',
      minute: 'numeric',
    }).format(dateObj);
  }
  
  return new Intl.DateTimeFormat('en-US', dateFormatOptions).format(dateObj);
}

/**
 * Safely access a deeply nested property
 */
export function getNestedValue<T>(obj: any, path: string, defaultValue?: T): T {
  const keys = path.split('.');
  let result = obj;
  
  for (const key of keys) {
    if (result === undefined || result === null) {
      return defaultValue as T;
    }
    
    result = result[key];
  }
  
  return (result === undefined ? defaultValue : result) as T;
}

/**
 * Delay execution for the specified time
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Generate a random string with specified length
 */
export function generateRandomString(length: number = 8): string {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  
  return result;
}

/**
 * Format a price to display in Toman (IRT)
 */
export function formatPrice(price: number): string {
  if (!price) return '0';
  return `${formatNumber(price)} تومان`;
}

/**
 * Calculate gold value in IRT based on weight and price
 * @param weight - Weight in grams
 * @param price - Price per gram in Toman
 * @returns Value in Toman
 */
export function calculateGoldValue(weight: number, price: number): number {
  if (!weight || !price) return 0;
  return Math.round(weight * price);
}

/**
 * Calculate the weight of gold based on value and price
 * @param value - Value in Toman
 * @param pricePerGram - Price per gram in Toman
 * @returns Weight in grams
 */
export function calculateGoldWeight(value: number, pricePerGram: number): number {
  if (!value || !pricePerGram) return 0;
  return value / pricePerGram;
}

/**
 * Validates an Iranian bank card number
 * @param cardNumber - Card number to validate
 * @returns Boolean indicating if card number is valid
 */
export function validateIranianCardNumber(cardNumber: string): boolean {
  // Remove any non-digit characters
  const cleanedNumber = cardNumber.replace(/[^\d]/g, '');
  
  // Check if it's 16 digits
  if (cleanedNumber.length !== 16) {
    return false;
  }
  
  // In a real implementation, we would add the checksum validation
  // For now, just checking the length and format
  
  return true;
}

/**
 * Validates an Iranian SHEBA (IBAN) number
 * @param sheba - SHEBA number to validate (with or without IR prefix)
 * @returns Boolean indicating if SHEBA is valid
 */
export function validateIranianSheba(sheba: string): boolean {
  // Remove IR prefix and spaces
  const cleanedSheba = sheba.replace(/^IR|[\s]/g, '');
  
  // Check if it's 24 digits
  if (cleanedSheba.length !== 24 || !/^\d+$/.test(cleanedSheba)) {
    return false;
  }
  
  // In a real implementation, we would add the checksum validation
  // For now, just checking the length and format
  
  return true;
}

/**
 * Format error messages for display
 * @param error - Error object or message
 * @returns Formatted error message
 */
export function formatErrorMessage(error: any): string {
  if (typeof error === 'string') {
    return error;
  }
  
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  
  if (error.message) {
    return error.message;
  }
  
  return 'خطای نامشخص رخ داده است';
}

/**
 * Format a date to a distance string (e.g., "2 days ago")
 * @param date - Date object
 * @returns Formatted distance string
 */
export function formatDistanceToNow(date: Date): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) {
    return 'چند لحظه پیش';
  } else if (diffInSeconds < 3600) {
    return `${Math.floor(diffInSeconds / 60)} دقیقه پیش`;
  } else if (diffInSeconds < 86400) {
    return `${Math.floor(diffInSeconds / 3600)} ساعت پیش`;
  } else if (diffInSeconds < 604800) {
    return `${Math.floor(diffInSeconds / 86400)} روز پیش`;
  } else if (diffInSeconds < 2592000) {
    return `${Math.floor(diffInSeconds / 604800)} هفته پیش`;
  } else if (diffInSeconds < 31536000) {
    return `${Math.floor(diffInSeconds / 2592000)} ماه پیش`;
  } else {
    return `${Math.floor(diffInSeconds / 31536000)} سال پیش`;
  }
}

/**
 * Formats a monetary value as a string with separators
 * @param value - Numeric value to format
 * @param currency - Currency code (default: 'IRR')
 * @returns Formatted money string
 */
export function formatMoney(value: number, currency: string = 'IRR'): string {
  if (!value) return '0 تومان';
  
  return new Intl.NumberFormat('fa-IR', {
    style: 'decimal',
    maximumFractionDigits: 0,
  }).format(value) + (currency === 'IRR' ? ' تومان' : '');
}

/**
 * Formats a weight value (in grams) as a string
 * @param value - Weight in grams
 * @param unit - Weight unit (default: 'g')
 * @returns Formatted weight string
 */
export function formatWeight(value: number, unit: string = 'گرم'): string {
  if (!value) return '0 گرم';
  
  return new Intl.NumberFormat('fa-IR', {
    style: 'decimal',
    maximumFractionDigits: 3,
    minimumFractionDigits: 1,
  }).format(value) + ' ' + unit;
}

/**
 * Copies text to clipboard
 * @param text - Text to be copied
 * @returns Promise resolving to true if successful, false otherwise
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch (error) {
    console.error('Error copying to clipboard:', error);
    return false;
  }
}

/**
 * Get the authentication token from the current session
 * @returns Promise that resolves to the auth token
 */
export async function getAuthToken(): Promise<string> {
  try {
    // In a real implementation, this would get the token from a secure source
    // like Supabase, Auth0, or a secure cookie
    
    // For development, you can use a mock token
    return 'mock-auth-token';
    
    // Example with Supabase:
    // const { supabase } = useSupabase();
    // const { data } = await supabase.auth.getSession();
    // return data.session?.access_token || '';
  } catch (error) {
    console.error('Error getting auth token:', error);
    return '';
  }
}