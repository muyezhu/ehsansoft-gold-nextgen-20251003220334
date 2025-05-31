import { NextResponse, type NextRequest } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from 'apps/web/lib/auth';

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session || !session.accessToken) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const fastApiBaseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!fastApiBaseUrl) {
    console.error('Error: NEXT_PUBLIC_API_URL is not set.');
    return NextResponse.json({ message: 'API endpoint not configured' }, { status: 500 });
  }

  const { searchParams } = request.nextUrl; // Gets all query parameters
  const targetUrl = `${fastApiBaseUrl}/notifications?${searchParams.toString()}`;

  try {
    const fastApiResponse = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
      },
    });

    if (!fastApiResponse.ok) {
      let errorData;
      try {
        errorData = await fastApiResponse.json();
      } catch (e) {
        errorData = { detail: fastApiResponse.statusText };
      }
      console.error(`[API PROXY GET /notifications] FastAPI error (${fastApiResponse.status}):`, errorData);
      return NextResponse.json(
        { message: 'Failed to fetch notifications from backend', details: errorData.detail || errorData },
        { status: fastApiResponse.status }
      );
    }

    const data = await fastApiResponse.json();
    return NextResponse.json(data, { status: fastApiResponse.status });

  } catch (error) {
    console.error('[API PROXY GET /notifications] Error fetching from FastAPI:', error);
    if (error instanceof TypeError) {
        return NextResponse.json({ message: 'Service unavailable or network error' }, { status: 503 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
