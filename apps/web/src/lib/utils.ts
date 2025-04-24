/**
 * Utility functions for the MelliGold application
 */

import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Format a number as currency with thousands separators
 */
export function formatNumber(value: number): string {
  if (value === null || value === undefined) {
    return '0';
  }
  
  // For Persian/Farsi formatting
  return value.toLocaleString('fa-IR');
}

/**
 * Format a date string in Persian/Farsi format
 * @param date - Date object or ISO string
 * @returns Formatted Persian date string
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  
  // Using Intl.DateTimeFormat for proper formatting
  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(d);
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
 * Combines multiple class names into a single string and merges tailwind classes properly
 * @param inputs - Class names or conditional class objects
 * @returns Merged class string
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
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