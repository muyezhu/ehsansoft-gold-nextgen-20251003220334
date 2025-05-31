import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { phone, otp, fullName } = await request.json();

    if (!process.env.NEXT_PUBLIC_API_URL) {
      console.error("NEXT_PUBLIC_API_URL is not set");
      return NextResponse.json({ message: "Internal server error: API URL not configured" }, { status: 500 });
    }

    if (!phone || !otp || !fullName) {
      return NextResponse.json({ message: "Missing phone, otp, or fullName in request body" }, { status: 400 });
    }

    const fastApiUrl = `${process.env.NEXT_PUBLIC_API_URL}/auth/phone/verify-otp`;

    const response = await fetch(fastApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phone_number: phone,
        otp: otp,
        full_name: fullName,
      }),
    });

    const responseData = await response.json();
    return NextResponse.json(responseData, { status: response.status });

  } catch (error) {
    console.error('Error in phone-register-verify-otp proxy:', error);
    if (error instanceof SyntaxError) { // Potentially from response.json() if FastAPI returns non-JSON error
        return NextResponse.json({ message: "Invalid response from authentication service" }, { status: 502 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
