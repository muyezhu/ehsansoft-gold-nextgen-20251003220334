import { NextRequest, NextResponse } from 'next/server';

/**
 * API route that proxies health check requests to the backend API
 */
export async function GET(request: NextRequest) {
  try {
    // Get the API URL from environment variables (or use default)
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    
    // Forward the request to the backend health endpoint
    const response = await fetch(`${apiUrl}/api/v1/health`, {
      headers: {
        'Content-Type': 'application/json',
        // Forward authorization headers if present
        ...(request.headers.get('authorization') 
          ? { 'Authorization': request.headers.get('authorization')! } 
          : {})
      },
      next: { revalidate: 60 } // Cache for 60 seconds
    });

    if (!response.ok) {
      throw new Error(`Health check failed: ${response.statusText}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Health check error:', error);
    
    // Return a degraded health status on error
    return NextResponse.json(
      {
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now() / 1000,
        components: {
          database: { status: 'unknown' },
          redis: { status: 'unknown' },
          external_services: { 
            status: 'unknown',
            services: {}
          }
        }
      },
      { status: 503 }
    );
  }
} 