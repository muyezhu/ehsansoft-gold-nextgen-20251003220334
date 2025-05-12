import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

interface PricePoint {
  timestamp: Date;
  price: number;
}

/**
 * GET /api/market/gold-price
 * 
 * Query parameters:
 * - period: 'day' | 'week' | 'month' | 'year' (default: 'day')
 * 
 * Returns gold price data for the specified time period.
 */
export async function GET(request: Request) {
  try {
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'day';
    
    // Get the date range based on the period
    const endDate = new Date();
    const startDate = new Date();
    
    switch (period) {
      case 'day':
        startDate.setDate(startDate.getDate() - 1);
        break;
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case 'year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default:
        startDate.setDate(startDate.getDate() - 1);
    }
    
    // In a real implementation, we'd query from a price history table
    // For now, generate mock data
    const priceData = generateMockPriceData(startDate, endDate, period);
    
    return NextResponse.json({ 
      period,
      data: priceData
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching gold price data:', error);
    return NextResponse.json({ error: 'Failed to fetch gold price data' }, { status: 500 });
  }
}

/**
 * Generates mock gold price data for the specified time period
 */
function generateMockPriceData(startDate: Date, endDate: Date, period: string): PricePoint[] {
  const pricePoints: PricePoint[] = [];
  const basePrice = 26500000; // Base price in Rials
  const timeRange = endDate.getTime() - startDate.getTime();
  
  let dataPoints = 0;
  let interval = 0;
  
  // Determine the number of data points and interval based on the period
  switch (period) {
    case 'day':
      dataPoints = 24; // Hourly data for a day
      interval = timeRange / dataPoints;
      break;
    case 'week':
      dataPoints = 7; // Daily data for a week
      interval = timeRange / dataPoints;
      break;
    case 'month':
      dataPoints = 30; // Daily data for a month
      interval = timeRange / dataPoints;
      break;
    case 'year':
      dataPoints = 52; // Weekly data for a year
      interval = timeRange / dataPoints;
      break;
    default:
      dataPoints = 24;
      interval = timeRange / dataPoints;
  }
  
  for (let i = 0; i < dataPoints; i++) {
    const timestamp = new Date(startDate.getTime() + i * interval);
    
    // Create realistic price fluctuations
    const fluctuation = Math.random() * 500000 - 250000; // +/- 250,000 Rials
    
    // Add a trend component based on the position in the dataset
    // This will make the price generally trend upward or downward over time
    const trend = Math.sin(i / dataPoints * Math.PI) * 300000;
    
    const price = Math.round(basePrice + trend + fluctuation);
    
    pricePoints.push({
      timestamp,
      price: price > 0 ? price : basePrice // Ensure price doesn't go negative
    });
  }
  
  return pricePoints;
} 