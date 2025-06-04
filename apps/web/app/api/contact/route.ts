import { NextRequest, NextResponse } from "next/server";
import { getBaseUrl } from "../../../../lib/api/baseUrl";

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    const apiUrl = `${getBaseUrl()}/api/v1/contact`;
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();
    return NextResponse.json(result, { status: response.status });
  } catch (error) {
    console.error("Error forwarding contact form:", error);
    return NextResponse.json(
      { error: "Failed to submit contact form" },
      { status: 500 },
    );
  }
}
