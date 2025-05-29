import { NextRequest, NextResponse } from 'next/server';
import { getBaseUrl } from '../../../../lib/api/baseUrl';

// Types for gold price data
interface GoldPricePoint {
  timestamp: string;
  price: number;
  volume?: number;
  change?: number;
}

// GET /api/market/gold-price - Fetch gold price data for dashboard widgets
export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const period = searchParams.get('period') || 'day';
    
    // Call backend API for gold price data
    const apiUrl = `${process.env.API_URL}/market/gold-price?period=${period}`;
    
    const response = await fetch(apiUrl, {
      headers: {
        'Content-Type': 'application/json',
      },
      next: { revalidate: 60 } // Revalidate every minute
    });
    
    if (!response.ok) {
      // If the API is not available or returns an error, handle gracefully
      if (response.status === 404 || response.status >= 500) {
        // Log the error for monitoring
        console.error(`API error: ${response.status} - ${response.statusText}`);
        
        // Return formatted mock data as fallback
        return NextResponse.json({
          success: true,
          data: generateMockPriceData(period as 'day' | 'week' | 'month'),
        });
      }
      
      // For other errors, pass along the error
      return NextResponse.json(
        { error: `Error fetching gold price data: ${response.statusText}` },
        { status: response.status }
      );
    }
    
    // Return the data from the API
    const data = await response.json();
    return NextResponse.json(data);
    
  } catch (error: any) {
    console.error('Error in gold price API route:', error);
    return NextResponse.json(
      { error: 'Failed to fetch gold price data' },
      { status: 500 }
    );
  }
}

/**
 * Temporary function to generate mock price data until the backend API is ready
 * This function will be removed once the real API is implemented
 */
function generateMockPriceData(period: 'day' | 'week' | 'month'): GoldPricePoint[] {
  const data: GoldPricePoint[] = [];
  const basePrice = 26500000; // Base price in Rials
  const now = new Date();
  
  let points: number;
  let interval: number;
  
  if (period === 'day') {
    points = 24;
    interval = 60 * 60 * 1000; // 1 hour
  } else if (period === 'week') {
    points = 7;
    interval = 24 * 60 * 60 * 1000; // 1 day
  } else {
    points = 30;
    interval = 24 * 60 * 60 * 1000; // 1 day
  }
  
  for (let i = 0; i < points; i++) {
    const timestamp = new Date(now.getTime() - (points - i) * interval);
    
    // Create realistic price fluctuations
    const fluctuation = Math.random() * 500000 - 250000; // +/- 250,000 Rials
    
    // Create a trend with some randomness
    const trend = (i / points) * 300000; // Overall upward trend of 300,000 Rials over period
    const price = Math.round(basePrice + trend + fluctuation);
    
    // Add volume data
    const volume = Math.round(1000000 + Math.random() * 5000000); // 1-6 million volume
    
    // Calculate change from previous point
    let change = 0;
    if (i > 0) {
      const prevPrice = data[i - 1].price;
      change = price - prevPrice;
    }
    
    data.push({
      timestamp: timestamp.toISOString(),
      price,
      volume,
      change
    });
  }
  
  return data;
} 