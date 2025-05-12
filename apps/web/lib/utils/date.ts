import { format, formatDistanceToNow, isValid, parse, parseISO, addDays, subDays, differenceInDays, isBefore, isAfter, isSameDay } from 'date-fns';
import { faIR } from 'date-fns/locale';

/**
 * Format a date for display
 * @param date Date to format
 * @param formatStr Format string (default: yyyy/MM/dd)
 * @param usePersian Whether to use Persian locale (default: true)
 */
export function formatDate(date: Date | string | number, formatStr = 'yyyy/MM/dd', usePersian = true): string {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (!isValid(dateObj)) return 'تاریخ نامعتبر';
    
    return format(dateObj, formatStr, {
      locale: usePersian ? faIR : undefined
    });
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'تاریخ نامعتبر';
  }
}

/**
 * Format a date as a relative time (e.g., "2 days ago")
 * @param date Date to format
 * @param usePersian Whether to use Persian locale (default: true)
 */
export function formatRelativeTime(date: Date | string | number, usePersian = true): string {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (!isValid(dateObj)) return 'تاریخ نامعتبر';
    
    return formatDistanceToNow(dateObj, {
      addSuffix: true,
      locale: usePersian ? faIR : undefined
    });
  } catch (error) {
    console.error('Error formatting relative time:', error);
    return 'تاریخ نامعتبر';
  }
}

/**
 * Parse a date string using a format
 * @param dateStr Date string to parse
 * @param formatStr Format string (e.g., 'yyyy/MM/dd')
 */
export function parseDate(dateStr: string, formatStr: string): Date {
  try {
    return parse(dateStr, formatStr, new Date());
  } catch (error) {
    console.error('Error parsing date:', error);
    return new Date(NaN); // Invalid date
  }
}

/**
 * Parse an ISO date string
 * @param dateStr ISO date string
 */
export function parseISODate(dateStr: string): Date {
  try {
    return parseISO(dateStr);
  } catch (error) {
    console.error('Error parsing ISO date:', error);
    return new Date(NaN); // Invalid date
  }
}

/**
 * Check if a date is within a specified range
 * @param date Date to check
 * @param startDate Start of range
 * @param endDate End of range
 * @param inclusive Whether the range is inclusive (default: true)
 */
export function isDateInRange(
  date: Date | string | number,
  startDate: Date | string | number,
  endDate: Date | string | number,
  inclusive = true
): boolean {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const startObj = typeof startDate === 'string' ? new Date(startDate) : startDate;
    const endObj = typeof endDate === 'string' ? new Date(endDate) : endDate;
    
    if (!isValid(dateObj) || !isValid(startObj) || !isValid(endObj)) {
      return false;
    }
    
    if (inclusive) {
      return (isAfter(dateObj, startObj) || isSameDay(dateObj, startObj)) && 
             (isBefore(dateObj, endObj) || isSameDay(dateObj, endObj));
    } else {
      return isAfter(dateObj, startObj) && isBefore(dateObj, endObj);
    }
  } catch (error) {
    console.error('Error checking date range:', error);
    return false;
  }
}

/**
 * Get an array of dates between two dates
 * @param startDate Start date
 * @param endDate End date
 * @param inclusive Whether to include start and end dates (default: true)
 */
export function getDatesBetween(
  startDate: Date | string | number,
  endDate: Date | string | number,
  inclusive = true
): Date[] {
  try {
    const startObj = typeof startDate === 'string' ? new Date(startDate) : startDate;
    const endObj = typeof endDate === 'string' ? new Date(endDate) : endDate;
    
    if (!isValid(startObj) || !isValid(endObj)) {
      return [];
    }
    
    const dates: Date[] = [];
    let currentDate = inclusive ? startObj : addDays(startObj, 1);
    const lastDate = inclusive ? endObj : subDays(endObj, 1);
    
    while (isBefore(currentDate, lastDate) || isSameDay(currentDate, lastDate)) {
      dates.push(new Date(currentDate));
      currentDate = addDays(currentDate, 1);
    }
    
    return dates;
  } catch (error) {
    console.error('Error getting dates between:', error);
    return [];
  }
}

/**
 * Calculate the difference in days between two dates
 * @param startDate Start date
 * @param endDate End date
 */
export function getDaysDifference(
  startDate: Date | string | number,
  endDate: Date | string | number
): number {
  try {
    const startObj = typeof startDate === 'string' ? new Date(startDate) : startDate;
    const endObj = typeof endDate === 'string' ? new Date(endDate) : endDate;
    
    if (!isValid(startObj) || !isValid(endObj)) {
      return NaN;
    }
    
    return differenceInDays(endObj, startObj);
  } catch (error) {
    console.error('Error getting days difference:', error);
    return NaN;
  }
} 