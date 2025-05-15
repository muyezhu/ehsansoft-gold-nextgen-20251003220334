import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * Combines multiple class values into a single className string
 * using clsx and tailwind-merge for Tailwind CSS optimizations
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Extract initials from a name string
 * @param name Full name to extract initials from
 * @param limit Maximum number of characters to return (default: 2)
 * @returns Initials (e.g. "John Doe" -> "JD")
 */
export function getInitials(name: string, limit = 2): string {
  if (!name) return '';
  
  const parts = name.trim().split(/\s+/);
  
  // For single names, return first two letters
  if (parts.length === 1) {
    return name.substring(0, limit).toUpperCase();
  }
  
  // For multiple names, get first letter of each part up to the limit
  return parts
    .slice(0, limit)
    .map(part => part.charAt(0).toUpperCase())
    .join('');
}

/**
 * Format a date with internationalization support
 * @param date The date to format
 * @param locale The locale to use for formatting (default: 'fa-IR')
 * @returns Formatted date string
 */
export function formatDate(date: Date, locale = 'fa-IR'): string {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
