import { NextResponse, type NextRequest } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from 'apps/web/lib/auth'; // Using previously confirmed path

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

  // FastAPI endpoint is assumed to be /kyc/status and will use the token to find the user
  const targetUrl = `${fastApiBaseUrl}/kyc/status`;

  try {
    const fastApiResponse = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
      },
    });

    if (!fastApiResponse.ok) {
      // Handle specific case of 204 No Content, which might signify no KYC record (NOT_SUBMITTED)
      // Or if FastAPI returns 404 for no record.
      // For this subtask, if backend returns 204 for "no kyc record yet", frontend expects a status.
      // If backend returns 404 for "no kyc record", this will be handled by the generic error block.
      // Let's assume the backend might return 204 if no KYC process has been initiated.
      if (fastApiResponse.status === 204) {
        return NextResponse.json({ status: 'NOT_SUBMITTED' }, { status: 200 });
      }

      let errorData;
      try {
        errorData = await fastApiResponse.json();
      } catch (e) {
        errorData = { detail: fastApiResponse.statusText };
      }
      console.error(`[API PROXY GET /kyc/status] FastAPI error (${fastApiResponse.status}):`, errorData);
      return NextResponse.json(
        { message: 'Failed to fetch KYC status from backend', details: errorData.detail || errorData },
        { status: fastApiResponse.status }
      );
    }

    // If response is OK but status is 204 (No Content), explicitly return NOT_SUBMITTED.
    // This check might be redundant if already handled by !fastApiResponse.ok for other statuses,
    // but it's a specific instruction for 204.
    if (fastApiResponse.status === 204) {
        return NextResponse.json({ status: 'NOT_SUBMITTED' }, { status: 200 });
    }

    const data = await fastApiResponse.json();
    return NextResponse.json(data, { status: fastApiResponse.status });

  } catch (error) {
    console.error('[API PROXY GET /kyc/status] Error fetching from FastAPI:', error);
    if (error instanceof TypeError) { // Network error, service unavailable
        return NextResponse.json({ message: 'Service unavailable or network error connecting to KYC service' }, { status: 503 });
    }
    // Other unexpected errors
    return NextResponse.json({ message: 'Internal server error while proxying to KYC service' }, { status: 500 });
  }
}
