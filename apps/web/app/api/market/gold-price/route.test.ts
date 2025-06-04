import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET } from "./route";
import { NextResponse } from "next/server";

type TestResponse = { status: number; json: () => Promise<any>; data: any };

vi.mock("next/server", () => ({
  NextResponse: {
    json: vi.fn((data: any, init?: any) => ({
      status: init?.status || 200,
      json: () => Promise.resolve(data),
      data,
    })),
  },
}));

describe("Gold Price API", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns data from backend", async () => {
    global.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve([{ timestamp: "2024-01-01", price: 1 }]),
      } as any),
    );

    const req = {
      url: "https://example.com/api/market/gold-price?period=day",
    } as unknown as Request;
    const res = (await GET(req)) as unknown as TestResponse;

    expect(global.fetch).toHaveBeenCalled();
    expect(res.status).toBe(200);
    expect(res.data.success).toBe(true);
    expect(Array.isArray(res.data.data)).toBe(true);
  });

  it("handles fetch failure", async () => {
    global.fetch = vi.fn(
      () =>
        Promise.resolve({
          ok: false,
          status: 500,
          statusText: "error",
          json: () => Promise.resolve({}),
        }) as any,
    );

    const req = {
      url: "https://example.com/api/market/gold-price?period=day",
    } as unknown as Request;
    const res = (await GET(req)) as unknown as TestResponse;

    expect(res.status).toBe(500);
    expect(res.data.error).toBe("Failed to fetch gold price data");
  });
});
