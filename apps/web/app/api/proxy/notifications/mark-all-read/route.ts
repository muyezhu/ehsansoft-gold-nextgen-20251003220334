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

  const targetUrl = `${fastApiBaseUrl}/notifications/mark-all-read`;

  try {
    const fastApiResponse = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
        // 'Content-Type': 'application/json', // Not strictly needed if POST body is empty
      },
      // No body is expected for this request from the client or to the backend
    });

    if (!fastApiResponse.ok) {
      let errorData;
      try {
        errorData = await fastApiResponse.json();
      } catch (e) {
        errorData = { detail: fastApiResponse.statusText };
      }
      console.error(`[API PROXY POST /notifications/mark-all-read] FastAPI error (${fastApiResponse.status}):`, errorData);
      return NextResponse.json(
        { message: 'Failed to mark all notifications as read on backend', details: errorData.detail || errorData },
        { status: fastApiResponse.status }
      );
    }

    // If backend returns no content (204), text() or json() might fail or return empty.
    // For a "mark all read" action, a 200 with a success message or 204 No Content is common.
    if (fastApiResponse.status === 204) {
        return new NextResponse(null, { status: 204 });
    }

    const data = await fastApiResponse.json(); // Assuming backend sends some JSON response on success
    return NextResponse.json(data, { status: fastApiResponse.status });

  } catch (error) {
    console.error('[API PROXY POST /notifications/mark-all-read] Error fetching from FastAPI:', error);
    if (error instanceof TypeError) {
        return NextResponse.json({ message: 'Service unavailable or network error' }, { status: 503 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
