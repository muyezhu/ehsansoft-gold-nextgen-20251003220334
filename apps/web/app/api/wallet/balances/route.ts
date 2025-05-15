import { NextResponse } from 'next/server';

// Define wallet balance types
interface WalletBalances {
  gold: {
    amount: number;
    value: number;
    change24h: number;
  };
  fiat: {
    amount: number;
    currency: string;
    change24h: number;
  };
  totalValue: number;
  change24h: number;
  lastUpdated: string;
}

// Mock gold price (per gram in Tomans)
const GOLD_PRICE = 23500000;

// Generate mock wallet data with slight random variations to simulate real market changes
function generateMockWallet(): WalletBalances {
  // Base values with small random variations to simulate live updates
  const baseGoldAmount = 1.285;
  const baseFiatAmount = 45750000;
  
  // Add small variations (±0.5% for gold, ±0.2% for fiat)
  const variation = () => 1 + ((Math.random() * 0.01) - 0.005);
  const goldAmount = baseGoldAmount * variation();
  const fiatAmount = baseFiatAmount * (1 + ((Math.random() * 0.004) - 0.002));
  
  // Current gold price with small variation to simulate market movement
  const currentGoldPrice = GOLD_PRICE * (1 + ((Math.random() * 0.02) - 0.01));
  
  // Calculate gold value based on current price
  const goldValue = goldAmount * currentGoldPrice;
  
  // Total portfolio value
  const totalValue = goldValue + fiatAmount;
  
  // Generate random 24h changes
  const goldChange = (Math.random() * 6) - 2; // Between -2% and +4%
  const fiatChange = (Math.random() * 2) - 0.5; // Between -0.5% and +1.5%
  const totalChange = (goldChange * (goldValue / totalValue)) + (fiatChange * (fiatAmount / totalValue));
  
  return {
    gold: {
      amount: goldAmount,
      value: goldValue,
      change24h: goldChange
    },
    fiat: {
      amount: fiatAmount,
      currency: 'IRT',
      change24h: fiatChange
    },
    totalValue,
    change24h: totalChange,
    lastUpdated: new Date().toISOString()
  };
}

// Cached wallet data with timestamp for simulating consistent reads
let cachedWallet: WalletBalances | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 3000; // 3 seconds

// API route handler
export async function GET(request: Request) {
  try {
    // Check if we have a fresh cache (less than 3 seconds old)
    const now = Date.now();
    if (!cachedWallet || (now - cacheTimestamp > CACHE_TTL)) {
      // Generate new data and update cache
      cachedWallet = generateMockWallet();
      cacheTimestamp = now;
    }
    
    // Simulate network latency in development
    if (process.env.NODE_ENV === 'development') {
      await new Promise(resolve => setTimeout(resolve, 150));
    }
    
    // Return the cached data
    return NextResponse.json(cachedWallet);
  } catch (error) {
    console.error('Error generating wallet data:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch wallet balances',
      },
      { status: 500 }
    );
  }
} 