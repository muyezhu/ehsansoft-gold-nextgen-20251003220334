import { NextResponse } from 'next/server';

// GET /api/market/gold-price - Fetch gold price data for dashboard widgets
export async function GET(request: Request) {
  try {
    // Get period from query parameters
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'day';
    
    // Validate period
    if (!['day', 'week', 'month'].includes(period)) {
      return NextResponse.json({ error: 'Invalid period parameter' }, { status: 400 });
    }
    
    // For now, we'll generate mock data
    // In a real application, this would fetch from a database or external API
    const mockData = generateMockPriceData(period as 'day' | 'week' | 'month');
    
    return NextResponse.json({
      success: true,
      data: mockData
    });
    
  } catch (error) {
    console.error('Error fetching gold price data:', error);
    return NextResponse.json({ error: 'Failed to fetch gold price data' }, { status: 500 });
  }
}

// Function to generate mock price data for demonstration
function generateMockPriceData(period: 'day' | 'week' | 'month') {
  const data = [];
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
    
    data.push({
      timestamp: timestamp.toISOString(),
      price
    });
  }
  
  return data;
} 