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

  const { searchParams } = request.nextUrl;
  const targetUrl = `${fastApiBaseUrl}/withdrawals?${searchParams.toString()}`;

  try {
    const fastApiResponse = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
      },
    });

    const text = await fastApiResponse.text();
    if (!text) {
      return new NextResponse(null, { status: fastApiResponse.status });
    }
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
    return NextResponse.json(data, { status: fastApiResponse.status });
  } catch (error) {
    console.error('[API PROXY GET /withdrawals] Error fetching from FastAPI:', error);
    if (error instanceof TypeError) {
      return NextResponse.json({ message: 'Service unavailable or network error' }, { status: 503 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
