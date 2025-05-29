import { NextResponse } from 'next/server';
import { getBaseUrl } from '../../../../lib/api/baseUrl';

// GET /api/market/gold-price - Fetch gold price data for dashboard widgets
export async function GET(request: Request) {
  try {
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'day';
    
    // Fetch real gold price data from FastAPI backend
    const apiBaseUrl = getBaseUrl();
    const historicalDataUrl = `${apiBaseUrl}/api/v1/prices/historical?asset=XAU&period=${period}`;
    
    const response = await fetch(historicalDataUrl, {
      headers: {
        'Content-Type': 'application/json',
      },
      next: { revalidate: 60 }, // Cache for 60 seconds
    });
    
    if (!response.ok) {
      throw new Error(`API returned ${response.status}: ${await response.text()}`);
    }
    
    const apiData = await response.json();
    
    // Transform the data to match our expected format
    const formattedData = apiData.data.map((item: any) => ({
      timestamp: item.timestamp,
      price: item.price
    }));
    
    return NextResponse.json({
      success: true,
      data: formattedData
    });
  } catch (error) {
    console.error('Error fetching gold price data:', error);
    
    // Get the period parameter again since we're in a different scope
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'day';
    
    // Fallback to sample data if API call fails
    const fallbackData = generateFallbackData(period);
    
    return NextResponse.json(
      { 
        success: true, 
        data: fallbackData,
        source: 'fallback'
      }
    );
  }
}

// Fallback function that generates sample data if the API call fails
function generateFallbackData(period: string) {
  const now = new Date();
  const data = [];
  let dataPoints: number;
  let basePrice = 27500000; // Base price in IRR
  
  // Determine number of data points based on period
  switch (period) {
    case 'day':
      dataPoints = 24;
      break;
    case 'week':
      dataPoints = 7;
      break;
    case 'month':
      dataPoints = 30;
      break;
    case 'quarter':
      dataPoints = 90;
      break;
    case 'year':
      dataPoints = 365;
      break;
    case 'all':
      dataPoints = 365 * 2; // 2 years of data
      break;
    default:
      dataPoints = 24;
  }
  
  // Generate price data with some fluctuation
  for (let i = 0; i < dataPoints; i++) {
    const timestamp = new Date(now);
    
    if (period === 'day') {
      timestamp.setHours(now.getHours() - (dataPoints - i));
    } else if (period === 'week') {
      timestamp.setDate(now.getDate() - (dataPoints - i));
    } else if (period === 'month') {
      timestamp.setDate(now.getDate() - (dataPoints - i));
    } else if (period === 'quarter') {
      timestamp.setDate(now.getDate() - (dataPoints - i));
    } else if (period === 'year' || period === 'all') {
      timestamp.setDate(now.getDate() - (dataPoints - i));
    }
    
    // Create some price fluctuation (more volatile for longer periods)
    const volatilityFactor = period === 'day' ? 0.2 : period === 'week' ? 0.5 : 1.0;
    const fluctuation = (Math.random() - 0.5) * 200000 * volatilityFactor;
    const price = Math.round(basePrice + fluctuation);
    basePrice = price; // Use the new price as the base for the next point
    
    data.push({
      timestamp: timestamp.toISOString(),
      price
    });
  }
  
  return data;
} 