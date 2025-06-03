import { NextResponse, type NextRequest } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from 'apps/web/lib/auth';

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session || !session.accessToken) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const fastApiBaseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!fastApiBaseUrl) {
    console.error('Error: NEXT_PUBLIC_API_URL is not set.');
    return NextResponse.json({ message: 'API endpoint not configured' }, { status: 500 });
  }

  const targetUrl = `${fastApiBaseUrl}/orders/buy`;
  let requestBody;

  try {
    requestBody = await request.json();
  } catch (error) {
    console.error('[API PROXY POST /orders/buy] Error parsing request body:', error);
    return NextResponse.json({ message: 'Invalid request body' }, { status: 400 });
  }

  try {
    const fastApiResponse = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    // It's good practice to check if the response body is empty before .json()
    const responseText = await fastApiResponse.text();
    if (!responseText) {
        // Return empty response if FastAPI returns 204 or empty body
        return new NextResponse(null, { status: fastApiResponse.status });
    }
    const data = JSON.parse(responseText);
    return NextResponse.json(data, { status: fastApiResponse.status });

  } catch (error) {
    console.error('[API PROXY POST /orders/buy] Error fetching from FastAPI:', error);
    if (error instanceof TypeError) { // Network error or such
        return NextResponse.json({ message: 'Service unavailable or network error' }, { status: 503 });
    }
    // JSON.parse error or other generic errors
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
