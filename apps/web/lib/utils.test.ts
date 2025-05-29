import { describe, it, expect } from 'vitest';
import {
  formatNumber,
  formatDate,
  formatPrice,
  calculateGoldValue,
  calculateGoldWeight,
  validateIranianCardNumber,
  validateIranianSheba,
  formatErrorMessage,
  formatDistanceToNow,
  cn,
  formatMoney,
  formatWeight,
  getNestedValue
} from './utils';

describe('formatNumber', () => {
  it('formats numbers with Persian digits', () => {
    expect(formatNumber(1000)).toMatch(/۱٬۰۰۰/);
    expect(formatNumber(1234567)).toMatch(/۱٬۲۳۴٬۵۶۷/);
  });

  it('handles zero', () => {
    expect(formatNumber(0)).toMatch(/۰/);
  });

  it('handles null or undefined by returning 0', () => {
    // @ts-ignore - Testing invalid input
    expect(formatNumber(null)).toBe('0');
    // @ts-ignore - Testing invalid input
    expect(formatNumber(undefined)).toBe('0');
  });
});

describe('formatDate', () => {
  it('formats dates in Persian format', () => {
    const date = new Date('2023-01-01T12:00:00');
    const result = formatDate(date);
    // Just check that it's not empty and is a string
    expect(result).toBeTypeOf('string');
    expect(result.length).toBeGreaterThan(5);
  });

  it('accepts date strings', () => {
    const result = formatDate('2023-01-01T12:00:00');
    expect(result).toBeTypeOf('string');
    expect(result.length).toBeGreaterThan(5);
  });
});

describe('formatPrice', () => {
  it('formats price with toman suffix', () => {
    const result = formatPrice(10000);
    expect(result).toContain('تومان');
    expect(result).toMatch(/۱۰٬۰۰۰/);
  });

  it('handles zero', () => {
    expect(formatPrice(0)).toBe('0');
  });
});

describe('calculateGoldValue', () => {
  it('calculates gold value correctly', () => {
    expect(calculateGoldValue(2, 5000)).toBe(10000);
    expect(calculateGoldValue(1.5, 2000)).toBe(3000);
  });

  it('returns 0 for invalid inputs', () => {
    expect(calculateGoldValue(0, 5000)).toBe(0);
    expect(calculateGoldValue(2, 0)).toBe(0);
    // @ts-ignore - Testing invalid input
    expect(calculateGoldValue(null, 5000)).toBe(0);
  });
});

describe('calculateGoldWeight', () => {
  it('correctly calculates gold weight based on value and price', () => {
    expect(calculateGoldWeight(1000000, 100000)).toBe(10);
    expect(calculateGoldWeight(500000, 100000)).toBe(5);
    expect(calculateGoldWeight(250000, 50000)).toBe(5);
  });

  it('handles decimal results', () => {
    expect(calculateGoldWeight(150000, 100000)).toBe(1.5);
    expect(calculateGoldWeight(100000, 30000)).toBeCloseTo(3.33333, 5);
  });

  it('returns 0 for edge cases', () => {
    expect(calculateGoldWeight(0, 100000)).toBe(0);
    expect(calculateGoldWeight(100000, 0)).toBe(0);
    expect(calculateGoldWeight(0, 0)).toBe(0);
  });

  it('handles invalid inputs', () => {
    // @ts-ignore - Testing with invalid inputs
    expect(calculateGoldWeight(null, 100000)).toBe(0);
    // @ts-ignore - Testing with invalid inputs
    expect(calculateGoldWeight(100000, null)).toBe(0);
    // @ts-ignore - Testing with invalid inputs
    expect(calculateGoldWeight(undefined, 100000)).toBe(0);
    // @ts-ignore - Testing with invalid inputs
    expect(calculateGoldWeight('invalid', 100000)).toBe(0);
  });
});

describe('validateIranianCardNumber', () => {
  it('validates 16-digit card numbers', () => {
    expect(validateIranianCardNumber('6037991123456789')).toBe(true);
    expect(validateIranianCardNumber('6037-9911-2345-6789')).toBe(true);
  });

  it('rejects invalid card numbers', () => {
    expect(validateIranianCardNumber('603799112345')).toBe(false); // Too short
    expect(validateIranianCardNumber('60379911234567890')).toBe(false); // Too long
    expect(validateIranianCardNumber('abcdefghijklmnop')).toBe(false); // Non-numeric
    expect(validateIranianCardNumber('')).toBe(false); // Empty string
  });

  it('handles edge cases and invalid inputs', () => {
    // @ts-ignore - Testing with invalid inputs
    expect(validateIranianCardNumber(null)).toBe(false);
    // @ts-ignore - Testing with invalid inputs
    expect(validateIranianCardNumber(undefined)).toBe(false);
    // @ts-ignore - Testing with invalid inputs
    expect(validateIranianCardNumber(603799112345)).toBe(false); // Number instead of string
    expect(validateIranianCardNumber('6037-9911-2345-678')).toBe(false); // Incorrect format
    expect(validateIranianCardNumber('6037/9911/2345/6789')).toBe(false); // Wrong separator
  });
});

