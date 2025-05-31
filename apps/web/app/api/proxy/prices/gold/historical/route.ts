import { NextResponse, type NextRequest } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from 'apps/web/lib/auth'; // Adjusted path based on previous findings

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  // Assuming historical price data requires authentication.
  // If it's public, this check can be removed or made conditional.
  if (!session || !session.accessToken) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const fastApiBaseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!fastApiBaseUrl) {
    console.error('Error: NEXT_PUBLIC_API_URL is not set.');
    return NextResponse.json({ message: 'API endpoint not configured' }, { status: 500 });
  }

  const timeframe = request.nextUrl.searchParams.get('timeframe');
  if (!timeframe) {
    return NextResponse.json({ message: 'Timeframe query parameter is required' }, { status: 400 });
  }

  const targetUrl = `${fastApiBaseUrl}/prices/gold/historical?timeframe=${encodeURIComponent(timeframe)}`;

  try {
    const fastApiResponse = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
        // No 'Content-Type' needed for GET requests without a body
      },
    });

    if (!fastApiResponse.ok) {
      let errorData;
      try {
        errorData = await fastApiResponse.json();
      } catch (e) {
        // If parsing error JSON fails, use statusText
        errorData = { detail: fastApiResponse.statusText };
      }
      console.error(`[API PROXY GET /prices/gold/historical] FastAPI error (${fastApiResponse.status}):`, errorData);
      return NextResponse.json(
        { message: 'Failed to fetch historical prices from backend', details: errorData.detail || errorData },
        { status: fastApiResponse.status }
      );
    }

    const data = await fastApiResponse.json();
    return NextResponse.json(data, { status: fastApiResponse.status });

  } catch (error) {
    console.error('[API PROXY GET /prices/gold/historical] Error fetching from FastAPI:', error);
    if (error instanceof TypeError) { // Network error, service unavailable
        return NextResponse.json({ message: 'Service unavailable or network error connecting to pricing service' }, { status: 503 });
    }
    // Other unexpected errors
    return NextResponse.json({ message: 'Internal server error while proxying to pricing service' }, { status: 500 });
  }
}
