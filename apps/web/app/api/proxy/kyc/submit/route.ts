import { NextResponse, type NextRequest } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from 'apps/web/lib/auth'; // Using previously confirmed path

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

  let formData;
  try {
    formData = await request.formData();
  } catch (error) {
    console.error('[API PROXY POST /kyc/submit] Error parsing FormData from request:', error);
    return NextResponse.json({ message: 'Invalid FormData in request' }, { status: 400 });
  }

  const targetUrl = `${fastApiBaseUrl}/kyc/submit`;

  try {
    const fastApiResponse = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
        // Content-Type is NOT set here; browser will set it for FormData
      },
      body: formData,
    });

    if (!fastApiResponse.ok) {
      let errorData;
      try {
        errorData = await fastApiResponse.json();
      } catch (e) {
        errorData = { detail: fastApiResponse.statusText };
      }
      console.error(`[API PROXY POST /kyc/submit] FastAPI error (${fastApiResponse.status}):`, errorData);
      return NextResponse.json(
        { message: 'Failed to submit KYC documents to backend', details: errorData.detail || errorData },
        { status: fastApiResponse.status }
      );
    }

    // Assuming a successful submission will return JSON data (e.g., updated KYC status)
    const data = await fastApiResponse.json();
    return NextResponse.json(data, { status: fastApiResponse.status });

  } catch (error) {
    console.error('[API PROXY POST /kyc/submit] Error fetching from FastAPI:', error);
    if (error instanceof TypeError) { // Network error, service unavailable
        return NextResponse.json({ message: 'Service unavailable or network error connecting to KYC submission service' }, { status: 503 });
    }
    // Other unexpected errors
    return NextResponse.json({ message: 'Internal server error while proxying KYC submission' }, { status: 500 });
  }
}
