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
 * Service for fetching price data from the API
 */
export class PriceService extends BaseApiService {
  private static MAX_RETRY_ATTEMPTS = 3;
  private static RETRY_DELAY_MS = 1000;

  /**
   * Get current gold price
   */
  static async getCurrentPrice(): Promise<PriceData> {
    try {
      return await this.get<PriceData>('/api/v1/prices/current');
    } catch (error) {
      console.error('Error fetching current price:', error);
      throw new Error('Failed to fetch current gold price');
    }
  }

  /**
   * Get historical price data with retry logic
   * @param interval Time interval between data points
   * @param startTime Start timestamp (default: 24h ago)
   * @param endTime End timestamp (default: now)
   */
  static async getPriceHistory(
    interval: TimeInterval = '1h',
    startTime?: number,
    endTime?: number
  ): Promise<PriceHistory> {
    let attempt = 0;
    
    while (attempt < this.MAX_RETRY_ATTEMPTS) {
      try {
        const queryParams: Record<string, string> = {
          interval,
        };

        if (startTime) {
          queryParams.start_time = startTime.toString();
        }

        if (endTime) {
          queryParams.end_time = endTime.toString();
        }

        const result = await this.get<PriceHistory>('/api/v1/prices/history', queryParams);
        
        // Validate the response
        if (!result || !result.data || result.data.length === 0) {
          console.warn('Price history response contained no data points');
          throw new Error('No price data points returned');
        }
        
        return result;
      } catch (error) {
        attempt++;
        console.error(`Error fetching price history (attempt ${attempt}/${this.MAX_RETRY_ATTEMPTS}):`, error);
        
        if (attempt >= this.MAX_RETRY_ATTEMPTS) {
          throw new Error('Failed to fetch price history after multiple attempts');
        }
        
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, this.RETRY_DELAY_MS));
      }
    }
    
    // This should never happen due to the throw above, but TypeScript needs it
    throw new Error('Failed to fetch price history');
  }

  /**
   * Get price sources status
   */
  static async getPriceSources(): Promise<PriceSourceStatus[]> {
    try {
      return await this.get<PriceSourceStatus[]>('/api/v1/prices/sources');
    } catch (error) {
      console.error('Error fetching price sources:', error);
      throw new Error('Failed to fetch price sources');
    }
  }

  /**
   * Subscribe to real-time price updates via WebSocket
   * @param onPriceUpdate Callback function for price updates
   * @param onError Callback function for errors
   * @returns Cleanup function to unsubscribe
   */
  static subscribeToRealTimePrices(
    onPriceUpdate: (price: PriceData) => void,
    onError?: (error: Error) => void
  ): () => void {
    // Create WebSocket connection
    const ws = new WebSocket(`${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/api/v1/ws/prices`);
    
    // Connection opened
    ws.addEventListener('open', () => {
      console.log('Connected to price WebSocket');
    });
    
    // Listen for messages
    ws.addEventListener('message', (event) => {
      try {
        const data = JSON.parse(event.data);
        onPriceUpdate(data);
      } catch (error) {
        console.error('Error parsing price WebSocket message:', error);
        if (onError) onError(new Error('Invalid price data received'));
      }
    });
    
    // Listen for errors
    ws.addEventListener('error', (event) => {
      console.error('Price WebSocket error:', event);
      if (onError) onError(new Error('WebSocket connection error'));
    });
    
    // Return cleanup function
    return () => {
      ws.close();
    };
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
} 