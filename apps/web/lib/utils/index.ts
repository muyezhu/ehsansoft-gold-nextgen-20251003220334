// Import and re-export lodash
import lodash from 'lodash';
export { lodash as _ };

/**
 * Format a numeric value as money with commas as thousands separators
 * @param amount - The amount to format
 * @param locale - The locale to use for formatting (default: 'fa-IR')
 * @returns Formatted money string
 */
export function formatMoney(amount: number, locale = 'fa-IR'): string {
  return new Intl.NumberFormat(locale, { 
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount) + ' تومان';
}

/**
 * Format a numeric value as weight in grams
 * @param weight - The weight to format in grams
 * @param locale - The locale to use for formatting (default: 'fa-IR')
 * @returns Formatted weight string
 */
export function formatWeight(weight: number, locale = 'fa-IR'): string {
  return new Intl.NumberFormat(locale, {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 3
  }).format(weight) + ' گرم';
}

export { cn } from './cn';
export * from './format'; // Export all format utilities 