import { NextRequest, NextResponse } from "next/server";
import { getBaseUrl } from "../../../../lib/api/baseUrl";

// Types for gold price data
interface GoldPricePoint {
  timestamp: string;
  price: number;
  volume?: number;
  change?: number;
}

// GET /api/market/gold-price - Fetch gold price data for dashboard widgets
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const period = searchParams.get("period") || "day";

    const periodToTimeframe: Record<string, string> = {
      day: "1d",
      week: "1w",
      month: "1m",
      quarter: "3m",
      year: "1y",
      all: "1y",
    };

    const timeframe = periodToTimeframe[period] || "1m";

    const apiUrl = `${getBaseUrl()}/api/v1/prices/gold/historical?timeframe=${timeframe}`;

    const response = await fetch(apiUrl, {
      headers: { "Content-Type": "application/json" },
      next: { revalidate: 60 },
    });

    if (!response.ok) {
      console.error(`API error: ${response.status} - ${response.statusText}`);
      return NextResponse.json(
        { error: "Failed to fetch gold price data" },
        { status: response.status },
      );
    }

    const data = await response.json();
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error("Error in gold price API route:", error);
    return NextResponse.json(
      { error: "Failed to fetch gold price data" },
      { status: 500 },
    );
  }
}
