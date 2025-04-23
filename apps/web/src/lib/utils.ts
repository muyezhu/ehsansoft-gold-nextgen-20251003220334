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
 */
export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

/**
 * Format a price to display in Toman (IRT)
 */
export function formatPrice(price: number): string {
  if (!price) return '0';
  return `${formatNumber(price)} تومان`;
}

/**
 * Format a gold weight in grams
 */
export function formatGoldWeight(grams: number): string {
  if (!grams) return '0';
  return `${grams.toFixed(3)} گرم`;
}

/**
 * Calculate gold value in IRT based on weight and price
 */
export function calculateGoldValue(weight: number, price: number): number {
  if (!weight || !price) return 0;
  return Math.round(weight * price);
} 