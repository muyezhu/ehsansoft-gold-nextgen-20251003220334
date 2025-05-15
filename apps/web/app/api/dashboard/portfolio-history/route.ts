import { NextResponse } from 'next/server';

// Define the types for the portfolio data
interface PortfolioDataPoint {
  timestamp: number;
  portfolioValue: number;
  goldValue: number;
  fiatValue: number;
  cryptoValue?: number;
}

// Generate mock portfolio data for API response
function generateMockPortfolioData(start: Date, end: Date, interval: string): PortfolioDataPoint[] {
  const data: PortfolioDataPoint[] = [];
  const dayMilliseconds = 24 * 60 * 60 * 1000;
  let timeStep: number;
  
  // Determine time step based on interval
  switch (interval) {
    case '1d':
      timeStep = dayMilliseconds / 24; // hourly for 1 day
      break;
    case '1w':
      timeStep = dayMilliseconds / 4; // 6-hour intervals for 1 week
      break;
    case '1m':
      timeStep = dayMilliseconds; // daily for 1 month
      break;
    case '3m':
      timeStep = dayMilliseconds * 3; // every 3 days for 3 months
      break;
    case '1y':
      timeStep = dayMilliseconds * 7; // weekly for 1 year
      break;
    default:
      timeStep = dayMilliseconds; // daily by default
  }
  
  // Starting values
  let baseValue = 50000000; // Base value in Tomans (50 million)
  const startTime = start.getTime();
  const endTime = end.getTime();
  
  // Generate data points for the requested time range
  for (let timestamp = startTime; timestamp <= endTime; timestamp += timeStep) {
    // Calculate day difference from start date for fluctuation
    const dayDiff = (timestamp - startTime) / dayMilliseconds;
    
    // Create some realistic fluctuations based on sine wave + random noise
    const fluctuation = Math.sin(dayDiff / 10) * 5000000 + (Math.random() * 2000000 - 1000000);
    const value = Math.max(baseValue + fluctuation, 10000000); // Ensure value doesn't go below 10M
    
    // Divide total value into components
    const goldRatio = 0.6 + (Math.random() * 0.1 - 0.05); // Gold is ~60% of portfolio
    const goldValue = value * goldRatio;
    const fiatValue = value * (1 - goldRatio);
    
    // Add crypto occasionally for some users
    const hasCrypto = Math.random() > 0.5;
    
    const dataPoint: PortfolioDataPoint = {
      timestamp,
      portfolioValue: value,
      goldValue,
      fiatValue,
    };
    
    if (hasCrypto) {
      // If user has crypto, reallocate some of the portfolio to crypto
      const cryptoValue = fiatValue * 0.2; // 20% of fiat is in crypto
      dataPoint.fiatValue -= cryptoValue;
      dataPoint.cryptoValue = cryptoValue;
    }
    
    data.push(dataPoint);
    
    // Slight upward trend for the base value (0.2% daily growth on average)
    baseValue *= 1 + ((Math.random() * 0.004) - 0.002); // Between -0.2% and +0.2% daily change
  }
  
  return data;
}

// API route handler
export async function GET(request: Request) {
  try {
    // Get query parameters
    const { searchParams } = new URL(request.url);
    const startParam = searchParams.get('start');
    const endParam = searchParams.get('end');
    const intervalParam = searchParams.get('interval') || '1w';
    
    // Parse date parameters
    const start = startParam ? new Date(startParam) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const end = endParam ? new Date(endParam) : new Date();
    
    // Generate mock data
    const data = generateMockPortfolioData(start, end, intervalParam);
    
    // Return the response
    return NextResponse.json({
      success: true,
      data,
      meta: {
        start: start.toISOString(),
        end: end.toISOString(),
        interval: intervalParam,
        count: data.length
      }
    });
  } catch (error) {
    console.error('Error generating portfolio data:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to generate portfolio data',
      },
      { status: 500 }
    );
  }
} 