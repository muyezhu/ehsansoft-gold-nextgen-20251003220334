import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

export interface PriceData {
  asset: string;
  price: number;
  change_24h: number;
  change_percent_24h: number;
  high_24h: number;
  low_24h: number;
  updated_at: string;
}

export interface PriceHistory {
  timestamp: string;
  price: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export const PricesService = {
  /**
   * Get current price for an asset
   * @param asset Asset symbol (XAU, XAG)
   * @returns Current price data
   */
  async getCurrentPrice(asset: string): Promise<PriceData> {
    const response = await fetch(`${API_URL}/prices/current?asset=${asset}`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || `Failed to fetch ${asset} price`);
    }
    
    return response.json();
  },
  
  /**
   * Get current prices for all assets
   * @returns Map of asset symbols to price data
   */
  async getAllPrices(): Promise<Record<string, PriceData>> {
    const response = await fetch(`${API_URL}/prices/current`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to fetch prices');
    }
    
    return response.json();
  },
  
  /**
   * Get price history for an asset
   * @param asset Asset symbol (XAU, XAG)
   * @param interval Time interval (1h, 24h, 7d, 30d, 90d, 1y)
   * @returns Array of price data points
   */
  async getPriceHistory(asset: string, interval: string = '24h'): Promise<PriceHistory[]> {
    const response = await fetch(`${API_URL}/prices/history?asset=${asset}&interval=${interval}`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || `Failed to fetch ${asset} price history`);
    }
    
    return response.json();
  },
  
  /**
   * Connect to the WebSocket to get real-time price updates
   * @param onMessage Callback function for price updates
   * @returns WebSocket instance
   */
  connectToLiveUpdates(onMessage: (data: PriceData) => void): WebSocket {
    const ws = new WebSocket(`${API_URL.replace('http', 'ws')}/ws/prices`);
    
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onMessage(data);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };
    
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
    
    return ws;
  }
}; 