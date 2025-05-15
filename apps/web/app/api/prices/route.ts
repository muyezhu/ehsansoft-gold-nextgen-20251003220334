/**
 * API route to fetch current price data
 * Used as a fallback when WebSocket price feed is unavailable
 */

import { NextRequest, NextResponse } from 'next/server';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

/**
 * GET handler for price data
 */
export async function GET(request: NextRequest) {
  try {
    // Get the requested assets from query string if present
    const searchParams = request.nextUrl.searchParams;
    const assets = searchParams.get('assets');
    
    // Construct URL to backend API
    let url = `${API_URL}/prices`;
    if (assets) {
      url += `?assets=${assets}`;
    }
    
    // Fetch data from backend
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      next: { revalidate: 60 }, // Cache for 1 minute
    });
    
    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status} ${response.statusText}`);
    }
    
    // Parse and return the data
    const data = await response.json();
    
    // Transform data to match WebSocket message format if needed
    const formattedData = {
      type: 'price',
      ...data,
      timestamp: new Date().toISOString(),
    };
    
    return NextResponse.json(formattedData);
  } catch (error) {
    console.error('Error fetching price data:', error);
    
    // Return a graceful error response
    return NextResponse.json(
      { 
        error: 'Failed to fetch price data',
        message: error instanceof Error ? error.message : 'Unknown error',
        fallback: true
      },
      { status: 500 }
    );
  }
} 