describe('validateIranianSheba', () => {
  it('validates 24-digit sheba numbers', () => {
    expect(validateIranianSheba('IR123456789012345678901234')).toBe(true);
    expect(validateIranianSheba('123456789012345678901234')).toBe(true);
  });

  it('handles various input formats', () => {
    expect(validateIranianSheba('IR 1234 5678 9012 3456 7890 1234')).toBe(true); // With spaces
    expect(validateIranianSheba('ir123456789012345678901234')).toBe(true); // Lowercase IR
  });

  it('rejects invalid sheba numbers', () => {
    expect(validateIranianSheba('IR12345')).toBe(false); // Too short
    expect(validateIranianSheba('IR12345abc12345678901234')).toBe(false); // Contains non-numeric characters
    expect(validateIranianSheba('IR123456789012345678901234567')).toBe(false); // Too long
    expect(validateIranianSheba('')).toBe(false); // Empty string
  });

  it('handles edge cases and invalid inputs', () => {
    // @ts-ignore - Testing with invalid inputs
    expect(validateIranianSheba(null)).toBe(false);
    // @ts-ignore - Testing with invalid inputs
    expect(validateIranianSheba(undefined)).toBe(false);
    // @ts-ignore - Testing with invalid inputs
    expect(validateIranianSheba(123456789012345678901234)).toBe(false); // Number instead of string
    expect(validateIranianSheba('IR_123456789012345678901234')).toBe(false); // Invalid separator
  });
});

describe('formatErrorMessage', () => {
  it('handles string errors', () => {
    expect(formatErrorMessage('Error message')).toBe('Error message');
  });

  it('extracts message from error objects', () => {
    expect(formatErrorMessage({ message: 'Error object message' })).toBe('Error object message');
  });

  it('extracts message from response data', () => {
    expect(formatErrorMessage({ 
      response: { 
        data: { 
          message: 'API error message' 
        } 
      } 
    })).toBe('API error message');
  });

  it('returns default message for unknown errors', () => {
    expect(formatErrorMessage({})).toBe('خطای نامشخص رخ داده است');
  });
});

describe('formatDistanceToNow', () => {
  it('formats time differences correctly', () => {
    const now = new Date();
    
    // seconds ago
    const secondsAgo = new Date(now.getTime() - 30 * 1000);
    expect(formatDistanceToNow(secondsAgo)).toBe('چند لحظه پیش');
    
    // minutes ago
    const minutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
    expect(formatDistanceToNow(minutesAgo)).toContain('دقیقه پیش');
    
    // hours ago
    const hoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    expect(formatDistanceToNow(hoursAgo)).toContain('ساعت پیش');
  });
});

describe('cn utility', () => {
  it('merges class names correctly', () => {
    expect(cn('class1', 'class2')).toBe('class1 class2');
    expect(cn('p-4', 'mt-2')).toBe('p-4 mt-2');
  });

  it('handles conditional classes', () => {
    expect(cn('base', true && 'included', false && 'excluded')).toBe('base included');
  });

  it('handles tailwind conflicts using tailwind-merge', () => {
    expect(cn('pt-2', 'pt-4')).toBe('pt-4');
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500');
  });
});

describe('formatMoney', () => {
  it('formats money values with toman suffix', () => {
    const result = formatMoney(10000);
    expect(result).toContain('تومان');
    expect(result).toMatch(/۱۰٬۰۰۰/);
  });

  it('handles custom currency', () => {
    const result = formatMoney(10000, 'USD');
    expect(result).not.toContain('تومان');
    expect(result).toMatch(/۱۰٬۰۰۰/);
  });

  it('handles zero', () => {
    expect(formatMoney(0)).toBe('0 تومان');
  });
});

describe('formatWeight', () => {
  it('formats weight values with gram suffix', () => {
    const result = formatWeight(10);
    expect(result).toContain('گرم');
    expect(result).toMatch(/۱۰/);
  });

  it('handles custom unit', () => {
    const result = formatWeight(10, 'kg');
    expect(result).toContain('kg');
    expect(result).toMatch(/۱۰/);
  });

  it('handles zero', () => {
    expect(formatWeight(0)).toBe('0 گرم');
  });
});

describe('getNestedValue', () => {
  it('retrieves nested object properties correctly', () => {
    const obj = {
      user: {
        profile: {
          name: 'John Doe',
          contact: {
            email: 'john@example.com',
            phone: '123456789'
          }
        }
      }
    };

    expect(getNestedValue(obj, 'user.profile.name')).toBe('John Doe');
    expect(getNestedValue(obj, 'user.profile.contact.email')).toBe('john@example.com');
    expect(getNestedValue(obj, 'user.profile.contact.phone')).toBe('123456789');
  });

  it('returns default value for non-existent paths', () => {
    const obj = {
      user: {
        profile: {
          name: 'John Doe'
        }
      }
    };

    expect(getNestedValue(obj, 'user.settings', 'default')).toBe('default');
    expect(getNestedValue(obj, 'user.profile.age', 30)).toBe(30);
    expect(getNestedValue(obj, 'company.name', 'Unknown')).toBe('Unknown');
  });

  it('handles arrays in paths', () => {
    const obj = {
      users: [
        { id: 1, name: 'John' },
        { id: 2, name: 'Jane' }
      ],
      settings: {
        permissions: ['read', 'write', 'delete']
      }
    };

    expect(getNestedValue(obj, 'users.0.name')).toBe('John');
    expect(getNestedValue(obj, 'users.1.name')).toBe('Jane');
    expect(getNestedValue(obj, 'settings.permissions.2')).toBe('delete');
  });

  it('handles null and undefined objects', () => {
    expect(getNestedValue(null, 'user.name', 'default')).toBe('default');
    expect(getNestedValue(undefined, 'user.name', 'default')).toBe('default');
  });

  it('handles empty paths', () => {
    const obj = { name: 'John' };
    expect(getNestedValue(obj, '', 'default')).toBe('default');
  });
}); 