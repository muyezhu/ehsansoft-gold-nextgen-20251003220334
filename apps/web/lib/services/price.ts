import { BaseApiService } from '@/lib/api/base';

export interface PriceData {
  buy_price: number;
  sell_price: number;
  last_updated: number;
  daily_change: number;
  daily_high: number;
  daily_low: number;
  source?: string;
}

export interface PricePoint {
  timestamp: number;
  price: number;
  volume: number;
}

export interface PriceHistory {
  interval: string;
  start_time: number;
  end_time: number;
  data: PricePoint[];
}

export interface PriceSourceStatus {
  name: string;
  status: string;
  last_checked: number;
  price?: number;
}

export type TimeInterval = '1m' | '5m' | '15m' | '1h' | '4h' | '1d' | '1w';

/**
 * Service for fetching price data
 */
export class PriceService extends BaseApiService {
  /**
   * Get current gold price
   */
  static async getCurrentPrice(): Promise<PriceData> {
    return this.get<PriceData>('/api/v1/prices/current');
  }

  /**
   * Get historical price data
   * @param interval Time interval between data points
   * @param startTime Start timestamp (default: 24h ago)
   * @param endTime End timestamp (default: now)
   */
  static async getPriceHistory(
    interval: TimeInterval = '1h',
    startTime?: number,
    endTime?: number
  ): Promise<PriceHistory> {
    const queryParams: Record<string, string> = {
      interval,
    };

    if (startTime) {
      queryParams.start_time = startTime.toString();
    }

    if (endTime) {
      queryParams.end_time = endTime.toString();
    }

    return this.get<PriceHistory>('/api/v1/prices/history', queryParams);
  }

  /**
   * Get price sources status
   */
  static async getPriceSources(): Promise<PriceSourceStatus[]> {
    return this.get<PriceSourceStatus[]>('/api/v1/prices/sources');
  }

  /**
   * Format price with currency
   * @param price Price to format
   * @param currency Currency code
   */
  static formatPrice(price: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(price);
  }

  /**
   * Format price in local currency
   * @param price Price to format
   */
  static formatLocalPrice(price: number): string {
    // For Persian localization
    return new Intl.NumberFormat('fa-IR', {
      style: 'currency',
      currency: 'IRR',
      maximumFractionDigits: 0,
    }).format(price);
  }

  /**
   * Convert troy ounce price to gram price
   * @param pricePerOz Price per troy ounce
   */
  static ozToGram(pricePerOz: number): number {
    // 1 troy ounce = 31.1034768 grams
    return pricePerOz / 31.1034768;
  }

  /**
   * Convert gram price to troy ounce price
   * @param pricePerGram Price per gram
   */
  static gramToOz(pricePerGram: number): number {
    // 1 troy ounce = 31.1034768 grams
    return pricePerGram * 31.1034768;
  }

  /**
   * Get a set of sample data for testing
   * @param count Number of data points
   * @param interval Time interval in seconds
   */
  static getSampleData(count: number = 24, interval: number = 3600): PricePoint[] {
    const now = Math.floor(Date.now() / 1000);
    const basePrice = 1950;
    const result: PricePoint[] = [];

    for (let i = 0; i < count; i++) {
      const timestamp = now - (count - i - 1) * interval;
      const randomChange = (Math.random() - 0.5) * 10;
      const price = basePrice + randomChange + i * 0.5;
      const volume = 100000 + Math.random() * 50000;

      result.push({
        timestamp,
        price,
        volume,
      });
    }

    return result;
  }
} 